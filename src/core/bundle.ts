import type { Ambiguity, Citation, DocId, PolicyBundle, Rule, SectionId } from "./types";
import { and, eq, gt, has, isIn, not, scheduled } from "./predicates";

export function cite(docId: DocId, sectionId: SectionId, quote: string): Citation {
  return { docId, sectionId, quote };
}

const BASE_GRANT = "base_cov_c";
const E2_GRANT = "e2_scheduled";
const E3_GRANT = "e3_water_backup";

const BASE_PERILS = [
  "fire",
  "lightning",
  "windstorm",
  "hail",
  "explosion",
  "riot",
  "vandalism",
  "theft",
  "accidental_water",
];

/* -------------------------------------------------------------------------- */
/*  Base compiled rules                                                        */
/* -------------------------------------------------------------------------- */

export const BASE_RULES: Rule[] = [
  {
    id: BASE_GRANT,
    title: "Coverage C — Personal Property",
    stage: "grant",
    origin: "base",
    when: and(
      isIn("peril", BASE_PERILS),
      not(and(has("E2"), scheduled(), isIn("peril", ["theft", "accidental_damage"]))),
    ),
    grant: {
      id: BASE_GRANT,
      label: "Coverage C — Personal Property",
      limit: { kind: "fixed", amount: 3_000_000 },
      deductible: 25_000,
    },
    sources: [
      cite("HR-100", "HR-C-1", "We cover direct physical loss to personal property owned or used by you while at the residence premises or away from it, caused by a Covered Cause of Loss."),
      cite("HR-100", "HR-C-2", "Covered Causes of Loss are: fire; lightning; windstorm; hail; explosion; riot; vandalism; theft; and accidental discharge of water from plumbing, heating, or air-conditioning systems."),
      cite("HR-100", "HR-C-4", "A deductible of $250 applies to each loss covered under Coverage C."),
    ],
    tags: ["$30,000 limit", "$250 deductible"],
  },
  {
    id: E2_GRANT,
    title: "Scheduled Electronics — Scheduled Items",
    stage: "grant",
    origin: "endorsement",
    when: and(has("E2"), scheduled(), isIn("peril", ["theft", "accidental_damage"])),
    grant: {
      id: E2_GRANT,
      label: "Scheduled Electronics (E2)",
      limit: { kind: "scheduled" },
      deductible: 10_000,
    },
    sources: [
      cite("E2", "E2-I", "We cover Scheduled Items for direct physical loss, including theft and accidental damage, anywhere in the world."),
      cite("E2", "E2-I", "For a Scheduled Item, this coverage is provided in place of Coverage C."),
      cite("E2", "E2-II", "The Scheduled Items and their agreed values are: Summit 14 laptop, $2,400; Aperture X2 camera kit, $3,200; Volta City e-bike, $1,600."),
      cite("E2", "E2-III", "The most we will pay for any one Scheduled Item is the amount shown for that item in the Schedule."),
      cite("E2", "E2-IV", "A deductible of $100 applies to each Scheduled Item claimed under this endorsement, in place of the Coverage C deductible."),
      cite("E2", "E2-V", "This endorsement is subject to the exclusions in the Base Form, except to the extent they are inconsistent with this endorsement."),
    ],
    tags: ["scheduled value", "$100 per item"],
  },
  {
    id: E3_GRANT,
    title: "Water Backup and Sump Overflow",
    stage: "grant",
    origin: "endorsement",
    when: and(has("E3"), eq("peril", "water_backup")),
    grant: {
      id: E3_GRANT,
      label: "Water Backup (E3)",
      limit: { kind: "fixed", amount: 500_000 },
      deductible: 50_000,
      neutralizes: ["base_excl_water_backup"],
    },
    sources: [
      cite("E3", "E3-I", "We cover direct physical loss to personal property caused by water which backs up through sewers or drains, or water which overflows from a sump pump."),
      cite("E3", "E3-I", "This coverage replaces Exclusion X2 of the Base Form."),
      cite("E3", "E3-II", "The most we will pay under this endorsement is $5,000 per loss."),
      cite("E3", "E3-III", "A deductible of $500 applies to each loss covered under this endorsement, in place of the Coverage C deductible."),
    ],
    tags: ["$5,000 limit", "$500 deductible"],
  },

  /* ----------------------------- Exclusions ------------------------------ */
  {
    id: "base_excl_flood",
    title: "Flood and surface water",
    stage: "exclude",
    origin: "base",
    when: isIn("peril", ["flood"]),
    exclude: { id: "base_excl_flood", label: "Flood, surface water and overflow (Exclusion X1)" },
    sources: [cite("HR-100", "XR-1", "We do not cover loss caused by flood, surface water, waves, tidal water, storm surge, or overflow of a body of water, whether or not driven by wind.")],
  },
  {
    id: "base_excl_water_backup",
    title: "Water backup",
    stage: "exclude",
    origin: "base",
    when: isIn("peril", ["water_backup"]),
    exclude: { id: "base_excl_water_backup", label: "Water backup through sewers or drains (Exclusion X2)" },
    sources: [cite("HR-100", "XR-2", "We do not cover loss caused by water which backs up through sewers or drains, or water which overflows from a sump pump.")],
  },
  {
    id: "base_excl_mysterious",
    title: "Mysterious disappearance",
    stage: "exclude",
    origin: "base",
    when: isIn("peril", ["mysterious_disappearance"]),
    exclude: { id: "base_excl_mysterious", label: "Mysterious disappearance (Exclusion X3)" },
    sources: [cite("HR-100", "XR-3", "We do not cover mysterious disappearance of property, or property that is lost or misplaced unless the loss results from theft.")],
  },
  {
    id: "base_excl_vehicle_theft",
    title: "Theft from an unattended vehicle",
    stage: "exclude",
    origin: "base",
    when: and(eq("peril", "theft"), eq("location", "in_vehicle")),
    exclude: { id: "base_excl_vehicle_theft", label: "Theft from an unattended vehicle (Exclusion X4)" },
    sources: [cite("HR-100", "XR-4", "We do not cover theft of property from an unattended vehicle.")],
  },
  {
    id: "base_excl_intentional",
    title: "Intentional loss",
    stage: "exclude",
    origin: "base",
    when: isIn("peril", ["intentional"]),
    exclude: { id: "base_excl_intentional", label: "Intentional loss (Exclusion X5)" },
    sources: [cite("HR-100", "XR-5", "We do not cover loss caused intentionally by you or at your direction.")],
  },
  {
    id: "e3_excl_flood",
    title: "Flood exclusion under E3",
    stage: "exclude",
    origin: "endorsement",
    when: and(has("E3"), isIn("peril", ["flood"])),
    exclude: { id: "e3_excl_flood", label: "Flood and water entering from outside (E3 ¶4)" },
    sources: [cite("E3", "E3-IV", "We do not cover loss caused by flood, surface water, or water entering from outside the building.")],
  },
  {
    id: "ca1_backup_apartment_exclusion",
    title: "CA-1 — No E3 coverage above the second story",
    stage: "exclude",
    origin: "state_amendment",
    when: and(
      has("E3"),
      eq("state", "CA"),
      eq("dwellingType", "apartment"),
      gt("stories", 2),
      eq("peril", "water_backup"),
    ),
    exclude: { id: "ca1_backup_apartment_exclusion", label: "CA-1: E3 does not apply to an apartment above the second story" },
    sources: [
      cite("CA-1", "CA-1-I", "This endorsement applies only to residence premises located in California."),
      cite("CA-1", "CA-1-II", "For policies in California, Endorsement E3 does not apply to an apartment unit located above the second story of a building."),
    ],
  },

  /* ------------------------------- Limits -------------------------------- */
  {
    id: "base_money_cap",
    title: "Special limit — money and securities",
    stage: "limit",
    origin: "base",
    when: eq("category", "money"),
    limit: { target: BASE_GRANT, max: 20_000, label: "Money, bullion and securities — $200" },
    sources: [cite("HR-100", "HR-C-3", "(a) $200 for money, bullion, and securities;")],
  },
  {
    id: "base_jewelry_theft_cap",
    title: "Special limit — jewelry theft",
    stage: "limit",
    origin: "base",
    when: and(eq("category", "jewelry"), eq("peril", "theft")),
    limit: { target: BASE_GRANT, max: 150_000, label: "Theft of jewelry, watches and furs — $1,500" },
    sources: [cite("HR-100", "HR-C-3", "(b) $1,500 for theft of jewelry, watches, and furs;")],
  },
  {
    id: "base_business_cap",
    title: "Special limit — Business Property (no E1)",
    stage: "limit",
    origin: "base",
    when: and(eq("businessUse", true), not(has("E1"))),
    limit: { target: BASE_GRANT, max: 50_000, label: "Business Property — $500" },
    sources: [cite("HR-100", "HR-C-3", "(c) $500 for Business Property.")],
  },
  {
    id: "ca1_backup_two_story_cap",
    title: "CA-1 — Two-story apartment limit",
    stage: "limit",
    origin: "state_amendment",
    when: and(
      has("E3"),
      eq("state", "CA"),
      eq("dwellingType", "apartment"),
      eq("stories", 2),
      eq("peril", "water_backup"),
    ),
    limit: { target: E3_GRANT, max: 250_000, label: "CA-1: E3 limit for a two-story apartment — $2,500" },
    sources: [
      cite("CA-1", "CA-1-I", "This endorsement applies only to residence premises located in California."),
      cite("CA-1", "CA-1-III", "For an apartment unit in a two-story building, the most we will pay under Endorsement E3 is $2,500 per loss."),
    ],
  },
];

