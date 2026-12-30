import type { Claim, ClaimField, EndorsementCode, Pred } from "./types";

export const has = (code: EndorsementCode): Pred => ({ op: "has", code });
export const scheduled = (): Pred => ({ op: "scheduled" });
export const eq = (field: ClaimField, value: string | number | boolean): Pred => ({ op: "eq", field, value });
export const neq = (field: ClaimField, value: string | number | boolean): Pred => ({ op: "neq", field, value });
export const gt = (field: ClaimField, value: number): Pred => ({ op: "gt", field, value });
export const gte = (field: ClaimField, value: number): Pred => ({ op: "gte", field, value });
export const lt = (field: ClaimField, value: number): Pred => ({ op: "lt", field, value });
export const lte = (field: ClaimField, value: number): Pred => ({ op: "lte", field, value });
export const isIn = (field: ClaimField, values: (string | number)[]): Pred => ({ op: "in", field, values });
export const and = (...args: Pred[]): Pred => ({ op: "and", args });
export const or = (...args: Pred[]): Pred => ({ op: "or", args });
export const not = (arg: Pred): Pred => ({ op: "not", arg });
export const ALWAYS: Pred = { op: "true" };
export const NEVER: Pred = { op: "false" };

export function readField(claim: Claim, field: ClaimField): string | number | boolean | undefined {
  if (field === "scheduledItem.kind") return claim.scheduledItem?.kind;
  if (field === "scheduledItem.value") return claim.scheduledItem?.value;
  return (claim as unknown as Record<string, string | number | boolean | undefined>)[field];
}

export interface PredEval {
  value: boolean;
  missing: string[];
}

export function evalPred(pred: Pred, claim: Claim): PredEval {
  const missing = new Set<string>();
  const value = run(pred, claim, missing);
  return { value, missing: [...missing] };
}

function run(pred: Pred, claim: Claim, missing: Set<string>): boolean {
  switch (pred.op) {
    case "true":
      return true;
    case "false":
      return false;
    case "has":
      return claim.endorsements.includes(pred.code);
    case "scheduled":
      return Boolean(claim.scheduledItem);
    case "eq":
    case "neq":
    case "gt":
    case "gte":
    case "lt":
    case "lte":
    case "in":
    case "nin": {
      const raw = readField(claim, pred.field);
      if (raw === undefined) {
        missing.add(pred.field);
        return false;
      }
      switch (pred.op) {
        case "eq":
          return raw === pred.value;
        case "neq":
          return raw !== pred.value;
        case "gt":
          return typeof raw === "number" && raw > pred.value;
        case "gte":
          return typeof raw === "number" && raw >= pred.value;
        case "lt":
          return typeof raw === "number" && raw < pred.value;
        case "lte":
          return typeof raw === "number" && raw <= pred.value;
        case "in":
          return pred.values.includes(raw as string | number);
        case "nin":
          return !pred.values.includes(raw as string | number);
      }
    }
    // falls through (unreachable)
    case "and":
      return pred.args.every((a) => run(a, claim, missing));
    case "or":
      return pred.args.some((a) => run(a, claim, missing));
    case "not":
      return !run(pred.arg, claim, missing);
  }
}

const FIELD_LABEL: Record<ClaimField, string> = {
  state: "state",
  dwellingType: "dwelling type",
  stories: "building stories",
  location: "loss location",
  businessUse: "business use",
  category: "property category",
  peril: "peril",
  amount: "claimed amount",
  "scheduledItem.kind": "scheduled item kind",
  "scheduledItem.value": "scheduled item value",
};

const VALUE_LABEL: Record<string, string> = {
  in_vehicle: "unattended vehicle",
  water_backup: "water backup",
  accidental_damage: "accidental damage",
  mysterious_disappearance: "mysterious disappearance",
  accidental_water: "accidental plumbing water",
  residence: "residence premises",
  away: "away from residence",
  apartment: "apartment",
  house: "house",
  townhouse: "townhouse",
  general: "general",
  jewelry: "jewelry",
  money: "money",
  electronics: "electronics",
  intentional: "intentional loss",
};

function val(v: string | number | boolean): string {
  if (typeof v === "boolean") return v ? "yes" : "no";
  if (typeof v === "number") return String(v);
  return VALUE_LABEL[v] ?? v.replace(/_/g, " ");
}

