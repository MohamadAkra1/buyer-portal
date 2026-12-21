/**
 * Снимает реальные скриншоты работающего приложения для docs/screenshots.
 *
 * Использование:
 *   BASE_URL=http://localhost:3100 node scripts/capture-screenshots.mjs
 *
 * По умолчанию BASE_URL — локальный static preview с base path /buyer-portal.
 */
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import path from "node:path";

const BASE_URL = process.env.BASE_URL ?? "http://127.0.0.1:4173/buyer-portal";
const OUT_DIR = path.resolve("docs/screenshots");
mkdirSync(OUT_DIR, { recursive: true });

const browser = await chromium.launch();

async function capture(
  name,
  { width, height, scenario = null, fullPage = true, selector = null, scrollTo = null },
) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
    locale: "ru-RU",
  });
  const page = await context.newPage();
  const url = scenario ? `${BASE_URL}/?scenario=${scenario}` : `${BASE_URL}/`;
  // "load" вместо "networkidle": HMR-сокет dev-сервера держит соединение открытым
  await page.goto(url, { waitUntil: "load" });
  if (scenario) {
    // Ждём применения сценария после гидрации/эффекта
    await page.waitForFunction(
      (id) => new URLSearchParams(window.location.search).get("scenario") === id,
      scenario,
    );
    await page.waitForTimeout(250);
  }
  if (scrollTo) {
    await page.locator(scrollTo).scrollIntoViewIfNeeded();
    await page.waitForTimeout(150);
  }
  const file = path.join(OUT_DIR, name);
  if (selector) {
    await page.locator(selector).first().screenshot({ path: file });
  } else {
    await page.screenshot({ path: file, fullPage });
  }
  console.log("saved", name, `${width}x${height}`);
  await context.close();
}

// Desktop — исходное состояние
await capture("desktop-1440-original.png", { width: 1440, height: 900 });
await capture("desktop-1920-original.png", { width: 1920, height: 1080 });

// Tablet / Mobile — исходное состояние
await capture("tablet-768-original.png", { width: 768, height: 1024 });
await capture("mobile-390-original.png", { width: 390, height: 844 });
await capture("mobile-320-original.png", { width: 320, height: 568 });

// Демо-состояния
await capture("desktop-1440-proposal-ready.png", {
  width: 1440,
  height: 900,
  scenario: "proposal-ready",
});
await capture("desktop-1440-paid-preparing.png", {
  width: 1440,
  height: 900,
  scenario: "preparing-shipment",
});
await capture("desktop-1440-shipped.png", {
  width: 1440,
  height: 900,
  scenario: "shipped",
});
await capture("desktop-1440-cancelled.png", {
  width: 1440,
  height: 900,
  scenario: "cancelled",
});

// Крупные планы: ожидающая позиция, счёт, переключатель
await capture("detail-pending-item.png", {
  width: 1440,
  height: 900,
  selector: "table",
  scrollTo: "table",
});
await capture("detail-totals.png", {
  width: 1440,
  height: 900,
  selector: 'section[aria-label="Стоимость"]',
  scrollTo: 'section[aria-label="Стоимость"]',
});
await capture("detail-invoice.png", {
  width: 1440,
  height: 900,
  selector: 'section[aria-label="Счёт"]',
  scrollTo: 'section[aria-label="Счёт"]',
});
await capture("detail-scenario-switcher.png", {
  width: 1440,
  height: 900,
  selector: ".border-dashed",
  scrollTo: ".border-dashed",
});
await capture("detail-requisites.png", {
  width: 1440,
  height: 900,
  selector: 'section[aria-label="Реквизиты покупателя"]',
  scrollTo: 'section[aria-label="Реквизиты покупателя"]',
});
await capture("mobile-390-proposal-ready.png", {
  width: 390,
  height: 844,
  scenario: "proposal-ready",
});

await browser.close();
console.log("done");
