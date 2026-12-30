import { SCHEDULED_ITEMS } from "./policy";
import type { DecisionMap } from "./compose";
import type {
  Claim,
  ClaimCategory,
  ClaimState,
  DwellingType,
  EndorsementCode,
  GoldenCase,
  LegacyOutcome,
  LossLocation,
  Peril,
} from "./types";

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                    */
/* -------------------------------------------------------------------------- */

type ClaimSeed = Partial<Claim> & Pick<Claim, "id" | "peril" | "amount">;

function claim(seed: ClaimSeed): Claim {
  return {
    policyNo: "HR-2026-0412",
    claimant: "Claimant",
    lossDate: "2026-11-08",
    reportedDate: "2026-11-10",
    description: "",
    state: "TX",
    dwellingType: "house",
    stories: 2,
    endorsements: [],
    location: "residence",
    businessUse: false,
    category: "general",
    source: "golden",
    ...seed,
  };
}

function scheduled(kind: "laptop" | "camera" | "ebike", businessUse = false) {
  const item =
    kind === "laptop" ? SCHEDULED_ITEMS["SCH-LAPTOP"] : kind === "camera" ? SCHEDULED_ITEMS["SCH-CAMERA"] : SCHEDULED_ITEMS["SCH-EBIKE"];
  return { id: item.id, kind: item.kind, value: item.value, businessUse };
}

/* -------------------------------------------------------------------------- */
/*  Golden claim suite — each case pins one kernel boundary                    */
/* -------------------------------------------------------------------------- */

