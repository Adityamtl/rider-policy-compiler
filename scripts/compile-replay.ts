/**
 * Run the six-agent compile pipeline and record its artifacts as a replay.
 * Usage: node --import tsx --env-file=.env.local scripts/compile-replay.ts
 */
import fs from "node:fs";
import path from "node:path";
import { runPipeline } from "../src/agents/pipeline";
import type { CompileEvent, StageRecord } from "../src/agents/types";

async function main() {
  const live = Boolean(process.env.GROQ_API_KEY || process.env.OPENAI_API_KEY);
  const events: CompileEvent[] = [];
  const runId = "run-replay";
  const run = await runPipeline({
    source: live ? "live" : "deterministic",
    runId,
    emit: (event) => {
      events.push(event);
      if (event.type === "stage_start") {
        console.log(`\n> ${event.stage}`);
      } else if (event.type === "stage_done") {
        console.log(`  ${event.summary}`);
        console.log(`  (${event.durationMs}ms · ${event.model})`);
      } else if (event.type === "run_error") {
        console.log(`  ERROR ${event.error}`);
      }
    },
  });

  const replay = {
    recordedAt: new Date().toISOString(),
    provider: run.provider,
    model: run.model,
    status: run.status,
    durationMs: run.durationMs,
    productVersion: run.productVersion,
    memo: run.memo,
    caveats: run.caveats,
    gates: run.gates,
    stages: run.stages as StageRecord[],
  };

  const out = path.join(process.cwd(), "src", "agents", "replay.json");
  fs.writeFileSync(out, JSON.stringify(replay, null, 2));
  console.log(`\nSaved replay (${replay.stages.length} stages, status=${replay.status}, ${replay.durationMs}ms) -> ${out}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
