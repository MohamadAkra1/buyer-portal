import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("Доступность (Accessibility / WCAG 2.2 AA)", () => {
  test("исходная страница заявки не содержит критических и серьёзных нарушений axe", async ({
    page,
  }) => {
    await page.goto("/");

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();

    const seriousOrCritical = accessibilityScanResults.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious",
    );

    if (seriousOrCritical.length > 0) {
      console.error(
        "A11y нарушения:",
        JSON.stringify(
          seriousOrCritical.map((v) => ({
            id: v.id,
            impact: v.impact,
            description: v.description,
            nodes: v.nodes.length,
          })),
          null,
          2,
        ),
      );
    }

    expect(seriousOrCritical).toEqual([]);
  });

  test("страница в сценарии «Предложение готово» доступна", async ({ page }) => {
    await page.goto("/?scenario=proposal-ready");
    // Дожидаемся гидратации и применения сценария, чтобы axe проверял
    // именно состояние «Предложение готово», а не исходный SSR-снимок.
    await expect(page.getByRole("button", { name: /Предложение готово/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();

    const critical = accessibilityScanResults.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious",
    );
    expect(critical).toEqual([]);
  });

  test("навигация с клавиатуры: фокус перемещается по интерактивным элементам", async ({
    page,
  }) => {
    await page.goto("/");

    // Нажатие Tab переводит фокус на интерактивные элементы
    await page.keyboard.press("Tab");
    const activeTagName = await page.evaluate(() => document.activeElement?.tagName);
    expect(["BUTTON", "INPUT", "A"]).toContain(activeTagName);
  });
});
