import { chromium } from "playwright-core";
import fs from "node:fs";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const results = [];
let failed = 0;

function chromePath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const candidates = [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ];
  return candidates.find((p) => fs.existsSync(p)) || candidates[0];
}
const SHOTS = process.env.SHOTS_DIR || null;
const shot = async (page, name) => {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: false });
};

function assert(cond, label, extra = "") {
  if (cond) {
    results.push(`PASS ${label}`);
  } else {
    failed++;
    results.push(`FAIL ${label}${extra ? " :: " + extra : ""}`);
  }
}

const browser = await chromium.launch({ executablePath: chromePath(), headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push("PAGEERROR " + e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push("CONSOLE " + m.text());
});

try {
  // 1. Overview default
  await page.goto(BASE + "/workspace", { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Harbor Renters 2026" }).waitFor();
  let body = await page.locator("body").innerText();
  assert(body.includes("Verified compile · 6/6 gates"), "overview shows verified compile");
  assert(body.includes("35/35") && body.includes("27/27") && body.includes("21/21"), "overview stat cards show 35/35, 27/27, 21/21");
  assert(/open decisions/i.test(body) && /\$[\d,]+ of claimed losses held for review/.test(body), "overview open decisions and held amount");

  // 2. Decisions: record two readings
  await page.goto(BASE + "/workspace/decisions", { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "The questions Rider refuses to guess." }).waitFor();
  let card = page.locator("#amb-business-limit");
  await card.locator("button[aria-pressed]").filter({ hasText: "Replacement" }).click();
  let ta = card.locator("textarea");
  assert((await ta.inputValue()).includes("E1's $2,500 limit is specific"), "suggested rationale auto-fills for business replacement");
  await card.getByRole("button", { name: /Record decision & arm rules/ }).click();
  await card.getByText("Recorded decision").waitFor();
  assert((await card.innerText()).includes("Maya Okafor · Product Counsel"), "decision record stores reviewer");
  assert((await card.innerText()).includes("res_business_cap_2500"), "decision arms resolution rule");

  card = page.locator("#amb-vehicle-theft");
  await card.locator("button[aria-pressed]").filter({ hasText: "Exclusion controls" }).click();
  ta = card.locator("textarea");
  assert((await ta.inputValue()).includes("unattended-vehicle exclusion"), "suggested rationale auto-fills for vehicle exclusion");
  await card.getByRole("button", { name: /Record decision & arm rules/ }).click();
  await card.getByText("Recorded decision").waitFor();
  body = await page.locator("body").innerText();
  assert(body.includes("0 open · 2 recorded"), "decision state shows 0 open 2 recorded");
  assert(body.includes("d.business-limit.replace.d.vehicle-theft.exclusion_controls"), "composed version lists both decisions");
  await shot(page, "e2e-decisions-recorded");

  // 3. Simulator reflects decisions
  await page.goto(BASE + "/workspace/simulator?preset=vehicle-theft", { waitUntil: "networkidle" });
  await page.getByText("Kernel ruling").waitFor();
  body = await page.locator("body").innerText();
  assert(body.includes("Denied — Theft from an unattended vehicle (Exclusion X4)"), "vehicle theft denied after exclusion decision");
  assert(body.includes("Human decision: exclusion controls") || body.includes("decision_delta"), "legacy comparison explains decision delta for vehicle theft");
  assert(body.includes("res_vehicle_theft_exclusion"), "trace includes decision resolution rule");
  assert(!body.includes("Ambiguity gate fired"), "ambiguity gate no longer fires after decision");

  // CA two-story preset
  await page.locator("button[aria-pressed]").filter({ hasText: "Water backup in a CA two-story apartment" }).click();
  await page.getByText("Covered — $2,000 payable under Water Backup (E3)").waitFor();
  body = await page.locator("body").innerText();
  assert(body.includes("CA-1: E3 limit for a two-story apartment — $2,500"), "CA-1 cap appears in caps applied");
  assert(body.includes("CA-1 two-story cap missing"), "legacy defect explained for CA two-story");
  assert(body.includes("min($4,000, $2,500) − $500 = $2,000"), "payout arithmetic shown");
  await shot(page, "e2e-sim-ca");

  // Business fire after replacement decision
  await page.locator("button[aria-pressed]").filter({ hasText: "Home-office inventory destroyed by fire" }).click();
  await page.getByText("Covered — $2,250 payable under Coverage C — Personal Property").waitFor();
  body = await page.locator("body").innerText();
  assert(body.includes("res_business_cap_2500"), "business fire trace uses replacement cap rule");
  assert(body.includes("Business Property — $2,500 (E1 replaces base limit)"), "replacement cap label in trace");

  // 4. Impact studio
  await page.goto(BASE + "/workspace/impact", { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Move a lever. Re-price the whole book." }).waitFor();
  body = await page.locator("body").innerText();
  assert(body.includes("Nothing moves yet."), "impact studio empty state before levers");
  await page.getByRole("button", { name: "Coverage C → $40,000" }).click();
  await page.waitForFunction(() => !document.body.innerText.includes("Nothing moves yet."));
  body = await page.locator("body").innerText();
  assert(body.includes("Coverage C limit") && body.includes("$40,000") && body.includes("modified"), "lever modified indicator and value");
  assert(body.includes("1 / 8") || body.includes("1 / 8".replace(/ /g, "")), "active levers count 1/8");
  const movers = await page.locator("section").filter({ hasText: "Largest claim movers" }).innerText();
  assert(/CLM-\d{4}/.test(movers), "top movers list populated after lever move");
  await shot(page, "e2e-impact-lever");

  // Simulator picks up levers + reset
  await page.goto(BASE + "/workspace/simulator?preset=laptop-fire", { waitUntil: "networkidle" });
  await page.getByText("Impact Studio levers are active.").waitFor();
  assert(true, "simulator shows sandbox lever banner");
  await page.getByRole("button", { name: "Reset levers" }).click();
  await page.getByText("Impact Studio levers are active.").waitFor({ state: "detached" });
  assert(true, "simulator lever reset clears banner");

  // 5. Certificate before changing a reading
  await page.goto(BASE + "/workspace/certificate", { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Harbor Renters 2026" }).waitFor();
  body = await page.locator("body").innerText();
  assert(body.includes("All decisions are recorded."), "certificate shows all decisions recorded");
  assert(body.includes("Recorded reading") && body.includes("Exclusion controls") && body.includes("Replacement"), "certificate lists recorded decisions");
  assert(!body.includes("Open decision"), "certificate lists no open decisions");
  const digest1 = (body.match(/[0-9a-f]{64}/) || [""])[0];
  assert(digest1.length === 64, "certificate shows sha256 digest");
  await shot(page, "e2e-certificate-recorded");

  // Download JSON
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /Download JSON/ }).click()]);
  const dlPath = await download.path();
  const certJson = JSON.parse(fs.readFileSync(dlPath, "utf8"));
  assert(certJson.digest === digest1, "downloaded certificate digest matches page");
  assert(certJson.decisions.length === 2 && certJson.openAmbiguities.length === 0, "downloaded certificate contains 2 decisions, 0 open");
  assert(certJson.rules.length === 16, "downloaded certificate contains 16 composed rules (14 base + 2 resolution)");
  assert(certJson.allGatesPassed === true && certJson.status === "certified", "downloaded certificate is certified and gates pass");

  // 6. Change business reading -> digest changes
  await page.goto(BASE + "/workspace/decisions?focus=amb-business-limit", { waitUntil: "networkidle" });
  card = page.locator("#amb-business-limit");
  await card.getByRole("button", { name: /Change reading/ }).click();
  await card.locator("button[aria-pressed]").filter({ hasText: "Stacked" }).click();
  assert((await card.locator("textarea").inputValue()).includes("$3,000"), "stacked rationale fills on change");
  await card.getByRole("button", { name: /Update decision/ }).click();
  await card.getByText("Recorded decision").waitFor();
  await page.goto(BASE + "/workspace/certificate", { waitUntil: "networkidle" });
  body = await page.locator("body").innerText();
  const digest2 = (body.match(/[0-9a-f]{64}/) || [""])[0];
  assert(digest2.length === 64 && digest2 !== digest1, "digest changes when a decision changes");
  body = await page.locator("body").innerText();
  const [download2] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /Download JSON/ }).click()]);
  const certJson2 = JSON.parse(fs.readFileSync(await download2.path(), "utf8"));
  assert(certJson2.version.includes("d.business-limit.stack") && certJson2.status === "certified", "downloaded certificate version reflects stacked reading");

  // 7. Persistence after reload
  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Harbor Renters 2026" }).waitFor();
  body = await page.locator("body").innerText();
  const digest3 = (body.match(/[0-9a-f]{64}/) || [""])[0];
  assert(digest3 === digest2, "certificate digest persists across reload");
  // sidebar chip truncated version + decision count
  assert(body.includes("v1.4.0 + 2 decisions"), "sidebar shows composed decision count after reload");

  // 8. Compile page replay
  await page.goto(BASE + "/workspace/compile", { waitUntil: "networkidle" });
  await page.getByText("Recorded reference run", { exact: true }).first().waitFor();
  body = await page.locator("body").innerText();
  assert(body.includes("6/6 gates · certified") && body.includes("27/27") && body.includes("34 verbatim quotes"), "compile reference run shows gates and metrics");
  await page.getByRole("button", { name: /Replay recorded/ }).click();
  await page.waitForFunction(() => {
    const t = document.body.innerText;
    return t.includes("6/6 gates · certified") && !t.includes("Pipeline running");
  }, null, { timeout: 20000 });
  await page.waitForFunction(async () => {
    const r = await fetch("/api/runs");
    const j = await r.json();
    return j.runs && j.runs.length >= 1;
  }, null, { timeout: 10000 });
  await page.waitForTimeout(600);
  body = await page.locator("body").innerText();
  assert(body.includes("Recorded replay"), "recent runs lists replay run");
  assert(errors.filter((e) => !e.includes("favicon")).length === 0, "no browser console/page errors", errors.join(" | "));
  await shot(page, "e2e-compile-replay");
} catch (err) {
  failed++;
  results.push("EXCEPTION " + (err && err.stack ? err.stack : String(err)));
  await shot(page, "e2e-failure");
} finally {
  console.log(results.join("\n"));
  console.log(`\n${results.filter((r) => r.startsWith("PASS")).length} passed, ${failed} failed`);
  if (errors.length) console.log("BROWSER ERRORS:\n" + [...new Set(errors)].join("\n"));
  await browser.close();
  process.exit(failed ? 1 : 0);
}
