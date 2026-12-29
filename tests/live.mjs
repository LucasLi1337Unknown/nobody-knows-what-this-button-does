import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  proxy: process.env.HTTPS_PROXY && process.env.CHROME
    ? { server: process.env.HTTPS_PROXY, bypass: "127.0.0.1" }
    : undefined,
  executablePath: process.env.CHROME,
});
try {
  async function join() {
    const p = await browser.newPage({
      viewport: { width: 1440, height: 900 },
    });
    p.on("pageerror", (e) => console.log(e.message.slice(0, 100)));
    p.on("requestfailed", (r) => console.log(r.failure().errorText));
    p.on("websocket", (w) =>
      w.on("framereceived", (f) => {
        if (String(f.payload).includes("postgres_changes"))
          console.log("realtime");
      }),
    );
    await p.goto(process.env.URL || "http://127.0.0.1:5173");
    await p.waitForSelector(".switch:enabled", { timeout: 45000 });
    console.log((await p.locator("body").innerText()).slice(0, 430));
    return p;
  }
  const [a, b] = await Promise.all([join(), join()]);
  const shot = async (p, name) =>
    p.screenshot({ path: "docs/" + name + ".jpg", quality: 87 });
  await shot(a, "arrival");
  const press = async (p, n) => {
    await p.getByLabel("Switch " + n).click({ timeout: 5000 });
    await p.waitForTimeout(1000);
  };
  await press(a, "010");
  await press(b, "010");
  await a.waitForTimeout(3500);
  console.log((await a.locator("body").innerText()).slice(0, 470));
  await a.waitForSelector(".switch.done", { timeout: 20000 });
  await press(a, "002");
  await b.waitForSelector('.switch.on[aria-label="Switch 002"]', {
    timeout: 25000,
  });
  await shot(a, "night");
  await b.setViewportSize({ width: 390, height: 844 });
  await shot(b, "mobile");
  await a.reload();
  await a.waitForSelector(".switch.done", { timeout: 35000 });
  assert.equal(await a.locator(".switch.done").count(), 2);
  console.log((await a.locator("body").innerText()).slice(0, 420));
} finally {
  await browser.close();
}