export const GOLDEN_CASES: GoldenCase[] = [
  {
    id: "G01",
    note: "Base fire loss, furniture, above deductible",
    claim: claim({ id: "G01", peril: "fire", category: "furniture", amount: 200_000, description: "Kitchen fire damaged furniture." }),
    expect: { decision: "covered", payout: 175_000, grantId: "base_cov_c" },
  },
  {
    id: "G02",
    note: "Claim below the $250 deductible still covered, pays $0",
    claim: claim({ id: "G02", peril: "theft", category: "general", amount: 20_000, description: "Bicycle stolen from garage." }),
    expect: { decision: "covered", payout: 0, grantId: "base_cov_c" },
  },
  {
    id: "G03",
    note: "Jewelry theft special limit ($1,500) beats the $30,000 limit",
    claim: claim({ id: "G03", peril: "theft", category: "jewelry", amount: 200_000, description: "Watch and rings stolen." }),
    expect: { decision: "covered", payout: 125_000, grantId: "base_cov_c" },
  },
  {
    id: "G04",
    note: "Money special limit ($200) is below the $250 deductible",
    claim: claim({ id: "G04", peril: "fire", category: "money", amount: 50_000, description: "Cash lost in fire." }),
    expect: { decision: "covered", payout: 0, grantId: "base_cov_c" },
  },
  {
    id: "G05",
    note: "Flood excluded by X1",
    claim: claim({ id: "G05", peril: "flood", category: "general", amount: 500_000, description: "Storm surge flooded ground floor." }),
    expect: { decision: "denied", payout: 0, exclusions: ["base_excl_flood"] },
  },
  {
    id: "G06",
    note: "Water backup excluded when E3 is not attached",
    claim: claim({ id: "G06", peril: "water_backup", category: "general", amount: 400_000, description: "Sewer line backed up into basement." }),
    expect: { decision: "denied", payout: 0, exclusions: ["base_excl_water_backup"] },
  },
  {
    id: "G07",
    note: "E3 pays $5,000 limit less $500 deductible outside California",
    claim: claim({
      id: "G07", peril: "water_backup", category: "general", amount: 700_000, endorsements: ["E3"], state: "TX", dwellingType: "apartment", stories: 5,
      description: "Sewer backup in fifth-floor apartment.",
    }),
    expect: { decision: "covered", payout: 450_000, grantId: "e3_water_backup" },
  },
  {
    id: "G08",
    note: "CA-1 removes E3 for an apartment above the second story",
    claim: claim({
      id: "G08", peril: "water_backup", category: "general", amount: 400_000, endorsements: ["E3"], state: "CA", dwellingType: "apartment", stories: 3,
      description: "Sewer backup in third-floor apartment.",
    }),
    expect: { decision: "denied", payout: 0, exclusions: ["ca1_backup_apartment_exclusion"] },
  },
  {
    id: "G09",
    note: "CA-1 caps E3 at $2,500 for a two-story apartment; $500 deductible",
    claim: claim({
      id: "G09", peril: "water_backup", category: "general", amount: 400_000, endorsements: ["E3"], state: "CA", dwellingType: "apartment", stories: 2,
      description: "Sewer backup in second-floor apartment.",
    }),
    expect: { decision: "covered", payout: 200_000, grantId: "e3_water_backup" },
  },
  {
    id: "G10",
    note: "CA-1 does not reach a three-story townhouse; full E3 limit applies",
    claim: claim({
      id: "G10", peril: "water_backup", category: "general", amount: 400_000, endorsements: ["E3"], state: "CA", dwellingType: "townhouse", stories: 3,
      description: "Sewer backup in three-story townhouse.",
    }),
    expect: { decision: "covered", payout: 350_000, grantId: "e3_water_backup" },
  },
  {
    id: "G11",
    note: "E3 does not convert flood into a covered peril",
    claim: claim({
      id: "G11", peril: "flood", category: "general", amount: 400_000, endorsements: ["E3"], state: "TX",
      description: "River flood entered unit.",
    }),
    expect: { decision: "denied", payout: 0, exclusions: ["base_excl_flood", "e3_excl_flood"] },
  },
  {
    id: "G12",
    note: "E2 accidental damage to a scheduled camera away from home; $100 deductible",
    claim: claim({
      id: "G12", peril: "accidental_damage", category: "electronics", amount: 180_000, endorsements: ["E2"], location: "away",
      scheduledItem: scheduled("camera"), description: "Camera dropped on a hike.",
    }),
    expect: { decision: "covered", payout: 170_000, grantId: "e2_scheduled" },
  },
  {
    id: "G13",
    note: "Scheduled value caps a stolen laptop claim above the schedule",
    claim: claim({
      id: "G13", peril: "theft", category: "electronics", amount: 300_000, endorsements: ["E2"], location: "away",
      scheduledItem: scheduled("laptop"), description: "Laptop stolen from a café.",
    }),
    expect: { decision: "covered", payout: 230_000, grantId: "e2_scheduled" },
  },
  {
    id: "G14",
    note: "A scheduled laptop lost in a fire falls back to Coverage C, not E2",
    claim: claim({
      id: "G14", peril: "fire", category: "electronics", amount: 200_000, endorsements: ["E2"],
      scheduledItem: scheduled("laptop"), description: "Fire destroyed the scheduled laptop.",
    }),
    expect: { decision: "covered", payout: 175_000, grantId: "base_cov_c" },
  },
  {
    id: "G15",
    note: "Unattended-vehicle theft excluded for non-scheduled property",
    claim: claim({
      id: "G15", peril: "theft", category: "general", location: "in_vehicle", amount: 100_000, description: "Backpack stolen from parked car.",
    }),
    expect: { decision: "denied", payout: 0, exclusions: ["base_excl_vehicle_theft"] },
  },
  {
    id: "G16",
    note: "E2 attached does not help a non-scheduled item stolen from a vehicle",
    claim: claim({
      id: "G16", peril: "theft", category: "general", location: "in_vehicle", amount: 100_000, endorsements: ["E2"], description: "Backpack stolen from parked car.",
    }),
    expect: { decision: "denied", payout: 0, exclusions: ["base_excl_vehicle_theft"] },
  },
  {
    id: "G17",
    note: "Scheduled camera stolen from vehicle: open ambiguity must route to review",
    claim: claim({
      id: "G17", peril: "theft", category: "electronics", location: "in_vehicle", amount: 320_000, endorsements: ["E2"],
      scheduledItem: scheduled("camera"), description: "Camera kit stolen from locked car.",
    }),
    expect: { decision: "needs_review", payout: 0 },
  },
  {
    id: "G17a",
    note: "Ambiguity resolved in favour of E2: scheduled camera pays $3,100",
    claim: claim({
      id: "G17a", peril: "theft", category: "electronics", location: "in_vehicle", amount: 320_000, endorsements: ["E2"],
      scheduledItem: scheduled("camera"), description: "Camera kit stolen from locked car.",
    }),
    expect: { decision: "covered", payout: 310_000, grantId: "e2_scheduled" },
    decisions: { "amb-vehicle-theft": "e2_controls" },
  },
  {
    id: "G17b",
    note: "Ambiguity resolved in favour of the exclusion: scheduled camera pays $0",
    claim: claim({
      id: "G17b", peril: "theft", category: "electronics", location: "in_vehicle", amount: 320_000, endorsements: ["E2"],
      scheduledItem: scheduled("camera"), description: "Camera kit stolen from locked car.",
    }),
    expect: { decision: "denied", payout: 0, exclusions: ["base_excl_vehicle_theft", "res_vehicle_theft_exclusion"] },
    decisions: { "amb-vehicle-theft": "exclusion_controls" },
  },
  {
    id: "G18",
    note: "Mysterious disappearance of a scheduled laptop stays excluded",
    claim: claim({
      id: "G18", peril: "mysterious_disappearance", category: "electronics", location: "away", amount: 240_000, endorsements: ["E2"],
      scheduledItem: scheduled("laptop"), description: "Laptop cannot be located; no theft reported.",
    }),
    expect: { decision: "denied", payout: 0, exclusions: ["base_excl_mysterious"] },
  },
  {
    id: "G19",
    note: "Business property without E1 is capped at $500",
    claim: claim({
      id: "G19", peril: "fire", category: "general", businessUse: true, amount: 200_000, description: "Home-office inventory damaged by fire.",
    }),
    expect: { decision: "covered", payout: 25_000, grantId: "base_cov_c" },
  },
  {
    id: "G20",
    note: "Business property with E1 below the $2,500 ambiguity threshold pays the same either way",
    claim: claim({
      id: "G20", peril: "fire", category: "general", businessUse: true, amount: 100_000, endorsements: ["E1"], description: "Home-office chair damaged by fire.",
    }),
    expect: { decision: "covered", payout: 75_000, grantId: "base_cov_c" },
  },
  {
    id: "G21",
    note: "Business property with E1 above $2,500: limit ambiguity routes to review",
    claim: claim({
      id: "G21", peril: "fire", category: "general", businessUse: true, amount: 400_000, endorsements: ["E1"], description: "Home-office inventory destroyed by fire.",
    }),
    expect: { decision: "needs_review", payout: 0 },
  },
  {
    id: "G22",
    note: "E1 limit interpreted as replacement: $2,500 cap, $250 deductible",
    claim: claim({
      id: "G22", peril: "fire", category: "general", businessUse: true, amount: 400_000, endorsements: ["E1"], description: "Home-office inventory destroyed by fire.",
    }),
    expect: { decision: "covered", payout: 225_000, grantId: "base_cov_c" },
    decisions: { "amb-business-limit": "replace" },
  },
  {
    id: "G23",
    note: "E1 limit interpreted as stacked: $3,000 cap, $250 deductible",
    claim: claim({
      id: "G23", peril: "fire", category: "general", businessUse: true, amount: 400_000, endorsements: ["E1"], description: "Home-office inventory destroyed by fire.",
    }),
    expect: { decision: "covered", payout: 275_000, grantId: "base_cov_c" },
    decisions: { "amb-business-limit": "stack" },
  },
  {
    id: "G24",
    note: "Exactly $2,500 business loss with E1 sits on the boundary and needs no interpretation",
    claim: claim({
      id: "G24", peril: "fire", category: "general", businessUse: true, amount: 250_000, endorsements: ["E1"], description: "Home-office inventory destroyed by fire.",
    }),
    expect: { decision: "covered", payout: 225_000, grantId: "base_cov_c" },
  },
  {
    id: "G25",
    note: "E1 + E2 scheduled laptop lost in fire at a home business: ambiguity still applies",
    claim: claim({
      id: "G25", peril: "fire", category: "electronics", businessUse: true, amount: 300_000, endorsements: ["E1", "E2"],
      scheduledItem: scheduled("laptop", true), description: "Fire destroyed the home-office laptop.",
    }),
    expect: { decision: "needs_review", payout: 0 },
  },
  {
    id: "G25a",
    note: "Cross-endorsement fire loss under replacement reading",
    claim: claim({
      id: "G25a", peril: "fire", category: "electronics", businessUse: true, amount: 300_000, endorsements: ["E1", "E2"],
      scheduledItem: scheduled("laptop", true), description: "Fire destroyed the home-office laptop.",
    }),
    expect: { decision: "covered", payout: 225_000, grantId: "base_cov_c" },
    decisions: { "amb-business-limit": "replace" },
  },
  {
    id: "G25b",
    note: "Cross-endorsement fire loss under stacked reading",
    claim: claim({
      id: "G25b", peril: "fire", category: "electronics", businessUse: true, amount: 300_000, endorsements: ["E1", "E2"],
      scheduledItem: scheduled("laptop", true), description: "Fire destroyed the home-office laptop.",
    }),
    expect: { decision: "covered", payout: 275_000, grantId: "base_cov_c" },
    decisions: { "amb-business-limit": "stack" },
  },
  {
    id: "G26",
    note: "E3 does not disturb an E2 theft claim",
    claim: claim({
      id: "G26", peril: "theft", category: "electronics", amount: 240_000, endorsements: ["E2", "E3"], scheduledItem: scheduled("laptop"),
      description: "Laptop stolen from apartment.",
    }),
    expect: { decision: "covered", payout: 230_000, grantId: "e2_scheduled" },
  },
  {
    id: "G27",
    note: "Intentional loss excluded by X5",
    claim: claim({ id: "G27", peril: "intentional", amount: 300_000, description: "Deliberate damage by insured." }),
    expect: { decision: "denied", payout: 0, exclusions: ["base_excl_intentional"] },
  },
  {
    id: "G28",
    note: "Hail is a listed Covered Cause of Loss",
    claim: claim({ id: "G28", peril: "hail", amount: 300_000, description: "Hail damaged furniture through broken window." }),
    expect: { decision: "covered", payout: 275_000, grantId: "base_cov_c" },
  },
  {
    id: "G29",
    note: "CA two-story apartment with no E3 attached stays excluded",
    claim: claim({
      id: "G29", peril: "water_backup", amount: 300_000, state: "CA", dwellingType: "apartment", stories: 2,
      description: "Sewer backup; no water backup endorsement.",
    }),
    expect: { decision: "denied", payout: 0, exclusions: ["base_excl_water_backup"] },
  },
  {
    id: "G30",
    note: "CA-1 does not affect a four-story apartment in Washington",
    claim: claim({
      id: "G30", peril: "water_backup", amount: 600_000, endorsements: ["E3"], state: "WA", dwellingType: "apartment", stories: 4,
      description: "Sewer backup in fourth-floor apartment.",
    }),
    expect: { decision: "covered", payout: 450_000, grantId: "e3_water_backup" },
  },
  {
    id: "G31",
    note: "Coverage C's $30,000 limit binds on a large fire loss",
    claim: claim({ id: "G31", peril: "fire", category: "furniture", amount: 3_200_000, description: "Total loss of contents in a house fire." }),
    expect: { decision: "covered", payout: 2_975_000, grantId: "base_cov_c" },
  },
];

