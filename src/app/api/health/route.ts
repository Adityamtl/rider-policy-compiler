import { llmStatus } from "@/agents/llm";
import { storageMode } from "@/server/store";
import { BASE_BUNDLE } from "@/core/bundle";
import { verifyBundle } from "@/core/verifyHelp";
import { composeBundle } from "@/core/compose";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const gates = verifyBundle(composeBundle({}).rules, { includeMutation: false, includeTests: false });
  const storage = await storageMode();
  return Response.json(
    {
      ok: gates.every((g) => g.passed),
      product: BASE_BUNDLE.name,
      bundleVersion: BASE_BUNDLE.version,
      kernel: "deterministic-ts",
      llm: llmStatus(),
      storage,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
