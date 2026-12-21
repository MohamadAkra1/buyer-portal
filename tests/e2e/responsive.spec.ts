import { expect, test } from "@playwright/test";

const VIEWPORTS = [
  { name: "mobile-320", width: 320, height: 568 },
  { name: "mobile-360", width: 360, height: 640 },
  { name: "mobile-375", width: 375, height: 667 },
  { name: "mobile-390", width: 390, height: 844 },
  { name: "mobile-414", width: 414, height: 896 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "laptop-1024", width: 1024, height: 768 },
  { name: "desktop-1280", width: 1280, height: 800 },
  { name: "desktop-1440", width: 1440, height: 900 },
  { name: "desktop-1920", width: 1920, height: 1080 },
];

test.describe("Адаптивность и отсутствие горизонтального скролла", () => {
  for (const vp of VIEWPORTS) {
    test(`экран ${vp.name} (${vp.width}x${vp.height}): нет переполнения, ключевые данные видны`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/");

      // Ключевые данные видны
      await expect(
        page.getByRole("heading", { level: 1, name: /Заявка №853933/ }),
      ).toBeVisible();
      await expect(page.getByText("131 786 ₽").first()).toBeVisible();
      await expect(page.getByText("9 из 10").first()).toBeVisible();

      // Кнопка скачивания PDF видна
      await expect(page.getByRole("link", { name: /Скачать счёт PDF/ })).toBeVisible();

      // Проверка отсутствия горизонтального переполнения страницы:
      // document.documentElement.scrollWidth не должен превышать viewport width
      const overflow = await page.evaluate(() => {
        const root = document.documentElement;
        return {
          scrollWidth: root.scrollWidth,
          clientWidth: root.clientWidth,
          hasOverflow: root.scrollWidth > root.clientWidth,
        };
      });

      expect(
        overflow.hasOverflow,
        `Горизонтальный скролл на ${vp.width}px: scrollWidth=${overflow.scrollWidth}, clientWidth=${overflow.clientWidth}`,
      ).toBe(false);

      // На экранах < 768px должны быть видны мобильные карточки позиций
      if (vp.width < 768) {
        const mobileList = page.getByRole("list", { name: "Товарные позиции" });
        await expect(mobileList.locator("li").first()).toBeVisible();
        await expect(
          mobileList.getByText("Труба НПВХ для наружной канализации SN4 Ду110, 3 м"),
        ).toBeVisible();
        await expect(mobileList.getByText("Тройник DN160/110 45°")).toBeVisible();
      } else {
        // На desktop >= 768px видна таблица
        await expect(page.locator("tbody tr")).toHaveCount(10);
      }
    });
  }
});