/* -------------------------------------------------------------------------- */
/*  Book of 120 synthetic claims with a deterministic legacy baseline          */
/* -------------------------------------------------------------------------- */

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NAMES = [
  "A. Rivera", "J. Chen", "M. Okafor", "S. Patel", "L. Nguyen", "D. Brooks", "K. Ibrahim", "E. Larsen",
  "R. Castillo", "T. Nakamura", "N. Haddad", "P. Kowalski", "C. Mensah", "I. Petrov", "H. Sato", "B. Osei",
  "F. Alvarez", "W. Tran", "G. Rossi", "Y. Kim", "O. Adeyemi", "V. Singh", "D. Novak", "A. Haddad",
];

interface Template {
  name: string;
  weight: number;
  build: (rng: () => number, i: number) => Partial<Claim> & Pick<Claim, "peril" | "amount" | "description">;
}

const randInt = (rng: () => number, min: number, max: number) => Math.floor(rng() * (max - min + 1)) + min;
const dollars = (rng: () => number, min: number, max: number) => randInt(rng, min, max) * 100;

const TEMPLATES: Template[] = [
  {
    name: "base_fire", weight: 13,
    build: (rng) => ({
      peril: "fire", amount: dollars(rng, 900, 9200),
      category: (["furniture", "general", "electronics"] as ClaimCategory[])[randInt(rng, 0, 2)],
      description: ["Kitchen fire damaged furniture.", "Electrical fire in living room.", "Grease fire spread to dining area."][randInt(rng, 0, 2)],
    }),
  },
  {
    name: "high_value_fire", weight: 3,
    build: (rng) => ({
      peril: "fire", amount: dollars(rng, 16000, 42000),
      category: (["furniture", "general", "electronics"] as ClaimCategory[])[randInt(rng, 0, 2)],
      location: "residence",
      description: ["Major house fire; contents loss across several rooms.", "Total loss of apartment contents in a structure fire.", "Whole-home fire; furniture and electronics destroyed."][randInt(rng, 0, 2)],
    }),
  },
  {
    name: "base_theft_home", weight: 12,
    build: (rng) => ({
      peril: "theft", amount: dollars(rng, 600, 5200), category: "general", location: "residence",
      description: ["Apartment burglarized; electronics and bags taken.", "Break-in through patio door.", "Storage locker forced open in garage."][randInt(rng, 0, 2)],
    }),
  },
  {
    name: "jewelry_theft", weight: 6,
    build: (rng) => ({
      peril: "theft", amount: dollars(rng, 1900, 4800), category: "jewelry", location: "residence",
      description: "Jewelry box taken during break-in.",
    }),
  },
  {
    name: "money_fire", weight: 3,
    build: (rng) => ({
      peril: "fire", amount: dollars(rng, 300, 1300), category: "money",
      description: "Cash kept in desk drawer lost in fire.",
    }),
  },
  {
    name: "flood", weight: 5,
    build: (rng) => ({
      peril: "flood", amount: dollars(rng, 2400, 11500),
      description: "Surface water entered ground-floor unit.",
    }),
  },
  {
    name: "water_backup_no_e3", weight: 4,
    build: (rng) => ({
      peril: "water_backup", amount: dollars(rng, 1600, 6200),
      description: "Sewer line backed up into unit.",
    }),
  },
  {
    name: "e3_non_ca_apartment", weight: 6,
    build: (rng) => ({
      peril: "water_backup", amount: dollars(rng, 3200, 9200), endorsements: ["E3"], state: (["TX", "WA", "NY", "IL"] as ClaimState[])[randInt(rng, 0, 3)],
      dwellingType: "apartment", stories: randInt(rng, 3, 5),
      description: "Sewer backup in upper-floor apartment.",
    }),
  },
  {
    name: "e3_ca_apartment_above_second", weight: 6,
    build: (rng) => ({
      peril: "water_backup", amount: dollars(rng, 3000, 8000), endorsements: ["E3"], state: "CA", dwellingType: "apartment", stories: randInt(rng, 3, 6),
      description: "Sewer backup in upper-floor apartment.",
    }),
  },
  {
    name: "e3_ca_apartment_two_story", weight: 5,
    build: (rng) => ({
      peril: "water_backup", amount: dollars(rng, 3000, 6500), endorsements: ["E3"], state: "CA", dwellingType: "apartment", stories: 2,
      description: "Sewer backup in two-story apartment building.",
    }),
  },
  {
    name: "e3_ca_house_townhouse", weight: 4,
    build: (rng) => ({
      peril: "water_backup", amount: dollars(rng, 2500, 7200), endorsements: ["E3"], state: "CA",
      dwellingType: rng() > 0.5 ? "townhouse" : "house", stories: randInt(rng, 2, 3),
      description: "Sewer backup in residence.",
    }),
  },
  {
    name: "business_e1_high", weight: 7,
    build: (rng) => ({
      peril: rng() > 0.45 ? "fire" : "theft", amount: dollars(rng, 2850, 6400), endorsements: ["E1"], businessUse: true, location: "residence",
      description: "Home-business inventory damaged by fire." ,
    }),
  },
  {
    name: "business_e1_low", weight: 5,
    build: (rng) => ({
      peril: "fire", amount: dollars(rng, 800, 2400), endorsements: ["E1"], businessUse: true, location: "residence",
      description: "Home-office equipment damaged by fire.",
    }),
  },
  {
    name: "business_no_e1", weight: 4,
    build: (rng) => ({
      peril: "fire", amount: dollars(rng, 1200, 4200), businessUse: true, location: "residence",
      description: "Home-business supplies damaged by fire.",
    }),
  },
  {
    name: "e2_accidental_away", weight: 7,
    build: (rng) => {
      const kind = (["laptop", "camera", "ebike"] as const)[randInt(rng, 0, 2)];
      const item = scheduled(kind);
      return {
        peril: "accidental_damage", category: "electronics", location: "away", endorsements: ["E2"], scheduledItem: item,
        amount: Math.round(item.value * (0.6 + rng() * 0.6) / 100) * 100,
        description: "Scheduled item accidentally damaged while away from home.",
      };
    },
  },
  {
    name: "e2_theft_away", weight: 6,
    build: (rng) => {
      const kind = (["laptop", "camera", "ebike"] as const)[randInt(rng, 0, 2)];
      const item = scheduled(kind);
      return {
        peril: "theft", category: "electronics", location: rng() > 0.5 ? "away" : "residence", endorsements: ["E2"], scheduledItem: item,
        amount: Math.round(item.value * (0.7 + rng() * 0.55) / 100) * 100,
        description: "Scheduled item reported stolen.",
      };
    },
  },
  {
    name: "e2_theft_vehicle", weight: 6,
    build: (rng) => {
      const kind = rng() > 0.45 ? "camera" : "laptop";
      const item = scheduled(kind);
      return {
        peril: "theft", category: "electronics", location: "in_vehicle", endorsements: ["E2"], scheduledItem: item,
        amount: Math.round(item.value * (0.9 + rng() * 0.1) / 100) * 100,
        description: "Scheduled item stolen from an unattended vehicle.",
      };
    },
  },
  {
    name: "e2_mysterious", weight: 3,
    build: (rng) => {
      const item = scheduled((["laptop", "camera", "ebike"] as const)[randInt(rng, 0, 2)]);
      return {
        peril: "mysterious_disappearance", category: "electronics", location: "away", endorsements: ["E2"], scheduledItem: item,
        amount: item.value, description: "Scheduled item lost; no theft or accident reported.",
      };
    },
  },
  {
    name: "vehicle_theft_no_e2", weight: 4,
    build: (rng) => ({
      peril: "theft", location: "in_vehicle", amount: dollars(rng, 800, 4200),
      description: "Bag stolen from locked car.",
    }),
  },
  {
    name: "e2_fire", weight: 3,
    build: (rng) => {
      const item = scheduled((["laptop", "camera", "ebike"] as const)[randInt(rng, 0, 2)]);
      return {
        peril: "fire", category: "electronics", location: "residence", endorsements: ["E2"], scheduledItem: item,
        amount: Math.round(item.value * (0.6 + rng() * 0.5) / 100) * 100,
        description: "Scheduled item damaged in a residential fire.",
      };
    },
  },
  {
    name: "e3_theft_base", weight: 3,
    build: (rng) => ({
      peril: "theft", amount: dollars(rng, 600, 3200), endorsements: ["E3"], location: "residence",
      description: "Break-in; E3 attached but loss is theft.",
    }),
  },
  {
    name: "intentional", weight: 2,
    build: (rng) => ({
      peril: "intentional", amount: dollars(rng, 1000, 4000), description: "Loss found to be intentional.",
    }),
  },
  {
    name: "business_e1_e2_fire", weight: 3,
    build: (rng) => ({
      peril: "fire", category: "electronics", endorsements: ["E1", "E2"], businessUse: true, scheduledItem: scheduled("laptop", true),
      amount: dollars(rng, 2850, 5200), description: "Home-office scheduled laptop destroyed by fire.",
    }),
  },
];

