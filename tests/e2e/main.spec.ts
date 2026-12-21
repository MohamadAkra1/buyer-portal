import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

const ORIGINAL_PDF_SHA256 =
  "2ef1a0789df8505bd1e3615409a79b0af3f1978f07ba7931021730a383d8c7fd";

test.describe("Основной сценарий покупателя", () => {
  test("заявка открывается без авторизации и показывает исходные данные", async ({
    page,
  }) => {
    await page.goto("/");

    // Авторизации нет — сразу заявка
    await expect(
      page.getByRole("heading", { level: 1, name: /Заявка №853933/ }),
    ).toBeVisible();
    await expect(page.getByText("ООО Учебный покупатель").first()).toBeVisible();

    // Статус обработки и оплаты — независимые
    await expect(page.getByText("Подбираем товары").first()).toBeVisible();
    await expect(page.getByText("Не оплачено").first()).toBeVisible();

    // 9 из 10 и предварительная стоимость
    await expect(page.getByText("9 из 10").first()).toBeVisible();
    await expect(page.getByText("131 786 ₽").first()).toBeVisible();
    await expect(page.getByText("Предварительная стоимость").first()).toBeVisible();

    // Все 10 строк таблицы (desktop)
    await expect(page.locator("tbody tr")).toHaveCount(10);

    // Исходные и предложенные названия
    await expect(
      page.getByRole("cell", {
        name: /Труба НПВХ для наружной канализации SN4 Ду110, 3 м/,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("table").getByText("Труба ПВХ Sinikon DN110×3,2 SN4, 3000 мм"),
    ).toBeVisible();

    // Позиция №10
    const pendingRow = page.locator("tbody tr").nth(9);
    await expect(pendingRow).toContainText("Тройник DN160/110 45°");
    await expect(pendingRow).toContainText("Подбираем подходящий товар");
    await expect(pendingRow).toContainText("Уточняется");
    await expect(pendingRow).toContainText("Не рассчитана");
    await expect(pendingRow).toContainText("Ожидает подбора");
    await expect(pendingRow).not.toContainText("0 ₽");

    // Предупреждение о предварительном итоге
    await expect(
      page.getByText(/итоговая стоимость может измениться/i).first(),
    ).toBeVisible();

    // Учебные данные обозначены
    await expect(page.getByText("Демонстрационный режим. Учебные данные")).toBeVisible();
  });

  test("PDF-счёт скачивается и совпадает с оригиналом по SHA-256", async ({
    page,
  }, testInfo) => {
    await page.goto("/");

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("link", { name: /Скачать счёт PDF/ }).click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toBe("invoice-demo.pdf");
    const target = testInfo.outputPath("invoice-demo.pdf");
    await download.saveAs(target);

    const buffer = readFileSync(target);
    expect(buffer.subarray(0, 5).toString()).toBe("%PDF-");
    const hash = createHash("sha256").update(buffer).digest("hex");
    expect(hash).toBe(ORIGINAL_PDF_SHA256);
  });

  test("оригинальный PDF доступен по прямой ссылке (HTTP 200, application/pdf)", async ({
    page,
    request,
  }) => {
    await page.goto("/");
    const href = await page.getByRole("link", { name: /Открыть PDF/ }).getAttribute("href");
    expect(href).toBe("/buyer-portal/materials/invoice-demo.pdf");

    const response = await request.get(href!);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("application/pdf");
    const body = await response.body();
    expect(body.subarray(0, 5).toString()).toBe("%PDF-");
  });

  test("демо-переключатель отделён и содержит все сценарии", async ({ page }) => {
    await page.goto("/");
    const switcher = page.getByRole("group", { name: "Демо-сценарии" });
    await expect(switcher).toBeVisible();
    for (const label of [
      /Подбор товаров \(исходные данные\)/,
      /Заявка получена/,
      /Предложение готово/,
      /Заказ подтверждён, ожидается оплата/,
      /Частичная оплата/,
      /Оплачено, готовим к отгрузке/,
      /Заказ отгружен/,
      /Заявка отменена/,
    ]) {
      await expect(switcher.getByRole("button", { name: label })).toBeVisible();
    }
  });

  test("копирование реквизитов реально пишет в буфер обмена", async ({
    page,
    context,
    browserName,
  }) => {
    // Firefox не поддерживает permission clipboard-read в Playwright
    if (browserName === "chromium") {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    }
    await page.goto("/");

    await page.getByRole("button", { name: "Показать все реквизиты" }).click();
    await expect(page.getByText("0000000000")).toBeVisible();

    await page.getByRole("button", { name: "Копировать реквизиты" }).click();

    // Визуальное подтверждение операции
    await expect(page.getByRole("button", { name: "Скопировано" })).toBeVisible();

    if (browserName === "chromium") {
      const clipboard = await page.evaluate(() => navigator.clipboard.readText());
      expect(clipboard).toContain("ООО Учебный покупатель");
      expect(clipboard).toContain("ИНН 0000000000");
      expect(clipboard).toContain("buyer@example.com");
    }
  });

  test("неизвестный сценарий в URL не ломает приложение", async ({ page }) => {
    await page.goto("/?scenario=does-not-exist");
    await expect(
      page.getByRole("heading", { level: 1, name: /Заявка №853933/ }),
    ).toBeVisible();
    await expect(page.getByText("9 из 10").first()).toBeVisible();
    await expect(page.getByText("131 786 ₽").first()).toBeVisible();
  });
});