/** Human-readable rendering of a predicate. Used in rule cards, traces and the memo. */
export function describePred(pred: Pred, precedence = 0): string {
  switch (pred.op) {
    case "true":
      return "always";
    case "false":
      return "never";
    case "has":
      return `Endorsement ${pred.code} is active`;
    case "scheduled":
      return "a Scheduled Item is claimed";
    case "eq":
      return `${FIELD_LABEL[pred.field]} is ${val(pred.value)}`;
    case "neq":
      return `${FIELD_LABEL[pred.field]} is not ${val(pred.value)}`;
    case "gt":
      return `${FIELD_LABEL[pred.field]} is greater than ${pred.value}`;
    case "gte":
      return `${FIELD_LABEL[pred.field]} is at least ${pred.value}`;
    case "lt":
      return `${FIELD_LABEL[pred.field]} is less than ${pred.value}`;
    case "lte":
      return `${FIELD_LABEL[pred.field]} is at most ${pred.value}`;
    case "in":
      return `${FIELD_LABEL[pred.field]} is ${pred.values.map(val).join(" or ")}`;
    case "nin":
      return `${FIELD_LABEL[pred.field]} is none of ${pred.values.map(val).join(", ")}`;
    case "not": {
      const inner = describePred(pred.arg, 3);
      return `not (${inner})`;
    }
    case "and": {
      const text = pred.args.map((a) => describePred(a, 2)).join(" and ");
      return precedence > 1 ? `(${text})` : text;
    }
    case "or": {
      const text = pred.args.map((a) => describePred(a, 1)).join(" or ");
      return precedence > 0 ? `(${text})` : text;
    }
  }
}

/** Serialise a predicate to a compact, code-like expression for rule cards. */
export function predToCode(pred: Pred): string {
  switch (pred.op) {
    case "true":
      return "true";
    case "false":
      return "false";
    case "has":
      return `has("${pred.code}")`;
    case "scheduled":
      return "scheduled()";
    case "eq":
      return `${pred.field} == ${JSON.stringify(pred.value)}`;
    case "neq":
      return `${pred.field} != ${JSON.stringify(pred.value)}`;
    case "gt":
      return `${pred.field} > ${pred.value}`;
    case "gte":
      return `${pred.field} >= ${pred.value}`;
    case "lt":
      return `${pred.field} < ${pred.value}`;
    case "lte":
      return `${pred.field} <= ${pred.value}`;
    case "in":
      return `${pred.field} in [${pred.values.map((v) => JSON.stringify(v)).join(", ")}]`;
    case "nin":
      return `${pred.field} not in [${pred.values.map((v) => JSON.stringify(v)).join(", ")}]`;
    case "not":
      return `!(${predToCode(pred.arg)})`;
    case "and":
      return pred.args.map((a) => (a.op === "or" ? `(${predToCode(a)})` : predToCode(a))).join(" && ");
    case "or":
      return pred.args.map((a) => (a.op === "and" ? `(${predToCode(a)})` : predToCode(a))).join(" || ");
  }
}

/** Deep-clone a predicate with every numeric literal transformed. Used by the mutation engine. */
export function mapPredNumbers(pred: Pred, fn: (n: number, field?: ClaimField) => number): Pred {
  switch (pred.op) {
    case "gt":
    case "gte":
    case "lt":
    case "lte":
      return { ...pred, value: fn(pred.value, pred.field) };
    case "in":
    case "nin":
      return { ...pred, values: pred.values.map((v) => (typeof v === "number" ? fn(v, pred.field) : v)) };
    case "and":
      return { ...pred, args: pred.args.map((a) => mapPredNumbers(a, fn)) };
    case "or":
      return { ...pred, args: pred.args.map((a) => mapPredNumbers(a, fn)) };
    case "not":
      return { ...pred, arg: mapPredNumbers(pred.arg, fn) };
    default:
      return pred;
  }
}

/** Flip the root comparison of a predicate where meaningful. Returns null if no useful flip. */
export function flipRoot(pred: Pred): Pred | null {
  switch (pred.op) {
    case "gt":
      return { ...pred, op: "lte" };
    case "gte":
      return { ...pred, op: "lt" };
    case "lt":
      return { ...pred, op: "gte" };
    case "lte":
      return { ...pred, op: "gt" };
    case "eq":
      return { ...pred, op: "neq" };
    case "neq":
      return { ...pred, op: "eq" };
    case "in":
      return { ...pred, op: "nin" };
    case "nin":
      return { ...pred, op: "in" };
    default:
      return null;
  }
}
