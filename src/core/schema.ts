import { z } from "zod";
import { ALL_SECTIONS } from "./policy";

const docIds = ["HR-100", "E1", "E2", "E3", "CA-1"] as const;
const fieldEnum = z.enum([
  "state",
  "dwellingType",
  "stories",
  "location",
  "businessUse",
  "category",
  "peril",
  "amount",
  "scheduledItem.kind",
  "scheduledItem.value",
]);

export type PredZ = z.infer<typeof predSchema>;
export const predSchema: z.ZodType<import("./types").Pred> = z.lazy(() =>
  z.discriminatedUnion("op", [
    z.object({ op: z.literal("true") }),
    z.object({ op: z.literal("false") }),
    z.object({ op: z.literal("has"), code: z.enum(["E1", "E2", "E3"]) }),
    z.object({ op: z.literal("scheduled") }),
    z.object({ op: z.enum(["eq", "neq"]), field: fieldEnum, value: z.union([z.string(), z.number(), z.boolean()]) }),
    z.object({ op: z.enum(["gt", "gte", "lt", "lte"]), field: fieldEnum, value: z.number() }),
    z.object({ op: z.enum(["in", "nin"]), field: fieldEnum, values: z.array(z.union([z.string(), z.number()])) }),
    z.object({ op: z.literal("and"), args: z.array(predSchema) }),
    z.object({ op: z.literal("or"), args: z.array(predSchema) }),
    z.object({ op: z.literal("not"), arg: predSchema }),
  ]),
) as z.ZodType<import("./types").Pred>;

export const citationSchema = z.object({
  docId: z.enum(docIds),
  sectionId: z.string().min(1),
  quote: z.string().min(8),
});

const limitValueSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("fixed"), amount: z.number().int().positive() }),
  z.object({ kind: z.literal("scheduled") }),
]);

export const grantSpecSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  limit: limitValueSchema,
  deductible: z.number().int().min(0),
  neutralizes: z.array(z.string()).optional(),
});

export const ruleSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9_]+$/),
    title: z.string().min(3),
    stage: z.enum(["grant", "exclude", "limit", "override"]),
    when: predSchema,
    grant: grantSpecSchema.optional(),
    exclude: z.object({ id: z.string().min(1), label: z.string().min(1) }).optional(),
    limit: z.object({ target: z.string().min(1), max: z.number().int().positive(), label: z.string().min(1) }).optional(),
    override: z.object({ neutralizes: z.array(z.string()).min(1), label: z.string().min(1) }).optional(),
    sources: z.array(citationSchema).min(1),
    origin: z.enum(["base", "endorsement", "state_amendment", "decision"]),
    decisionId: z.string().optional(),
    tags: z.array(z.string()).optional(),
  })
  .superRefine((rule, ctx) => {
    if (rule.stage === "grant" && !rule.grant) ctx.addIssue({ code: "custom", message: "grant stage requires a grant body" });
    if (rule.stage === "exclude" && !rule.exclude) ctx.addIssue({ code: "custom", message: "exclude stage requires an exclude body" });
    if (rule.stage === "limit" && !rule.limit) ctx.addIssue({ code: "custom", message: "limit stage requires a limit body" });
    if (rule.stage === "override" && !rule.override) ctx.addIssue({ code: "custom", message: "override stage requires an override body" });
    for (const c of rule.sources) {
      const section = ALL_SECTIONS.find((s) => s.docId === c.docId && s.id === c.sectionId);
      if (!section) {
        ctx.addIssue({ code: "custom", message: `Citation points to unknown section ${c.docId}/${c.sectionId}` });
      } else if (!section.text.includes(c.quote)) {
        ctx.addIssue({ code: "custom", message: `Citation quote does not appear verbatim in ${c.sectionId}` });
      }
    }
  });

export const ambiguityOptionSchema = z.object({
  id: z.string().regex(/^[a-z0-9_]+$/),
  label: z.string().min(2),
  summary: z.string().min(3),
  detail: z.string().min(10),
  resolutionRules: z.array(ruleSchema).min(1),
});

export const ambiguitySchema = z.object({
  id: z.string().regex(/^amb-[a-z0-9-]+$/),
  title: z.string().min(8),
  question: z.string().min(10),
  trigger: predSchema,
  triggerLabel: z.string().min(5),
  clauses: z.array(citationSchema).min(2),
  whyItMatters: z.string().min(10),
  options: z.array(ambiguityOptionSchema).min(2),
  precedentScope: z.string().min(5),
});
