import type { PolicyDocument, ScheduledItemDef } from "./types";

/**
 * SYNTHETIC DEMO PRODUCT — "Harbor Renters 2026".
 * This wording was authored for the Rider hackathon build. It is not a real
 * insurance policy and is not legal advice. It deliberately carries two
 * realistic drafting ambiguities that Rider surfaces for human decision.
 */

export const PRODUCT = {
  carrier: "Harbor Mutual Insurance Company (illustrative)",
  name: "Harbor Renters 2026",
  productCode: "HR-100 + E1 / E2 / E3 / CA-1",
  line: "Personal lines — renters property",
  effective: "01 Jan 2026",
  jurisdiction: "CA · TX · WA · NY · IL",
  baseLimit: 3_000_000, // $30,000 Coverage C
  baseDeductible: 25_000, // $250
};

export const SCHEDULED_ITEMS: Record<string, ScheduledItemDef> = {
  "SCH-LAPTOP": { id: "SCH-LAPTOP", kind: "laptop", label: "Summit 14 laptop", value: 240_000 },
  "SCH-CAMERA": { id: "SCH-CAMERA", kind: "camera", label: "Aperture X2 camera kit", value: 320_000 },
  "SCH-EBIKE": { id: "SCH-EBIKE", kind: "ebike", label: "Volta City e-bike", value: 160_000 },
};