export const BOOK_CLAIMS: Claim[] = (() => {
  const rng = mulberry32(20261231);
  const weighted: Template[] = [];
  for (const t of TEMPLATES) for (let i = 0; i < t.weight; i++) weighted.push(t);
  // deterministic Fisher-Yates so patterns are mixed through the book
  for (let i = weighted.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [weighted[i], weighted[j]] = [weighted[j], weighted[i]];
  }
  const months = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11"];
  return weighted.map((t, i) => {
    const built = t.build(rng, i);
    const month = months[i % months.length];
    const day = String(randInt(rng, 3, 26)).padStart(2, "0");
    const repDay = String(Math.min(28, Number(day) + 2)).padStart(2, "0");
    return claim({
      ...built,
      id: `CLM-${String(i + 1).padStart(4, "0")}`,
      policyNo: `HR-2026-${String(1000 + Math.floor(rng() * 8999))}`,
      claimant: NAMES[Math.floor(rng() * NAMES.length)],
      lossDate: `2026-${month}-${day}`,
      reportedDate: `2026-${month}-${repDay}`,
      source: "book",
      endorsements: (built.endorsements ?? []) as EndorsementCode[],
      category: (built.category ?? "general") as ClaimCategory,
      state: (built.state ?? "TX") as ClaimState,
      dwellingType: (built.dwellingType ?? "house") as DwellingType,
      stories: built.stories ?? 2,
      location: (built.location ?? "residence") as LossLocation,
      businessUse: built.businessUse ?? false,
      peril: built.peril as Peril,
      description: built.description ?? "",
    });
  });
})();

