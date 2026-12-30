import { NextRequest } from "next/server";
import { z } from "zod";
import { evaluateClaim } from "@/core/engine";
import { validDecisions } from "@/core/verify";
import { applyLevers, DEFAULT_LEVERS, type Levers } from "@/core/levers";
import { composeBundle } from "@/core/compose";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const claimSchema = z.object({
  id: z.string().min(1).max(64).optional(),
  policyNo: z.string().max(64).optional(),
  claimant: z.string().max(120).optional(),
  lossDate: z.string().max(32).optional(),
  reportedDate: z.string().max(32).optional(),
  description: z.string().max(500).optional(),
  state: z.enum(["CA", "TX", "WA", "NY", "IL"]),
  dwellingType: z.enum(["house", "apartment", "townhouse"]),
  stories: z.number().int().min(1).max(12),
  endorsements: z.array(z.enum(["E1", "E2", "E3"])).max(3),
  peril: z.enum([
    "fire",
    "lightning",
    "windstorm",
    "hail",
    "explosion",
    "riot",
    "vandalism",
    "theft",
    "accidental_water",
    "accidental_damage",
    "water_backup",
    "flood",
    "mysterious_disappearance",
    "intentional",
  ]),
  location: z.enum(["residence", "away", "in_vehicle"]),
  businessUse: z.boolean(),
  category: z.enum(["general", "electronics", "jewelry", "money", "furniture", "documents"]),
  scheduledItem: z
    .object({ id: z.string().max(64), kind: z.string().max(32), value: z.number().int().min(0).max(10_000_000), businessUse: z.boolean().optional() })
    .optional(),
  amount: z.number().int().min(0).max(10_000_000),
});

const bodySchema = z.object({
  claim: claimSchema,
  decisions: z.record(z.string(), z.string()).optional(),
  levers: z.record(z.string(), z.number()).optional(),
});

export async function POST(req: NextRequest) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return Response.json({ error: "Body must be JSON" }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(raw);
  if (!parsed.success) {
    return Response.json({ error: "Invalid claim", issues: parsed.error.issues.slice(0, 6).map((i) => `${i.path.join(".")}: ${i.message}`) }, { status: 400 });
  }
  const decisions = parsed.data.decisions ?? {};
  if (!validDecisions(decisions)) {
    return Response.json({ error: "Unknown ambiguity or option id in decisions" }, { status: 400 });
  }
  const claim = {
    ...parsed.data.claim,
    id: parsed.data.claim.id ?? "API-CLAIM",
    policyNo: parsed.data.claim.policyNo ?? "HR-2026-0000",
    claimant: parsed.data.claim.claimant ?? "API caller",
    lossDate: parsed.data.claim.lossDate ?? "2026-12-30",
    reportedDate: parsed.data.claim.reportedDate ?? "2026-12-31",
    description: parsed.data.claim.description ?? "",
    source: "manual" as const,
  };
  const composed = composeBundle(decisions);
  let rules = composed.rules;
  const levers: Levers = { ...DEFAULT_LEVERS, ...(parsed.data.levers ?? {}) };
  if (parsed.data.levers && Object.keys(parsed.data.levers).length > 0) {
    rules = applyLevers(rules, levers);
  }
  const sandboxed = Boolean(parsed.data.levers && Object.keys(parsed.data.levers).length > 0);
  const result = evaluateClaim(claim, decisions, rules, { version: composed.version + (sandboxed ? "+sandbox" : "") });
  return Response.json(
    { result, bundleVersion: result.bundleVersion, kernel: "deterministic-ts", llmCalls: 0 },
    { headers: { "Cache-Control": "no-store" } },
  );
}
