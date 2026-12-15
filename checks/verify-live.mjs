import { chromium, webkit } from "playwright";
import fs from "node:fs/promises";
import path from "node:path";

const base = process.env.SHIPSITE_URL || "http://localhost:4173";
const browserName = process.env.SHIPSITE_BROWSER || "chromium";
const browser = await (browserName === "webkit" ? webkit : chromium).launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const page = await context.newPage();
const controls = [];
const downloads = [];
const realInput = [];
const overflow = [];
const consoleErrors = [];
const failedRequests = [];
page.on("console", (message) => {
  const text = message.text();
  if (message.type() === "error" && !text.includes("[Report Only]") && !text.includes("report-only mode")) consoleErrors.push(text);
});
page.on("requestfailed", (request) => { if (request.url().startsWith(base)) failedRequests.push(`${request.method()} ${request.url()} ${request.failure()?.errorText || "failed"}`); });
page.on("response", (response) => { if (response.url().startsWith(base) && response.status() >= 400) failedRequests.push(`${response.status()} ${response.url()}`); });
function record(name, ok, detail = "") { controls.push({ name, ok, detail }); if (!ok) throw new Error(`${name}: ${detail}`); }
async function measureOverflow(target, name) { const value = await target.evaluate(() => ({ width: document.documentElement.scrollWidth, viewport: window.innerWidth })); if (value.width > value.viewport + 1) overflow.push({ name, ...value }); }
async function open(route) { await page.goto(new URL(route, base).href, { waitUntil: "networkidle" }); await measureOverflow(page, route); }
const editor = () => page.locator('textarea[name="draft"]');
const root = () => page.locator('[data-capability="local-draft-precheck"]');
const primary = () => page.locator("[data-tool-primary]");
async function run(text) { await editor().fill(text); await primary().click({ force: true }); await page.waitForFunction(() => ["success", "error"].includes(document.querySelector('[data-capability="local-draft-precheck"]')?.getAttribute("data-state") || "")); }
async function success(text) { await run(text); if (await root().getAttribute("data-state") !== "success") throw new Error(await root().locator("[data-tool-error]").textContent()); await page.locator("[data-tool-output]").waitFor(); }
const formulaic = "In conclusion, technology plays an important role in modern society. Firstly, this essay will discuss the main points. Moreover, it is important to note that many factors matter. In summary, these issues require further research.";

