import { usd } from "./money";
import type { Rule } from "./types";

/**
 * Sandbox levers for the Impact Studio. A lever rewrites one numeric dimension
 * of the composed rule bundle; nothing here is used for the certified bundle.
 */
export interface Levers {
  covCLimit: number;
  baseDeductible: number;
  jewelryTheftCap: number;
  e3Limit: number;
  e3Deductible: number;
  e2Deductible: number;
  e1BusinessCap: number;
  caTwoStoryCap: number;
}

export const DEFAULT_LEVERS: Levers = {
  covCLimit: 3_000_000,
  baseDeductible: 25_000,
  jewelryTheftCap: 150_000,
  e3Limit: 500_000,
  e3Deductible: 50_000,
  e2Deductible: 10_000,
  e1BusinessCap: 250_000,
  caTwoStoryCap: 250_000,
};

export const LEVER_META: {
  key: keyof Levers;
  label: string;
  help: string;
  min: number;
  max: number;
  step: number;
}[] = [
  { key: "covCLimit", label: "Coverage C limit", help: "Base personal property limit (HR-100 I.C.1)", min: 1_500_000, max: 5_000_000, step: 250_000 },
  { key: "baseDeductible", label: "Base deductible", help: "Applied to every Coverage C loss (I.C.4)", min: 0, max: 100_000, step: 5_000 },
  { key: "jewelryTheftCap", label: "Jewelry theft sublimit", help: "Theft of jewelry, watches and furs (I.C.3.b)", min: 50_000, max: 400_000, step: 25_000 },
  { key: "e3Limit", label: "Water backup limit", help: "E3 per-loss maximum before CA-1", min: 250_000, max: 1_000_000, step: 50_000 },
  { key: "e3Deductible", label: "Water backup deductible", help: "E3 deductible per loss", min: 25_000, max: 150_000, step: 5_000 },
  { key: "e2Deductible", label: "Scheduled item deductible", help: "E2 deductible per scheduled item", min: 0, max: 50_000, step: 5_000 },
  { key: "e1BusinessCap", label: "E1 business property cap", help: "Cap added by E1 (stacked reading adds $500 base)", min: 50_000, max: 500_000, step: 25_000 },
  { key: "caTwoStoryCap", label: "CA-1 two-story cap", help: "E3 cap for two-story CA apartments (CA-1 ¶3)", min: 50_000, max: 500_000, step: 25_000 },
];

export function changedLevers(levers: Levers): (keyof Levers)[] {
  return (Object.keys(DEFAULT_LEVERS) as (keyof Levers)[]).filter((k) => levers[k] !== DEFAULT_LEVERS[k]);
}

/** Return a new rule array with lever dimensions applied. Pure; input is untouched. */
export function applyLevers(rules: Rule[], levers: Levers): Rule[] {
  const out = JSON.parse(JSON.stringify(rules)) as Rule[];
  for (const rule of out) {
    if (rule.id === "base_cov_c" && rule.grant) {
      if (rule.grant.limit.kind === "fixed") rule.grant.limit.amount = levers.covCLimit;
      rule.grant.deductible = levers.baseDeductible;
    }
    if (rule.id === "e2_scheduled" && rule.grant) {
      rule.grant.deductible = levers.e2Deductible;
    }
    if (rule.id === "e3_water_backup" && rule.grant) {
      if (rule.grant.limit.kind === "fixed") rule.grant.limit.amount = levers.e3Limit;
      rule.grant.deductible = levers.e3Deductible;
    }
    if (rule.id === "base_jewelry_theft_cap" && rule.limit) {
      rule.limit.max = levers.jewelryTheftCap;
      rule.limit.label = `Theft of jewelry, watches and furs — ${usd(levers.jewelryTheftCap)}`;
    }
    if (rule.id === "ca1_backup_two_story_cap" && rule.limit) {
      rule.limit.max = levers.caTwoStoryCap;
      rule.limit.label = `CA-1: E3 limit for a two-story apartment — ${usd(levers.caTwoStoryCap)}`;
    }
    if (rule.id === "res_business_cap_2500" && rule.limit) {
      rule.limit.max = levers.e1BusinessCap;
      rule.limit.label = `Business Property — ${usd(levers.e1BusinessCap)} (E1 replaces base limit)`;
    }
    if (rule.id === "res_business_cap_3000" && rule.limit) {
      rule.limit.max = 50_000 + levers.e1BusinessCap;
      rule.limit.label = `Business Property — ${usd(50_000 + levers.e1BusinessCap)} ($500 base + ${usd(levers.e1BusinessCap)} E1)`;
    }
  }
  return out;
}
