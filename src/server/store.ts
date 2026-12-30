import { createClient, type Client } from "@libsql/client";
import type { RunSummary, StoredRun } from "@/agents/types";

interface StoreState {
  mode: "turso" | "memory";
  db: Client | null;
  ready: Promise<void> | null;
  runs: StoredRun[];
  lastError: string | null;
}

const globalStore = globalThis as unknown as { __riderStore?: StoreState };

function state(): StoreState {
  if (!globalStore.__riderStore) {
    const url = process.env.TURSO_DATABASE_URL?.trim();
    const token = process.env.TURSO_AUTH_TOKEN?.trim();
    const s: StoreState = {
      mode: url ? "turso" : "memory",
      db: null,
      ready: null,
      runs: [],
      lastError: null,
    };
    if (url) {
      try {
        s.db = createClient({ url, authToken: token || undefined });
        s.ready = s.db
          .execute(
            "CREATE TABLE IF NOT EXISTS compile_runs (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, payload TEXT NOT NULL)",
          )
          .then(() => undefined)
          .catch((err) => {
            s.lastError = err instanceof Error ? err.message : "Turso init failed";
            s.mode = "memory";
          });
      } catch (err) {
        s.lastError = err instanceof Error ? err.message : "Turso client failed";
        s.mode = "memory";
      }
    }
    globalStore.__riderStore = s;
  }
  return globalStore.__riderStore;
}

export async function storageMode(): Promise<{ mode: "turso" | "memory"; error: string | null }> {
  const s = state();
  if (s.ready) await s.ready;
  return { mode: s.db && !s.lastError ? "turso" : "memory", error: s.lastError };
}

/** Persist a compile run. Never throws: the stream already delivered the result to the user. */
export async function saveRun(run: StoredRun): Promise<void> {
  const s = state();
  s.runs = [run, ...s.runs.filter((r) => r.id !== run.id)].slice(0, 25);
  if (!s.db) return;
  try {
    if (s.ready) await s.ready;
    if (s.lastError) return;
    await s.db.execute({
      sql: "INSERT OR REPLACE INTO compile_runs (id, created_at, payload) VALUES (?, ?, ?)",
      args: [run.id, run.createdAt, JSON.stringify(run)],
    });
  } catch (err) {
    s.lastError = err instanceof Error ? err.message : "Turso write failed";
  }
}

function summarize(run: StoredRun): RunSummary {
  const passed = run.gates.filter((g) => g.passed).length;
  return {
    id: run.id,
    createdAt: run.createdAt,
    source: run.source,
    provider: run.provider,
    model: run.model,
    status: run.status,
    durationMs: run.durationMs,
    gatesPassed: passed,
    gatesTotal: run.gates.length,
    memo: run.memo,
  };
}

export async function listRuns(limit = 8): Promise<RunSummary[]> {
  const s = state();
  const byId = new Map<string, StoredRun>();
  for (const run of s.runs) byId.set(run.id, run);
  if (s.db) {
    try {
      if (s.ready) await s.ready;
      if (!s.lastError) {
        const res = await s.db.execute({
          sql: "SELECT payload FROM compile_runs ORDER BY created_at DESC LIMIT ?",
          args: [limit],
        });
        for (const row of res.rows) {
          const payload = (row as unknown as { payload?: string }).payload;
          if (typeof payload === "string") {
            const run = JSON.parse(payload) as StoredRun;
            byId.set(run.id, run);
          }
        }
      }
    } catch (err) {
      s.lastError = err instanceof Error ? err.message : "Turso read failed";
    }
  }
  return [...byId.values()]
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .slice(0, limit)
    .map(summarize);
}