/* -------------------------------------------------------------------------- */
/*  Ambiguities — the two drafting questions the compiler refuses to guess     */
/* -------------------------------------------------------------------------- */

const AMB_BUSINESS_TRIGGER = and(eq("businessUse", true), has("E1"), gt("amount", 250_000));
const AMB_VEHICLE_TRIGGER = and(has("E2"), scheduled(), eq("peril", "theft"), eq("location", "in_vehicle"));

export const AMBIGUITIES: Ambiguity[] = [
  {
    id: "amb-business-limit",
    title: "Does E1's $2,500 limit replace or stack on Coverage C's $500 limit?",
    question:
      "Coverage C caps Business Property at $500. Endorsement E1 says the most it will pay for Business Property under the endorsement is $2,500. When both are in effect, is the total cap $2,500 (replacement) or $3,000 ($500 + $2,500)?",
    trigger: AMB_BUSINESS_TRIGGER,
    triggerLabel: "Business Property loss above $2,500 with Endorsement E1 in effect",
    clauses: [
      cite("HR-100", "HR-C-3", "(c) $500 for Business Property."),
      cite("E1", "E1-I", "The most we will pay for Business Property under this endorsement is $2,500 per loss."),
    ],
    whyItMatters:
      "On a $4,000 fire loss to home-office inventory, replacement pays $2,250 and stacking pays $2,750 — a $500 difference per claim, repeated across every business-property loss.",
    options: [
      {
        id: "replace",
        label: "Replacement",
        summary: "$2,500 is the total Business Property cap.",
        detail:
          "E1's specific $2,500 limit replaces the $500 special limit in Coverage C. The maximum payable is $2,500 less the $250 deductible.",
        resolutionRules: [
          {
            id: "res_business_cap_2500",
            title: "Business Property cap — $2,500 (replacement)",
            stage: "limit",
            origin: "decision",
            decisionId: "amb-business-limit",
            when: and(eq("businessUse", true), has("E1")),
            limit: { target: BASE_GRANT, max: 250_000, label: "Business Property — $2,500 (E1 replaces base limit)" },
            sources: [
              cite("E1", "E1-I", "The most we will pay for Business Property under this endorsement is $2,500 per loss."),
              cite("HR-100", "HR-C-3", "(c) $500 for Business Property."),
            ],
          },
        ],
      },
      {
        id: "stack",
        label: "Stacked",
        summary: "$500 base + $2,500 E1 = $3,000 total.",
        detail:
          "E1 adds its $2,500 limit on top of Coverage C's $500 special limit. The maximum payable is $3,000 less the $250 deductible.",
        resolutionRules: [
          {
            id: "res_business_cap_3000",
            title: "Business Property cap — $3,000 (stacked)",
            stage: "limit",
            origin: "decision",
            decisionId: "amb-business-limit",
            when: and(eq("businessUse", true), has("E1")),
            limit: { target: BASE_GRANT, max: 300_000, label: "Business Property — $3,000 ($500 base + $2,500 E1)" },
            sources: [
              cite("HR-100", "HR-C-3", "(c) $500 for Business Property."),
              cite("E1", "E1-I", "The most we will pay for Business Property under this endorsement is $2,500 per loss."),
            ],
          },
        ],
      },
    ],
    precedentScope: "All Harbor Renters 2026 policies with E1 attached and Business Property losses above $2,500.",
  },
  {
    id: "amb-vehicle-theft",
    title: "Does E2's worldwide theft coverage override the unattended-vehicle exclusion?",
    question:
      "E2 covers Scheduled Items for theft anywhere in the world and says it is subject to Base Form exclusions only to the extent they are inconsistent with the endorsement. Exclusion X4 bars theft from an unattended vehicle. Which provision controls for a Scheduled Item stolen from a vehicle?",
    trigger: AMB_VEHICLE_TRIGGER,
    triggerLabel: "Scheduled Item theft from an unattended vehicle with E2 in effect",
    clauses: [
      cite("E2", "E2-I", "We cover Scheduled Items for direct physical loss, including theft and accidental damage, anywhere in the world."),
      cite("HR-100", "XR-4", "We do not cover theft of property from an unattended vehicle."),
      cite("E2", "E2-V", "This endorsement is subject to the exclusions in the Base Form, except to the extent they are inconsistent with this endorsement."),
    ],
    whyItMatters:
      "On a stolen $3,200 camera kit, one reading pays $3,100 and the other pays $0. The wording can be argued both ways; the policy does not say which clause wins.",
    options: [
      {
        id: "e2_controls",
        label: "Endorsement controls",
        summary: "E2 pays for Scheduled Items stolen from a vehicle.",
        detail:
          "The specific worldwide theft grant in E2 conflicts with the general vehicle exclusion in X4, and the specific coverage controls. Payout is the scheduled value (or claimed amount, if less) less the $100 E2 deductible.",
        resolutionRules: [
          {
            id: "res_vehicle_theft_e2_override",
            title: "E2 worldwide theft controls over Exclusion X4",
            stage: "override",
            origin: "decision",
            decisionId: "amb-vehicle-theft",
            when: and(has("E2"), scheduled(), eq("peril", "theft"), eq("location", "in_vehicle")),
            override: { neutralizes: ["base_excl_vehicle_theft"], label: "E2 overrides the unattended-vehicle exclusion for Scheduled Items" },
            sources: [
              cite("E2", "E2-I", "We cover Scheduled Items for direct physical loss, including theft and accidental damage, anywhere in the world."),
              cite("HR-100", "XR-4", "We do not cover theft of property from an unattended vehicle."),
            ],
          },
        ],
      },
      {
        id: "exclusion_controls",
        label: "Exclusion controls",
        summary: "The vehicle exclusion bars the claim; payout is $0.",
        detail:
          "E2 is subject to the Base Form exclusions except where inconsistent, and it does not expressly override X4. The unattended-vehicle exclusion continues to apply to Scheduled Items. Payout is $0.",
        resolutionRules: [
          {
            id: "res_vehicle_theft_exclusion",
            title: "Unattended-vehicle exclusion applies to Scheduled Items",
            stage: "exclude",
            origin: "decision",
            decisionId: "amb-vehicle-theft",
            when: AMB_VEHICLE_TRIGGER,
            exclude: { id: "res_vehicle_theft_excluded", label: "Decision: unattended-vehicle exclusion applies to Scheduled Items" },
            sources: [
              cite("HR-100", "XR-4", "We do not cover theft of property from an unattended vehicle."),
              cite("E2", "E2-V", "This endorsement is subject to the exclusions in the Base Form, except to the extent they are inconsistent with this endorsement."),
            ],
          },
        ],
      },
    ],
    precedentScope: "All Harbor Renters 2026 policies with E2 attached and Scheduled Item thefts from unattended vehicles.",
  },
];

export const BASE_BUNDLE: PolicyBundle = {
  id: "harbor-renters-2026",
  productId: "HARBOR-RENTERS-2026",
  version: "1.4.0",
  name: "Harbor Renters 2026",
  status: "Verified compile · 2 decisions open",
  compiledAt: "2026-12-30T14:20:00.000Z",
  rules: BASE_RULES,
  ambiguities: AMBIGUITIES,
  checks: [
    { id: "gate-citations", label: "Citation lock", detail: "Every rule quote appears verbatim in its cited section.", kind: "citation" },
    { id: "gate-coverage", label: "Clause accounting", detail: "Every operative section maps to at least one rule; every other section has an explicit disposition.", kind: "coverage" },
    { id: "gate-tests", label: "Golden claim suite", detail: "Boundary, endorsement and state-precedence claims must pass.", kind: "test" },
    { id: "gate-mutation", label: "Rule mutation score", detail: "The test suite must kill the seeded rule mutants.", kind: "mutation" },
    { id: "gate-ambiguity", label: "Ambiguity gate", detail: "No ambiguous fact pattern is silently decided. Open questions route to a named human decision.", kind: "ambiguity" },
  ],
};
