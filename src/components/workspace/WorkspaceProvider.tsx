"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { analyzeSandbox, type SandboxAnalysis } from "@/core/analyze";
import { BASE_BUNDLE } from "@/core/bundle";
import { composeBundle, makeDecisionRecord, type ComposedBundle, type DecisionMap } from "@/core/compose";
import { DEFAULT_LEVERS, type Levers } from "@/core/levers";
import { validDecisions } from "@/core/verify";
import type { DecisionRecord } from "@/core/types";

const STORAGE_KEY = "rider.workspace.v1";

interface StoredState {
  decisions: DecisionMap;
  records: DecisionRecord[];
  levers: Levers;
}

interface WorkspaceContextValue {
  hydrated: boolean;
  decisions: DecisionMap;
  records: DecisionRecord[];
  levers: Levers;
  composed: ComposedBundle;
  sandbox: SandboxAnalysis;
  openCount: number;
  decisionCount: number;
  recordDecision: (ambiguityId: string, optionId: string, rationale: string, decidedBy: string) => DecisionRecord;
  clearDecision: (ambiguityId: string) => void;
  setLever: (key: keyof Levers, value: number) => void;
  resetLevers: () => void;
  resetAll: () => void;
  storageError: string | null;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function sanitizeLevers(input: unknown): Levers {
  if (!input || typeof input !== "object") return { ...DEFAULT_LEVERS };
  const raw = input as Record<string, unknown>;
  const out = { ...DEFAULT_LEVERS };
  for (const key of Object.keys(DEFAULT_LEVERS) as (keyof Levers)[]) {
    if (typeof raw[key] === "number" && Number.isFinite(raw[key] as number)) {
      out[key] = raw[key] as number;
    }
  }
  return out;
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [decisions, setDecisions] = useState<DecisionMap>({});
  const [records, setRecords] = useState<DecisionRecord[]>([]);
  const [levers, setLevers] = useState<Levers>({ ...DEFAULT_LEVERS });
  const [storageError, setStorageError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoredState>;
        if (parsed.decisions && validDecisions(parsed.decisions)) setDecisions(parsed.decisions);
        if (Array.isArray(parsed.records)) {
          setRecords(
            parsed.records.filter(
              (r): r is DecisionRecord =>
                Boolean(r) &&
                typeof r.ambiguityId === "string" &&
                typeof r.optionId === "string" &&
                typeof r.rationale === "string" &&
                typeof r.decidedBy === "string" &&
                typeof r.decidedAt === "string",
            ),
          );
        }
        if (parsed.levers) setLevers(sanitizeLevers(parsed.levers));
      }
    } catch {
      setStorageError("Saved workspace state could not be read; starting from a clean bundle.");
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ decisions, records, levers }));
    } catch {
      // Storage can be full or blocked (private mode); the workspace still works in memory.
    }
  }, [hydrated, decisions, records, levers]);

  const composed = useMemo(() => composeBundle(decisions), [decisions]);
  const sandbox = useMemo(() => analyzeSandbox(decisions, levers), [decisions, levers]);

  const recordDecision = useCallback(
    (ambiguityId: string, optionId: string, rationale: string, decidedBy: string) => {
      const record = makeDecisionRecord(
        ambiguityId,
        optionId,
        rationale,
        decidedBy.trim() || "Named reviewer",
        new Date().toISOString(),
        BASE_BUNDLE.version,
      );
      setRecords((prev) => [...prev.filter((r) => r.ambiguityId !== ambiguityId), record]);
      setDecisions((prev) => ({ ...prev, [ambiguityId]: optionId }));
      return record;
    },
    [],
  );

  const clearDecision = useCallback((ambiguityId: string) => {
    setRecords((prev) => prev.filter((r) => r.ambiguityId !== ambiguityId));
    setDecisions((prev) => {
      const next = { ...prev };
      delete next[ambiguityId];
      return next;
    });
  }, []);

  const setLever = useCallback((key: keyof Levers, value: number) => {
    setLevers((prev) => ({ ...prev, [key]: Math.round(value) }));
  }, []);

  const resetLevers = useCallback(() => setLevers({ ...DEFAULT_LEVERS }), []);

  const resetAll = useCallback(() => {
    setDecisions({});
    setRecords([]);
    setLevers({ ...DEFAULT_LEVERS });
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      hydrated,
      decisions,
      records,
      levers,
      composed,
      sandbox,
      openCount: composed.unresolvedAmbiguities.length,
      decisionCount: composed.resolved.length,
      recordDecision,
      clearDecision,
      setLever,
      resetLevers,
      resetAll,
      storageError,
    }),
    [hydrated, decisions, records, levers, composed, sandbox, recordDecision, clearDecision, setLever, resetLevers, resetAll, storageError],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return ctx;
}
