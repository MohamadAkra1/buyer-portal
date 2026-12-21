/**
 * Production smoke-тест опубликованного приложения.
 *
 * Использование:
 *   BASE_URL=https://mohamadakra1.github.io/buyer-portal node scripts/smoke-public.mjs
 *
 * Проверяет HTTPS-доступ, ключевые данные, скачивание PDF (SHA-256),
 * сценарии, мобильные viewport и 404.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const BASE_URL = process.env.BASE_URL ?? "https://mohamadakra1.github.io/buyer-portal";
const ORIGINAL_SHA = "2ef1a0789df8505bd1e3615409a79b0af3f1978f07ba7931021730a383d8c7fd";

const results = [];
function check(name, ok, detail = "") {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
}

const browser = await chromium.launch();

// 1. HTTP/HTTPS и заголовки
{
  const response = await fetch(`${BASE_URL}/`);
  check("Главная страница: HTTP 200", response.status === 200, `status=${response.status}`);
  check("HTTPS", BASE_URL.startsWith("https://"));
  const html = await response.text();
  check("HTML содержит заголовок заявки", html.includes("853933"));
}

// 2. Основной сценарий в чистом контексте (без авторизации)
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const consoleErrors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => consoleErrors.push(String(err)));

  await page.goto(`${BASE_URL}/`, { waitUntil: "load" });
  await page.waitForSelector("h1");

  const text = async (sel) => (await page.locator(sel).first().textContent())?.trim() ?? "";
  check("Заявка №853933", (await text("h1")).includes("Заявка №853933"));
  check("Покупатель", (await page.content()).includes("ООО Учебный покупатель"));
  check("Статус «Подбираем товары»", (await page.content()).includes("Подбираем товары"));
  check("Оплата «Не оплачено»", (await page.content()).includes("Не оплачено"));
  check("9 из 10", (await page.content()).includes("9 из 10"));
  check(
    "Предварительная стоимость 131 786 ₽",
    (await page.content()).includes("131 786 ₽"),
  );
  check("10 строк таблицы", (await page.locator("tbody tr").count()) === 10);
  check(
    "Позиция №10 ожидает подбора",
    (await page.locator("tbody tr").nth(9).textContent()).includes("Ожидает подбора"),
  );
  check(
    "Позиция №10 без 0 ₽",
    !(await page.locator("tbody tr").nth(9).textContent()).includes("0 ₽"),
  );
  check("Маркировка учебных данных", (await page.content()).includes("Учебные данные"));

  // 3. Скачивание PDF через кнопку
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: /Скачать счёт PDF/ }).click();
  const download = await downloadPromise;
  const savedPath = `/tmp/opencode/smoke-${Date.now()}.pdf`;
  await download.saveAs(savedPath);
  const buf = readFileSync(savedPath);
  const sha = createHash("sha256").update(buf).digest("hex");
  check("Скачанный PDF: сигнатура %PDF-", buf.subarray(0, 5).toString() === "%PDF-");
  check("Скачанный PDF: SHA-256 = оригинал", sha === ORIGINAL_SHA, sha.slice(0, 16) + "…");
  check("Имя файла invoice-demo.pdf", download.suggestedFilename() === "invoice-demo.pdf");

  // 4. Прямая ссылка на PDF
  const pdfResponse = await fetch(`${BASE_URL}/materials/invoice-demo.pdf`);
  const pdfBuf = Buffer.from(await pdfResponse.arrayBuffer());
  const pdfSha = createHash("sha256").update(pdfBuf).digest("hex");
  check(
    "PDF по прямой ссылке: 200 + application/pdf",
    pdfResponse.status === 200 &&
      (pdfResponse.headers.get("content-type") ?? "").includes("application/pdf"),
    `status=${pdfResponse.status}, type=${pdfResponse.headers.get("content-type")}`,
  );
  check("PDF по прямой ссылке: SHA-256 = оригинал", pdfSha === ORIGINAL_SHA);

  // 5. Сценарии и возврат к исходным данным
  await page
    .getByRole("group", { name: "Демо-сценарии" })
    .getByRole("button", { name: /Оплачено, готовим к отгрузке/ })
    .click();
  await page.waitForFunction(() => document.body.textContent.includes("136 786 ₽"));
  check("Сценарий preparing-shipment: 136 786 ₽", true);
  check(
    "Сценарий preparing-shipment: Оплачено",
    (await page.content()).includes("Оплачено"),
  );
  check(
    "URL содержит scenario=preparing-shipment",
    page.url().includes("scenario=preparing-shipment"),
  );

  await page.getByRole("button", { name: /Вернуться к исходным данным/ }).click();
  await page.waitForFunction(() => !window.location.search.includes("scenario"));
  check(
    "Возврат к исходным данным: 131 786 ₽",
    (await page.content()).includes("131 786 ₽"),
  );

  // 6. Неизвестный сценарий
  await page.goto(`${BASE_URL}/?scenario=unknown-xyz`, { waitUntil: "load" });
  await page.waitForSelector("h1");
  check(
    "Неизвестный сценарий не ломает страницу",
    (await page.content()).includes("131 786 ₽"),
  );

  check(
    "Нет ошибок в консоли браузера",
    consoleErrors.length === 0,
    consoleErrors.slice(0, 2).join(" | "),
  );
  await context.close();
}

// 7. Мобильные viewport
for (const vp of [
  { width: 320, height: 568, name: "320×568" },
  { width: 390, height: 844, name: "390×844" },
  { width: 768, height: 1024, name: "768×1024" },
]) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
  });
  const page = await context.newPage();
  await page.goto(`${BASE_URL}/`, { waitUntil: "load" });
  await page.waitForSelector("h1");
  const overflow = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    cw: document.documentElement.clientWidth,
  }));
  check(
    `Mobile ${vp.name}: нет горизонтального скролла`,
    overflow.sw <= overflow.cw,
    `scrollWidth=${overflow.sw}, clientWidth=${overflow.cw}`,
  );
  const downloadVisible = await page
    .getByRole("link", { name: /Скачать счёт PDF/ })
    .isVisible();
  check(`Mobile ${vp.name}: кнопка скачивания видна`, downloadVisible);
  await context.close();
}

// 8. 404
{
  const response = await fetch(`${BASE_URL}/no-such-page/`);
  check(
    "Несуществующий путь: HTTP 404",
    response.status === 404,
    `status=${response.status}`,
  );
}

await browser.close();

const failed = results.filter((r) => !r.ok);
console.log(
  `\nИтого: ${results.length - failed.length}/${results.length} проверок пройдено`,
);
if (failed.length > 0) {
  console.error("Провалены:", failed.map((f) => f.name).join("; "));
  process.exit(1);
}
