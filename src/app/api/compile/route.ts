import { NextRequest } from "next/server";
import replayJson from "@/agents/replay.json";
import { runPipeline } from "@/agents/pipeline";
import { llmStatus } from "@/agents/llm";
import type { AgentId, CompileEvent, StoredRun } from "@/agents/types";
import { saveRun } from "@/server/store";
import { composeBundle } from "@/core/compose";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

interface ReplayFile {
  recordedAt: string;
  provider: string;
  model: string;
  status: "passed" | "failed";
  durationMs: number;
  productVersion: string;
  memo: string;
  caveats: string[];
  gates: StoredRun["gates"];
  stages: StoredRun["stages"];
}

const replay = replayJson as unknown as ReplayFile;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const globalLimit = globalThis as unknown as { __riderActiveCompiles?: number };

function newRunId() {
  return `run-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function ndjson(event: CompileEvent): Uint8Array {
  return new TextEncoder().encode(`${JSON.stringify(event)}\n`);
}

export async function POST(req: NextRequest) {
  const active = globalLimit.__riderActiveCompiles ?? 0;
  if (active >= 2) {
    return Response.json({ error: "Two compile runs are already in progress. Try again in a few seconds." }, { status: 429 });
  }
  globalLimit.__riderActiveCompiles = active + 1;

  let body: { mode?: string } = {};
  try {
    const text = await req.text();
    if (text.trim()) body = JSON.parse(text) as { mode?: string };
  } catch {
    // ignore empty or malformed body; default mode applies
  }

  const llm = llmStatus();
  const live = llm.configured && body.mode !== "replay";
  const runId = newRunId();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      let released = false;
      const release = () => {
        if (released) return;
        released = true;
        globalLimit.__riderActiveCompiles = Math.max(0, (globalLimit.__riderActiveCompiles ?? 1) - 1);
      };
      const emit = (event: CompileEvent) => {
        if (closed) return;
        try {
          controller.enqueue(ndjson(event));
        } catch {
          closed = true;
        }
      };
      try {
        let run: StoredRun;
        if (live) {
          run = await runPipeline({ source: "live", runId, emit });
        } else {
          // Recorded Groq run (or deterministic fallback at record time): replay stage by stage.
          const stages = [];
          emit({ type: "run_start", runId, source: "replay", model: replay.model });
          for (const stage of replay.stages) {
            emit({ type: "stage_start", runId, source: "replay", stage: stage.stage as AgentId, model: stage.model });
            await sleep(260);
            emit({
              type: "stage_done",
              runId,
              source: "replay",
              stage: stage.stage,
              summary: stage.summary,
              detail: stage.detail,
              durationMs: stage.durationMs,
              model: stage.model,
              artifact: stage.artifact,
            });
            stages.push(stage);
          }
          run = {
            id: runId,
            createdAt: new Date().toISOString(),
            source: "replay",
            provider: replay.provider,
            model: replay.model,
            status: replay.status,
            durationMs: replay.durationMs,
            productVersion: replay.productVersion || composeBundle({}).version,
            stages,
            gates: replay.gates,
            memo: replay.memo,
            caveats: replay.caveats,
          };
          emit({ type: "run_done", runId, source: "replay", durationMs: replay.durationMs, model: replay.model });
        }
        await saveRun(run);
      } catch (err) {
        emit({
          type: "run_error",
          runId,
          source: live ? "live" : "replay",
          error: err instanceof Error ? err.message : "Compile run failed",
        });
      } finally {
        release();
        if (!closed) {
          closed = true;
          try {
            controller.close();
          } catch {
            // already closed by client disconnect
          }
        }
      }
    },
    cancel() {
      // release is also invoked by the finally block; double-decrement is prevented by the flag there.
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
      "X-Rider-Mode": live ? "live" : "replay",
    },
  });
}
