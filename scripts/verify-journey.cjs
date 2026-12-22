const { chromium } = require(process.env.HP_PLAYWRIGHT || "playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const base = process.env.HP_URL || "http://127.0.0.1:3100";
const chromepath = process.env.HP_CHROME || "/usr/bin/google-chrome";
const positions = [0, 6, 12, 17, 22, 30, 38, 43, 48, 56, 64, 70, 78, 84, 92, 100];
const sizes = [
  [1440, 900],
  [390, 844],
  [360, 800],
  [768, 1024],
  [1920, 1080],
];
const matrix = process.env.HP_SKIP_MATRIX
  ? []
  : sizes.filter(([w]) => !process.env.HP_WIDTHS || process.env.HP_WIDTHS.split(",").includes(String(w)));
const results = { matrix: [], flows: [], errors: [] };
if (!["127.0.0.1", "localhost"].includes(new URL(base).hostname))
  throw new Error("Run the smoke test against local Next.js");
const output = process.env.HP_OUTPUT || "docs/qa/realtime";
fs.mkdirSync(output, { recursive: true });
const stage = (page) => page.locator(".gj-stage");
const chapter = (page, name) =>
  page.getByRole("navigation", { name: "Journey chapters" }).getByRole("button", { name, exact: true });
const dialog = (page) => page.getByRole("dialog");
async function scroll(page, p) {
  await page.evaluate(
    (p) =>
      window.scrollTo({
        top: p * (document.querySelector(".gj").offsetHeight - document.querySelector(".gj-stage").offsetHeight),
        behavior: "instant",
      }),
    p,
  );
}
async function ready(page) {
  page.on("console", (m) => {
    if (m.type() === "error" && m.text().includes("Shader Error")) results.errors.push(m.text().slice(-550));
  });
  await page.goto(base + "/", { waitUntil: "domcontentloaded", timeout: 90000 });
  await stage(page).waitFor();
  await page.waitForFunction(() => document.querySelector(".gj-stage").dataset.ready === "true");
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(
    () => ["webgl", "fallback"].includes(document.querySelector(".gj-stage").dataset.renderer),
    null,
    { timeout: 60000 },
  );
}
async function waitChapter(page, name) {
  await page.waitForFunction((name) => document.querySelector(".gj-stage").dataset.chapter === name, name);
}
async function clickChapter(page, label) {
  console.log("Navigate", label, await stage(page).getAttribute("data-chapter"));
  await chapter(page, label).click();
  await waitChapter(page, label.toLowerCase());
  // Slow WebGL frames can leave smooth scrolling in flight after the label changes.
  const stop = { Tours: .30, Vehicles: .56, Events: .78 }[label];
  await page.waitForFunction((target) => {
    const travel = document.querySelector(".gj").offsetHeight - document.querySelector(".gj-stage").offsetHeight;
    return Math.abs(scrollY - target * travel) < 1;
  }, stop);
}
async function shot(page, path) {
  await page.screenshot({ path, type: "jpeg", quality: 77, scale: "css" });
}
function seen(page) {
  return page.evaluate(() => {
    const s = document.querySelector(".gj-stage");
    const c = s.querySelector("canvas");
    if (s.dataset.renderer === "webgl" && c && c.width > 0 && getComputedStyle(c).visibility === "visible")
      return [s.dataset.chapter];
    return [s.querySelector(".gj-fallback img")?.currentSrc.split("/").pop() || ""];
  });
}
async function monitor(page) {
  return page.evaluate(async () => {
    const monitor = { lcp: null, cls: 0, longTasks: 0 };
    const lcp = new PerformanceObserver((list) => {
      const e = list.getEntries().at(-1);
      if (e) monitor.lcp = Math.round(e.startTime);
    });
    const cls = new PerformanceObserver((list) =>
      list.getEntries().forEach((e) => {
        if (!e.hadRecentInput) monitor.cls += e.value;
      }),
    );
    const tasks = new PerformanceObserver((list) => {
      monitor.longTasks += list.getEntries().length;
    });
    lcp.observe({ type: "largest-contentful-paint", buffered: true });
    cls.observe({ type: "layout-shift", buffered: true });
    tasks.observe({ type: "longtask", buffered: true });
    await new Promise((resolve) => setTimeout(resolve, 180));
    // Freeze the loading measurement before exercising the title changes.
    lcp.disconnect();
    const gl = document.querySelector(".gj-world canvas").getContext("webgl2");
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "unavailable";
    const samples = [];
    await new Promise((resolve) => {
      let first, previous;
      const animate = (time) => {
        first ??= time;
        if (previous) samples.push(time - previous);
        previous = time;
        const p = Math.min(1, (time - first) / 9500);
        const track = document.querySelector(".gj");
        const stage = document.querySelector(".gj-stage");
        scrollTo({ top: (track.offsetHeight - stage.offsetHeight) * p, behavior: "instant" });
        if (p < 1) requestAnimationFrame(animate);
        else resolve();
      };
      requestAnimationFrame(animate);
    });
    lcp.disconnect();
    cls.disconnect();
    tasks.disconnect();
    const data = performance.getEntriesByType("resource");
    const assets = data.filter((e) => new URL(e.name).pathname.startsWith("/journey/"));
    const sorted = [...samples].sort((a, b) => a - b);
    return {
      ...monitor,
      renderer,
      frameIntervals: samples.length,
      meanAnimationFps: Math.round((10000 * samples.length) / samples.reduce((a, b) => a + b, 0)) / 10,
      p95FrameMs: Math.round(sorted[Math.floor(sorted.length * 0.95)]),
      journeyBytes: assets.reduce((s, e) => s + e.encodedBodySize, 0),
      journeyRequests: assets.length,
      heapUsedBytes: performance.memory?.usedJSHeapSize || null,
      navigationResponseMs: Math.round(performance.getEntriesByType("navigation")[0].responseStart),
    };
  });
}
(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: chromepath,
    args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
  });
  for (const [width, height] of matrix) {
    const mobile = width < 500;
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: mobile,
      hasTouch: mobile,
      deviceScaleFactor: 1,
    });
    page.on("pageerror", (error) => results.errors.push({ width, issue: String(error) }));
    const path = output + "/" + width + "x" + height;
    fs.mkdirSync(path, { recursive: true });
    await ready(page);
    await page.waitForTimeout(850);
    assert.equal((await seen(page))[0], "opening");
    await page.evaluate(() => (window.initialCanvas = document.querySelector("canvas")));
    const shots = [];
    for (const pct of width === 768 ? [0, 17, 30, 43, 56, 70, 78, 84, 100] : positions) {
      await scroll(page, pct / 100);
      await page.waitForFunction(
        (t) => Math.abs(+document.querySelector(".gj-stage").style.getPropertyValue("--gj-progress") - t) < 0.002,
        pct === 100 ? 0 : pct / 100,
      );
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
      );
      assert(
        await page.evaluate(
          () => window.initialCanvas === document.querySelector("canvas") && !!window.initialCanvas,
        ),
      );
      await page.waitForTimeout(380);
      const visible = await seen(page);
      assert.ok(visible[0], `No visible scene at ${width}×${height}, ${pct}%`);
      shots.push([pct, visible[0]]);
      console.log(width, pct, visible[0]);
      await shot(page, path + "/" + String(pct).padStart(3, "0") + ".jpg");
    }
    for (const p of [0.56, 0.3, 0.78, 0.03, 1, 0.3]) {
      await scroll(page, p);
      await page.waitForTimeout(70);
    }
    await waitChapter(page, "tours");
    assert.match((await seen(page))[0], /^tours/);
    await page.waitForFunction(
      () => Math.abs(+document.querySelector(".gj-stage").style.getPropertyValue("--gj-progress") - 0.3) < 0.003,
    );
    const explore = page.getByRole("button", { name: "Explore Tours", exact: true });
    if (mobile) await explore.tap();
    else await explore.click();
    await dialog(page).waitFor();
    await dialog(page).getByLabel("Destination", { exact: true }).selectOption("munnar");
    assert.equal(await dialog(page).getByLabel("Destination", { exact: true }).inputValue(), "munnar");
    await page.waitForTimeout(400);
    await shot(page, path + "/tour-panel.jpg");
    await page.keyboard.press("Escape");
    await dialog(page).waitFor({ state: "hidden" });
    await page.waitForTimeout(90);
    if (!mobile) assert.equal(await explore.evaluate((el) => el === document.activeElement), true);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(overflow <= 0, `Horizontal overflow on ${width}: ${overflow}`);
    results.matrix.push({ width, height, shots, overflow });
    await page.close();
    console.log("Captured", width, height);
  }

  if (matrix.length)
    fs.writeFileSync(output + "/screens-" + matrix[0][0] + ".json", JSON.stringify(results, null, 2));
  assert.equal(results.errors.length, 0);
  if (process.env.HP_ONLY_MATRIX) {
    await browser.close();
    return;
  }
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on("pageerror", (error) => results.errors.push(String(error)));
  let posts = [];
  await page.route("**/api/enquiries", async (route) => {
    assert.equal(route.request().method(), "POST");
    posts.push(route.request().postDataJSON());
    await new Promise((resolve) => setTimeout(resolve, 550));
    if (posts.length === 1)
      return route.fulfill({
        status: 400,
        json: {
          ok: false,
          error: "Please check the highlighted details.",
          fields: { phone: "Test invalid mobile number" },
        },
      });
    return route.fulfill({ status: 201, json: { ok: true, ref: "HP-PLAYWRIGHT-TEST" } });
  });
  await ready(page);
  const state = [];
  for (const [label, action, kind] of [
    ["Tours", "Explore Tours", "TOUR"],
    ["Vehicles", "Find a Vehicle", "VEHICLE"],
    ["Events", "Plan an Event", "EVENT"],
  ]) {
    await clickChapter(page, label);
    const start = await page.evaluate(() => scrollY);
    const button = page.getByRole("button", { name: action, exact: true });
    await button.click();
    const panel = dialog(page);
    await panel.waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.style.overflow), "hidden");
    if (kind === "VEHICLE") {
      const category = panel.getByLabel("Vehicle category");
      await category.selectOption({ index: 1 });
      await panel.getByLabel("Vehicle preference").selectOption({ index: 1 });
      await panel.getByLabel("Pickup location").fill("Thrissur");
      await panel.getByLabel("Destination", { exact: true }).fill("Munnar");
      await panel.getByLabel("Travel date", { exact: true }).fill("2030-05-12");
      await panel.getByLabel("Return date (optional)").fill("2030-05-14");
      await panel.getByLabel("Passengers").fill("2");
    } else if (kind === "EVENT") {
      await panel.getByLabel("Occasion").selectOption({ index: 2 });
      await panel.getByLabel("Preferred event date").fill("2030-05-12");
      await panel.getByLabel("Event location").fill("Thrissur");
      await panel.getByLabel("Guest count").fill("14");
    } else {
      await panel.getByLabel("Preferred travel date").fill("2030-05-12");
      await panel.getByLabel("Travellers").fill("2");
    }
    await panel.getByLabel("Your name").fill("Local browser test");
    await panel.getByLabel("Mobile number").fill("9000000000");
    await panel.getByLabel("Email (optional)").fill("test@example.invalid");
    const submit = panel.getByRole("button", { name: "Send enquiry" });
    await submit.click();
    await panel.getByRole("button", { name: /Sending enquiry/ }).waitFor();
    if (kind === "TOUR") {
      await panel.getByRole("alert").waitFor();
      assert.equal(await panel.getByText("Test invalid mobile number").count(), 1);
      await submit.click();
    }
    await panel.getByRole("status").getByText("HP-PLAYWRIGHT-TEST", { exact: true }).waitFor();
    assert.equal(posts.at(-1).kind, kind);
    state.push(kind);
    await page.keyboard.press("Escape");
    await panel.waitFor({ state: "hidden" });
    await page.waitForTimeout(100);
    assert.ok(Math.abs((await page.evaluate(() => scrollY)) - start) < 2, "Dialog restored wrong scroll position");
    assert.equal(await button.evaluate((el) => el === document.activeElement), true);
  }
  assert.equal(posts[0].idempotencyKey, posts[1].idempotencyKey);
  assert.ok(posts[2].vehicleSlug && posts[2].pickup === "Thrissur" && posts[3].guests === 14);
  results.flows.push(
    ...state,
    "loading",
    "server validation error",
    "idempotent retry",
    "Escape focus and scroll restoration",
  );

  await clickChapter(page, "Vehicles");
  await page.evaluate(() => { location.hash = "estimator"; });
  await dialog(page).getByRole("heading", { name: "Estimate your fare" }).waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Play journey" }).click();
  await page.getByRole("button", { name: "Pause auto-scroll" }).click();
  assert.equal(await page.getByRole("button", { name: "Play journey" }).getAttribute("aria-pressed"), "false");
  await clickChapter(page, "Vehicles");
  await page.mouse.move(1200, 400);
  const orbit = page.locator(".gj-orbit");
  const slider = await orbit.boundingBox();
  await page.mouse.move(slider.x + 70, slider.y + 70);
  await page.mouse.down();
  await page.mouse.move(slider.x + 120, slider.y + 70, { steps: 4 });
  await page.mouse.up();
  assert(Number(await orbit.getAttribute("aria-valuenow")) > 0);
  results.flows.push("vehicle drag");
  await page.locator(".gj-orbit").focus();
  await page.keyboard.press("ArrowLeft");
  assert.notEqual(await page.locator(".gj-orbit").getAttribute("aria-valuenow"), "0");
  await page.setViewportSize({ width: 360, height: 800 });
  assert.ok(await stage(page).isVisible());
  results.flows.push("fare estimator", "motion toggle", "pointer parallax", "viewport resize");
  await page.close();

  const fallback = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  });
  await fallback.route("**/journey/kerala/ranges.webp", (route) => route.abort());
  await fallback.route("**/journey/tours-portrait.webp", (route) => route.abort());
  await ready(fallback);
  // In next dev the deliberately aborted asset can open the framework error
  // overlay. Check the real fallback first, then hide only the dev portal in this test.
  await fallback.locator('.gj-stage[data-renderer="fallback"]').waitFor();
  await fallback.addStyleTag({ content: "nextjs-portal { display: none !important }" });
  await clickChapter(fallback, "Tours");
  await fallback.waitForFunction(() =>
    [...document.querySelectorAll(".gj-fallback img")].some(
      (img) => img.currentSrc.includes("kerala-munnar.jpg") && img.naturalWidth,
    ),
  );
  assert.equal(await stage(fallback).getAttribute("data-paused"), "true");
  assert.match((await seen(fallback))[0], /kerala-munnar/);
  await shot(fallback, output + "/reduced-motion-fallback.jpg");
  results.flows.push("reduced motion", "failed portrait image uses catalogue fallback");
  await fallback.close();

  const noWebGL = await browser.newPage();
  await noWebGL.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...params) {
      return type.startsWith("webgl") ? null : get.call(this, type, ...params);
    };
  });
  await ready(noWebGL);
  await clickChapter(noWebGL, "Events");
  assert.match((await seen(noWebGL))[0], /^events/);
  results.flows.push("WebGL unavailable image fallback");
  await noWebGL.close();
  const performancePage = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await ready(performancePage);
  await performancePage.waitForTimeout(1800);
  results.performance = await monitor(performancePage);
  await performancePage.close();
  await browser.close();
  fs.writeFileSync(output + "/results.json", JSON.stringify(results, null, 2) + "\n");
  console.log(
    JSON.stringify({ flows: results.flows, performance: results.performance, errors: results.errors }, null, 2),
  );
  assert.equal(results.errors.length, 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