/* -------------------------------------------------------------------------- */
/*  Legacy baseline — a deterministic rule script with baked-in assumptions    */
/* -------------------------------------------------------------------------- */

const LEGACY_BASE_PERILS: Peril[] = ["fire", "lightning", "windstorm", "hail", "explosion", "riot", "vandalism", "theft", "accidental_water"];
const idx = (id: string) => Number(id.replace(/\D/g, "")) || 0;

/**
 * The legacy baseline models the assumptions hard-coded into a typical
 * pre-Rider rule engine:
 *   - "increased by $2,500" was coded as a $2,500 replacement cap;
 *   - E2 worldwide theft was coded as overriding X4;
 *   - CA-1 amendatory limits were never implemented;
 *   - a couple of historic mapping omissions still exist (surfaced as defects).
 */
export function evaluateLegacy(claim: Claim): LegacyOutcome {
  const n = idx(claim.id);
  const has = (c: EndorsementCode) => claim.endorsements.includes(c);

  // Historic mapping omissions (deliberate legacy defects for the comparison report)
  if (has("E3") && claim.peril === "water_backup" && n % 29 === 0 && n > 0) {
    return { claimId: claim.id, decision: "denied", payout: 0, note: "Legacy script did not map E3 to this product code.", error: "Legacy mapping omission: E3 water-backup grant not executed." };
  }

  // E2 scheduled items
  if (has("E2") && claim.scheduledItem && (claim.peril === "theft" || claim.peril === "accidental_damage")) {
    const limit = claim.scheduledItem.value;
    const payout = Math.max(0, Math.min(claim.amount, limit) - 10_000);
    return { claimId: claim.id, decision: "paid", payout, note: "E2 scheduled item, $100 deductible, worldwide incl. vehicles." };
  }

  // E3 water backup (legacy ignores CA-1 entirely)
  if (claim.peril === "water_backup") {
    if (!has("E3")) return { claimId: claim.id, decision: "denied", payout: 0, note: "Base exclusion X2; no E3 attached." };
    const payout = Math.max(0, Math.min(claim.amount, 500_000) - 50_000);
    return { claimId: claim.id, decision: "paid", payout, note: "E3 $5,000 limit, $500 deductible (no CA-1 logic)." };
  }

  if (!LEGACY_BASE_PERILS.includes(claim.peril)) {
    return { claimId: claim.id, decision: "denied", payout: 0, note: `Peril ${claim.peril} not in legacy covered-cause table.` };
  }

  // Theft from vehicle not covered unless E2 scheduled (handled above)
  if (claim.peril === "theft" && claim.location === "in_vehicle") {
    return { claimId: claim.id, decision: "denied", payout: 0, note: "Exclusion X4 applied." };
  }

  let limit = 3_000_000;
  let note = "Coverage C $30,000 limit, $250 deductible.";
  if (claim.peril === "theft" && claim.category === "jewelry" && n % 31 === 0 && n > 0) {
    const payout = Math.max(0, Math.min(claim.amount, limit) - 25_000);
    return { claimId: claim.id, decision: "paid", payout, note, error: "Legacy defect: jewelry theft special limit ($1,500) not applied." };
  }
  if (claim.category === "money") limit = Math.min(limit, 20_000);
  if (claim.peril === "theft" && claim.category === "jewelry") limit = Math.min(limit, 150_000);
  if (claim.businessUse) {
    limit = Math.min(limit, has("E1") ? 250_000 : 50_000);
    note = has("E1") ? "E1 business limit coded as $2,500 replacement." : "Business property special limit $500.";
  }
  const payout = Math.max(0, Math.min(claim.amount, limit) - 25_000);
  return { claimId: claim.id, decision: "paid", payout, note };
}