try {
  await open("/");
  if (browserName === "chromium" && process.env.SHIPSITE_FIXTURES) {
    const manifest = JSON.parse(await fs.readFile(process.env.SHIPSITE_FIXTURES, "utf8"));
    const file = manifest.fixtures["text-gift-of-the-magi"]?.file || "gift-of-the-magi.txt";
    const text = await fs.readFile(path.join(process.cwd(), manifest.dir, file), "utf8");
    const expectedWords = manifest.fixtures["text-gift-of-the-magi"]?.truth?.words;
    const started = Date.now();
    let finished = true;
    try { await success(text); } catch (error) { finished = false; realInput.push({ tool: "local-draft-precheck", fixtures: ["text-gift-of-the-magi"], ok: false, finished, seconds: Math.round((Date.now() - started) / 1000), detail: String(error).slice(0, 180) }); throw error; }
    const shownWords = Number(await page.locator("[data-tool-output]").getAttribute("data-words"));
    const ok = !expectedWords || shownWords === expectedWords;
    realInput.push({ tool: "local-draft-precheck", fixtures: ["text-gift-of-the-magi"], ok, finished, seconds: Math.round((Date.now() - started) / 1000), detail: `${shownWords} words; score ${await page.locator("[data-tool-output]").getAttribute("data-score")}/100` });
    if (!ok) throw new Error(`Real fixture word count ${shownWords}, expected ${expectedWords}`);
  }

  await page.getByRole("button", { name: "Clear draft", exact: true }).click();
  await primary().click({ force: true });
  await page.waitForFunction(() => document.querySelector('[data-capability="local-draft-precheck"]')?.getAttribute("data-state") === "error");
  record("empty validation", (await page.locator("[data-tool-error]").textContent()).includes("Paste an English draft"));
  await run("Only three words.");
  record("short validation", (await page.locator("[data-tool-error]").textContent()).includes("at least 20"));
  await run(Array.from({ length: 2501 }, (_, index) => `word${index}`).join(" "));
  record("over-limit validation", (await page.locator("[data-tool-error]").textContent()).includes("2,500"));
  await success(formulaic);
  const output = page.locator("[data-tool-output]");
  record("sentence reasons", await output.locator(".sentence-review > ol > li").count() === 4 && (await output.textContent()).includes("Formulaic transitions"), `${await output.getAttribute("data-flag-count")} highlighted sentences`);
  const desktopBounds = await page.evaluate(() => {
    const selectors = ['textarea[name="draft"]', "[data-tool-primary]", "[data-tool-output]", '[data-tool-output] [data-shipsite-export="txt"]'];
    return selectors.map((selector) => { const rect = document.querySelector(selector)?.getBoundingClientRect(); return { selector, bottom: rect?.bottom || 0 }; });
  });
  record("desktop loop on first screen", desktopBounds.every((item) => item.bottom > 0 && item.bottom <= 900), JSON.stringify(desktopBounds));
  const filterGroup = output.getByRole("group", { name: "Sentence highlights" });
  await filterGroup.getByRole("button", { name: /Formulaic transitions/ }).click();
  record("transition filter", await output.locator(".sentence-review > ol > li").count() === 4);
  await filterGroup.getByRole("button", { name: /Repeated sentence opening/ }).click();
  record("empty filter state", await output.locator(".sentence-review > ol > li").count() === 0 && (await output.textContent()).includes("No sentences match this filter"));
  await filterGroup.getByRole("button", { name: /All findings/ }).click();
  record("all findings filter", await output.locator(".sentence-review > ol > li").count() === 4);
  const downloadEvent = page.waitForEvent("download");
  await output.getByRole("button", { name: "Download report (.txt)", exact: true }).click();
  const download = await downloadEvent;
  const buffer = await fs.readFile(await download.path());
  const report = buffer.toString("utf8");
  const downloadOk = buffer.length > 400 && report.includes("AI-writing likelihood") && report.includes("Formulaic transitions") && !report.includes("undefined") && !report.includes("NaN");
  downloads.push({ name: "txt", ok: downloadOk, type: "text/plain", bytes: buffer.length });
  if (!downloadOk) throw new Error("TXT report content is incomplete");
  await page.getByRole("button", { name: "Start again", exact: true }).click();
  record("start again", await editor().inputValue() === "" && await output.count() === 0);
  await page.locator("[data-shipsite-example]").click();
  record("real public-domain sample", (await editor().inputValue()).includes("One dollar and eighty-seven cents"));
  await primary().click();
  await page.waitForFunction(() => document.querySelector('[data-capability="local-draft-precheck"]')?.getAttribute("data-state") === "success");
  await page.getByRole("button", { name: "Clear draft", exact: true }).click();
  record("clear", await editor().inputValue() === "" && await output.count() === 0);
  await measureOverflow(page, "home after all tool states");

  await open("/pricing/");
  await page.locator('label:has(input[name="ss-billing"][value="year"])').click();
  const yearlyTerms = await page.locator(".ss-plan[data-billing='year']:not([hidden]) .ss-plan-terms").allTextContents();
  const yearlyAmounts = await page.locator(".ss-plan[data-billing='year']:not([hidden]) .ss-plan-amount").allTextContents();
  record("annual pricing", yearlyAmounts.includes("$7.50") && yearlyAmounts.includes("$15.83"), [...yearlyAmounts, ...yearlyTerms].join(" | "));
  await page.locator('label:has(input[name="ss-billing"][value="month"])').click();
  const monthlyAmounts = await page.locator(".ss-plan[data-billing='month']:not([hidden]) .ss-plan-amount").allTextContents();
  record("monthly pricing", monthlyAmounts.includes("$4.50") && monthlyAmounts.includes("$19"), monthlyAmounts.join(" | "));
  const faqItems = page.locator(".ss-faq details");
  const faqCount = await faqItems.count();
  for (let index = 0; index < faqCount; index += 1) {
    const item = faqItems.nth(index);
    await item.locator("summary").click();
    if (!await item.evaluate((node) => node.open)) throw new Error(`FAQ ${index + 1} did not expand`);
    await item.locator("summary").click();
    if (await item.evaluate((node) => node.open)) throw new Error(`FAQ ${index + 1} did not collapse`);
  }
  record("pricing FAQ controls", faqCount > 0, `${faqCount} questions expanded and collapsed`);

  await open("/contact/");
  await page.locator("#contact-email").fill("reader@example.com");
  await page.locator("#contact-message").fill(`Please confirm that pasted draft text is not uploaded. Verification message ${Date.now()}.`);
  await page.getByRole("button", { name: "Send message", exact: true }).click();
  await page.waitForFunction(() => document.querySelector("[data-shipsite-status]")?.getAttribute("data-state") === "success", null, { timeout: 15000 });
  const contactStatus = await page.locator("[data-shipsite-status]").textContent();
  record("contact storage", contactStatus.includes("stored"), contactStatus);

  if (browserName === "chromium") {
    const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await phone.addInitScript(() => { delete Navigator.prototype.gpu; });
    const mobile = await phone.newPage();
    mobile.on("console", (message) => { const text = message.text(); if (message.type() === "error" && !text.includes("[Report Only]") && !text.includes("report-only mode")) consoleErrors.push(`phone: ${text}`); });
    mobile.on("requestfailed", (request) => { if (request.url().startsWith(base)) failedRequests.push(`phone: ${request.method()} ${request.url()} ${request.failure()?.errorText || "failed"}`); });
    mobile.on("response", (response) => { if (response.url().startsWith(base) && response.status() >= 400) failedRequests.push(`phone: ${response.status()} ${response.url()}`); });
    await mobile.goto(new URL("/", base).href, { waitUntil: "networkidle" });
    await mobile.locator('textarea[name="draft"]').fill(formulaic);
    await mobile.locator("[data-tool-primary]").click();
    await mobile.locator("[data-tool-output]").waitFor();
    record("phone core flow", await mobile.locator("[data-tool-output] .sentence-review > ol > li").count() === 4);
    const mobileLoop = await mobile.evaluate(() => {
      const output = document.querySelector("[data-tool-output]")?.getBoundingClientRect();
      const primary = document.querySelector("[data-tool-primary]")?.getBoundingClientRect();
      return { resultTop: output?.top || 0, primaryBottom: primary?.bottom || 0, viewport: innerHeight };
    });
    record("phone result in view", mobileLoop.resultTop > 0 && mobileLoop.resultTop <= mobileLoop.viewport && mobileLoop.primaryBottom <= mobileLoop.viewport, JSON.stringify(mobileLoop));
    const dimensions = await mobile.evaluate(() => ({ width: document.documentElement.scrollWidth, viewport: innerWidth }));
    if (dimensions.width > dimensions.viewport + 1) overflow.push({ name: "phone home", ...dimensions });
    await phone.close();
  }
  if (overflow.length) throw new Error(`Horizontal overflow: ${JSON.stringify(overflow)}`);
  if (consoleErrors.length) throw new Error(`Console errors: ${consoleErrors.join(" | ")}`);
  if (failedRequests.length) throw new Error(`Failed requests: ${failedRequests.join(" | ")}`);
  console.log(`VERIFY_LIVE ${JSON.stringify({ controls, downloads, realInput, overflow, consoleErrors, failedRequests })}`);
  await browser.close();
  process.exit(0);
} catch (error) {
  console.error(error);
  console.log(`VERIFY_LIVE ${JSON.stringify({ controls, downloads, realInput, overflow, consoleErrors, failedRequests, failure: String(error) })}`);
  await browser.close();
  process.exit(1);
}