export const POLICY_DOCUMENTS: PolicyDocument[] = [
  {
    id: "HR-100",
    code: "HR-100",
    title: "Harbor Renters Policy",
    subtitle: "Base Form — Coverage C, exclusions and conditions",
    formNumber: "HR-100-01 26",
    edition: "01 26",
    status: "base",
    sections: [
      {
        id: "HR-D-1",
        docId: "HR-100",
        ord: "Definitions",
        heading: "Definitions",
        kind: "definition",
        text: `"We", "us" and "our" mean Harbor Mutual Insurance Company. "You" and "your" mean the named insured shown on the Declarations and any resident relative. "Residence premises" means the one-family dwelling, condominium unit, or apartment where you reside and which is shown on the Declarations. "Business Property" means personal property used primarily for business, professional, or occupational purposes. "Scheduled Item" means an item listed on the Schedule in Endorsement E2. "Covered Cause of Loss" means a cause of loss listed in Section I.C.2.`,
        dispositionNote: "Defined terms are building blocks. Each term used by a rule is cited where it operates.",
      },
      {
        id: "HR-C-1",
        docId: "HR-100",
        ord: "I.C.1",
        heading: "Coverage C — Personal Property",
        kind: "operative",
        text: `We cover direct physical loss to personal property owned or used by you while at the residence premises or away from it, caused by a Covered Cause of Loss.`,
      },
      {
        id: "HR-C-2",
        docId: "HR-100",
        ord: "I.C.2",
        heading: "Covered Causes of Loss",
        kind: "operative",
        text: `Covered Causes of Loss are: fire; lightning; windstorm; hail; explosion; riot; vandalism; theft; and accidental discharge of water from plumbing, heating, or air-conditioning systems.`,
      },
      {
        id: "HR-C-3",
        docId: "HR-100",
        ord: "I.C.3",
        heading: "Special Limits of Liability",
        kind: "operative",
        text: `The following special limits apply to Coverage C: (a) $200 for money, bullion, and securities; (b) $1,500 for theft of jewelry, watches, and furs; and (c) $500 for Business Property.`,
      },
      {
        id: "HR-C-4",
        docId: "HR-100",
        ord: "I.C.4",
        heading: "Deductible",
        kind: "operative",
        text: `A deductible of $250 applies to each loss covered under Coverage C. The deductible applies before any payment is made under this policy.`,
      },
      {
        id: "HR-C-5",
        docId: "HR-100",
        ord: "I.D",
        heading: "Coverage D — Loss of Use",
        kind: "not_modeled",
        text: `We pay up to $3,000 for necessary increase in living expenses if a loss covered under Coverage C makes the residence premises unfit to live in.`,
        dispositionNote: "Indemnity for living expenses sits outside the v1 property coverage kernel (Coverage C).",
      },
      {
        id: "HR-C-6",
        docId: "HR-100",
        ord: "II.E",
        heading: "Coverage E — Personal Liability",
        kind: "not_modeled",
        text: `We pay up to $100,000 per occurrence for damages because of bodily injury or property damage caused by an occurrence covered by this policy.`,
        dispositionNote: "Liability coverage is not compiled in v1. No liability claim is evaluated by the kernel.",
      },
      {
        id: "HR-C-7",
        docId: "HR-100",
        ord: "II.F",
        heading: "Coverage F — Medical Payments to Others",
        kind: "not_modeled",
        text: `We pay up to $1,000 per person for reasonable medical expenses for bodily injury caused by an accident on the residence premises.`,
        dispositionNote: "Medical payments coverage is not compiled in v1.",
      },
      {
        id: "XR-1",
        docId: "HR-100",
        ord: "I.X.1",
        heading: "Exclusion X1 — Flood and Surface Water",
        kind: "operative",
        text: `We do not cover loss caused by flood, surface water, waves, tidal water, storm surge, or overflow of a body of water, whether or not driven by wind.`,
      },
      {
        id: "XR-2",
        docId: "HR-100",
        ord: "I.X.2",
        heading: "Exclusion X2 — Water Backup",
        kind: "operative",
        text: `We do not cover loss caused by water which backs up through sewers or drains, or water which overflows from a sump pump.`,
      },
      {
        id: "XR-3",
        docId: "HR-100",
        ord: "I.X.3",
        heading: "Exclusion X3 — Mysterious Disappearance",
        kind: "operative",
        text: `We do not cover mysterious disappearance of property, or property that is lost or misplaced unless the loss results from theft.`,
      },
      {
        id: "XR-4",
        docId: "HR-100",
        ord: "I.X.4",
        heading: "Exclusion X4 — Unattended Vehicle",
        kind: "operative",
        text: `We do not cover theft of property from an unattended vehicle.`,
      },
      {
        id: "XR-5",
        docId: "HR-100",
        ord: "I.X.5",
        heading: "Exclusion X5 — Intentional Loss",
        kind: "operative",
        text: `We do not cover loss caused intentionally by you or at your direction.`,
      },
      {
        id: "HR-CN-1",
        docId: "HR-100",
        ord: "I.Cond.1",
        heading: "Condition 1 — Duties After Loss",
        kind: "procedural",
        text: `After a loss, you must give us prompt notice, protect the property from further damage, and send us a signed proof of loss within 60 days after our request.`,
        dispositionNote: "Claims-handling workflow. Not part of coverage or payout arithmetic.",
      },
      {
        id: "HR-CN-2",
        docId: "HR-100",
        ord: "I.Cond.2",
        heading: "Condition 2 — Appraisal",
        kind: "procedural",
        text: `If we and you disagree on the amount of loss, either party may demand an appraisal. Each party pays its own appraiser.`,
        dispositionNote: "Dispute-resolution workflow. Not part of coverage or payout arithmetic.",
      },
      {
        id: "HR-CN-3",
        docId: "HR-100",
        ord: "I.Cond.3",
        heading: "Condition 3 — Subrogation",
        kind: "procedural",
        text: `We may pursue recovery from other parties after paying a loss. You must not waive any right of recovery without our written consent.`,
        dispositionNote: "Post-payment recovery workflow. Not part of coverage or payout arithmetic.",
      },
    ],
  },
  {
    id: "E1",
    code: "E1",
    title: "Home Business Endorsement",
    subtitle: "HO-70 01 26 — amends Coverage C for business property",
    formNumber: "HO-70 01 26",
    edition: "01 26",
    status: "endorsement",
    sections: [
      {
        id: "E1-I",
        docId: "E1",
        ord: "¶1",
        heading: "Business Property",
        kind: "operative",
        text: `We cover Business Property for direct physical loss caused by a Covered Cause of Loss. The most we will pay for Business Property under this endorsement is $2,500 per loss.`,
      },
      {
        id: "E1-II",
        docId: "E1",
        ord: "¶2",
        heading: "Business Liability",
        kind: "not_modeled",
        text: `We add Business Liability coverage with a limit of $25,000 per occurrence for bodily injury or property damage arising out of your business.`,
        dispositionNote: "Liability coverage is not compiled in v1. E1's property effect is modeled.",
      },
    ],
  },
  {
    id: "E2",
    code: "E2",
    title: "Scheduled Electronics Endorsement",
    subtitle: "HO-81 01 26 — scheduled items, worldwide theft and accidental damage",
    formNumber: "HO-81 01 26",
    edition: "01 26",
    status: "endorsement",
    sections: [
      {
        id: "E2-I",
        docId: "E2",
        ord: "¶1",
        heading: "Coverage for Scheduled Items",
        kind: "operative",
        text: `We cover Scheduled Items for direct physical loss, including theft and accidental damage, anywhere in the world. For a Scheduled Item, this coverage is provided in place of Coverage C.`,
      },
      {
        id: "E2-II",
        docId: "E2",
        ord: "Schedule",
        heading: "Schedule of Scheduled Items",
        kind: "operative",
        text: `The Scheduled Items and their agreed values are: Summit 14 laptop, $2,400; Aperture X2 camera kit, $3,200; Volta City e-bike, $1,600.`,
      },
      {
        id: "E2-III",
        docId: "E2",
        ord: "¶2",
        heading: "Limit",
        kind: "operative",
        text: `The most we will pay for any one Scheduled Item is the amount shown for that item in the Schedule.`,
      },
      {
        id: "E2-IV",
        docId: "E2",
        ord: "¶3",
        heading: "Deductible",
        kind: "operative",
        text: `A deductible of $100 applies to each Scheduled Item claimed under this endorsement, in place of the Coverage C deductible.`,
      },
      {
        id: "E2-V",
        docId: "E2",
        ord: "¶4",
        heading: "Exclusions",
        kind: "operative",
        text: `This endorsement is subject to the exclusions in the Base Form, except to the extent they are inconsistent with this endorsement.`,
      },
    ],
  },
  {
    id: "E3",
    code: "E3",
    title: "Water Backup and Sump Overflow Endorsement",
    subtitle: "HO-120 01 26 — adds limited water backup coverage",
    formNumber: "HO-120 01 26",
    edition: "01 26",
    status: "endorsement",
    sections: [
      {
        id: "E3-I",
        docId: "E3",
        ord: "¶1",
        heading: "Coverage",
        kind: "operative",
        text: `We cover direct physical loss to personal property caused by water which backs up through sewers or drains, or water which overflows from a sump pump. This coverage replaces Exclusion X2 of the Base Form.`,
      },
      {
        id: "E3-II",
        docId: "E3",
        ord: "¶2",
        heading: "Limit",
        kind: "operative",
        text: `The most we will pay under this endorsement is $5,000 per loss.`,
      },
      {
        id: "E3-III",
        docId: "E3",
        ord: "¶3",
        heading: "Deductible",
        kind: "operative",
        text: `A deductible of $500 applies to each loss covered under this endorsement, in place of the Coverage C deductible.`,
      },
      {
        id: "E3-IV",
        docId: "E3",
        ord: "¶4",
        heading: "Flood Exclusion",
        kind: "operative",
        text: `We do not cover loss caused by flood, surface water, or water entering from outside the building.`,
      },
    ],
  },
  {
    id: "CA-1",
    code: "CA-1",
    title: "California Amendatory Endorsement",
    subtitle: "CA-AM 01 26 — state-specific amendments to water backup coverage",
    formNumber: "CA-AM 01 26",
    edition: "01 26",
    status: "state_amendment",
    sections: [
      {
        id: "CA-1-I",
        docId: "CA-1",
        ord: "¶1",
        heading: "Applicability",
        kind: "definition",
        text: `This endorsement applies only to residence premises located in California.`,
        dispositionNote: "Applicability condition; cited by every CA-1 rule.",
      },
      {
        id: "CA-1-II",
        docId: "CA-1",
        ord: "¶2",
        heading: "Water Backup — Apartment Units",
        kind: "operative",
        text: `For policies in California, Endorsement E3 does not apply to an apartment unit located above the second story of a building.`,
      },
      {
        id: "CA-1-III",
        docId: "CA-1",
        ord: "¶3",
        heading: "Water Backup — Two-Story Buildings",
        kind: "operative",
        text: `For an apartment unit in a two-story building, the most we will pay under Endorsement E3 is $2,500 per loss.`,
      },
      {
        id: "CA-1-IV",
        docId: "CA-1",
        ord: "¶4",
        heading: "Notice of Cancellation",
        kind: "procedural",
        text: `We will give you at least 20 days' written notice before canceling this policy for any reason other than nonpayment of premium.`,
        dispositionNote: "Policy-administration notice. Not part of coverage or payout arithmetic.",
      },
    ],
  },
];

export const ALL_SECTIONS = POLICY_DOCUMENTS.flatMap((d) => d.sections);

export function getSection(docId: string, sectionId: string) {
  const doc = POLICY_DOCUMENTS.find((d) => d.id === docId);
  return doc?.sections.find((s) => s.id === sectionId);
}

export function getDoc(docId: string) {
  return POLICY_DOCUMENTS.find((d) => d.id === docId);
}