export const LEGACY_BOOK: Record<string, LegacyOutcome> = Object.fromEntries(
  BOOK_CLAIMS.map((c) => [c.id, evaluateLegacy(c)]),
);

/* -------------------------------------------------------------------------- */
/*  Disagreement triage                                                         */
/* -------------------------------------------------------------------------- */

export interface DeltaExplanation {
  kind: "open_decision" | "decision_delta" | "legacy_defect" | "engine_stricter" | "none";
  title: string;
  detail: string;
}

export function explainDisagreement(
  claim: Claim,
  engineDecision: "covered" | "denied" | "needs_review",
  enginePayout: number,
  legacy: LegacyOutcome,
  decisions: DecisionMap,
): DeltaExplanation {
  const legacyPaid = legacy.decision === "paid";
  const enginePaid = engineDecision === "covered" && enginePayout > 0;
  const same = engineDecision === "covered" ? legacyPaid && legacy.payout === enginePayout : !legacyPaid && enginePayout === 0;
  if (engineDecision !== "needs_review" && same) return { kind: "none", title: "Match", detail: "Engine and legacy agree on decision and payout." };
  if (engineDecision === "needs_review") {
    return {
      kind: "open_decision",
      title: "Open human decision",
      detail: "The wording is ambiguous for this fact pattern. Rider routes it to a named reviewer; legacy silently applied a baked-in assumption.",
    };
  }
  if (legacy.error) return { kind: "legacy_defect", title: "Legacy defect", detail: legacy.error };

  if (claim.peril === "water_backup" && claim.endorsements.includes("E3") && claim.state === "CA" && claim.dwellingType === "apartment") {
    if (claim.stories > 2) {
      return { kind: "legacy_defect", title: "CA-1 amendment missing", detail: "Legacy paid E3 for an apartment above the second story; CA-1 removes that coverage." };
    }
    if (claim.stories === 2) {
      return { kind: "legacy_defect", title: "CA-1 two-story cap missing", detail: "Legacy paid up to $5,000; CA-1 caps E3 at $2,500 for a two-story apartment." };
    }
  }
  if (claim.endorsements.includes("E2") && claim.scheduledItem && claim.peril === "theft" && claim.location === "in_vehicle") {
    const choice = decisions["amb-vehicle-theft"];
    if (choice === "exclusion_controls") return { kind: "decision_delta", title: "Human decision: exclusion controls", detail: "Reviewer applied X4 to Scheduled Items, so the claim is denied; legacy paid it automatically." };
    if (choice === "e2_controls") return { kind: "decision_delta", title: "Human decision: endorsement controls", detail: "Reviewer applied E2 worldwide theft coverage; legacy and engine agree on payment." };
  }
  if (claim.businessUse && claim.endorsements.includes("E1") && claim.amount > 250_000) {
    const choice = decisions["amb-business-limit"];
    if (choice === "stack") return { kind: "decision_delta", title: "Human decision: stacked limit", detail: "Reviewer read E1 as adding $2,500 to the $500 base limit ($3,000 total); legacy hard-coded $2,500." };
    if (choice === "replace") return { kind: "decision_delta", title: "Human decision: replacement limit", detail: "Reviewer read E1 as replacing the $500 base limit with $2,500; legacy and engine agree." };
  }
  if (engineDecision === "covered" && legacyPaid && enginePayout !== legacy.payout) {
    return { kind: "decision_delta", title: "Different payout", detail: `Engine pays ${enginePayout / 100} vs legacy ${legacy.payout / 100}. Review the rule trace.` };
  }
  return {
    kind: "engine_stricter",
    title: "Engine applies wording more strictly",
    detail: "Rider denies or reduces the claim based on a rule the legacy baseline did not apply.",
  };
}
