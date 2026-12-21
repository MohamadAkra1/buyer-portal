import { expect, test, type Page } from "@playwright/test";

interface ScenarioExpectation {
  id: string;
  chip: RegExp;
  step: string;
  doneSteps?: string[];
  description: RegExp;
  next?: RegExp;
  payment: string;
  matchedText?: string;
  total?: string;
  pendingInTable?: boolean;
  invoiceDownload?: boolean;
  syntheticNote?: RegExp;
}

const SCENARIOS: ScenarioExpectation[] = [
  {
    id: "matching (исходный)",
    chip: /Подбор товаров \(исходные данные\)/,
    step: "Подбираем товары",
    doneSteps: ["Заявка получена"],
    description: /Уже подобрано 9 из 10 позиций/,
    next: /Подготовим предложение после завершения подбора/,
    payment: "Не оплачено",
    matchedText: "9 из 10",
    total: "131 786 ₽",
    pendingInTable: true,
    invoiceDownload: true,
  },
  {
    id: "received",
    chip: /Заявка получена/,
    step: "Заявка получена",
    description: /получили вашу заявку/i,
    next: /Начнём подбор товаров/,
    payment: "Не оплачено",
    matchedText: "0 из 10",
    invoiceDownload: false,
    syntheticNote: /Синтетические данные/,
  },
  {
    id: "proposal_ready",
    chip: /Предложение готово/,
    step: "Предложение готово",
    doneSteps: ["Заявка получена", "Подбираем товары"],
    description: /Товары подобраны/,
    next: /Ожидаем вашего согласования/,
    payment: "Не оплачено",
    matchedText: "10 из 10",
    total: "136 786 ₽",
    pendingInTable: false,
    invoiceDownload: true,
    syntheticNote: /Синтетические данные/,
  },
  {
    id: "confirmed",
    chip: /Заказ подтверждён, ожидается оплата/,
    step: "Заказ подтверждён",
    description: /Предложение согласовано/,
    next: /после оплаты/i,
    payment: "Не оплачено",
    matchedText: "10 из 10",
    total: "136 786 ₽",
    syntheticNote: /Синтетические данные/,
  },
  {
    id: "partially_paid",
    chip: /Частичная оплата/,
    step: "Заказ подтверждён",
    description: /Предложение согласовано/,
    next: /после оплаты/i,
    payment: "Частично оплачено",
    matchedText: "10 из 10",
    total: "136 786 ₽",
    syntheticNote: /Синтетические данные/,
  },
  {
    id: "preparing_shipment",
    chip: /Оплачено, готовим к отгрузке/,
    step: "Готовим к отгрузке",
    description: /готовится к передаче покупателю/,
    next: /Сообщим, когда заказ будет отгружен/,
    payment: "Оплачено",
    matchedText: "10 из 10",
    total: "136 786 ₽",
    syntheticNote: /Синтетические данные/,
  },
  {
    id: "shipped",
    chip: /Заказ отгружен/,
    step: "Заказ отгружен",
    description: /Товары переданы на отгрузку/,
    next: /Дальнейших действий не требуется/,
    payment: "Оплачено",
    matchedText: "10 из 10",
    total: "136 786 ₽",
    syntheticNote: /Синтетические данные/,
  },
  {
    id: "cancelled",
    chip: /Заявка отменена/,
    step: "Заявка отменена",
    description: /Обработка заявки прекращена/,
    next: /Будущие этапы не запланированы/,
    payment: "Не оплачено",
    matchedText: "9 из 10",
    total: "131 786 ₽",
    invoiceDownload: false,
    syntheticNote: /Синтетические данные/,
  },
];

async function clickScenario(page: Page, chip: RegExp) {
  await page
    .getByRole("group", { name: "Демо-сценарии" })
    .getByRole("button", { name: chip })
    .click();
}

test.describe("Демонстрационные состояния", () => {
  for (const scenario of SCENARIOS) {
    test(`состояние: ${scenario.id}`, async ({ page }) => {
      await page.goto("/");
      await clickScenario(page, scenario.chip);

      // Текущий этап в stepper (desktop-шкала)
      if (scenario.step === "Заявка отменена") {
        // Для отменённой заявки цепочка этапов заменена отдельным блоком
        await expect(
          page.getByText("Обработка заявки прекращена. Дальнейшие этапы не выполняются."),
        ).toBeVisible();
        await expect(
          page.getByRole("list", { name: "Этапы обработки заявки" }),
        ).toHaveCount(0);
      } else {
        const stepper = page.getByRole("list", { name: "Этапы обработки заявки" }).first();
        const current = stepper.locator('[aria-current="step"]');
        await expect(current).toHaveCount(1);
        await expect(current).toContainText(scenario.step);

        // Завершённые этапы отмечены, будущие — без aria-current
        if (scenario.doneSteps) {
          for (const done of scenario.doneSteps) {
            const li = stepper.locator("li", { hasText: done });
            await expect(li).toContainText("этап завершён");
          }
        }
      }

      // Описание ситуации и следующее действие
      await expect(page.getByText(scenario.description).first()).toBeVisible();
      await expect(page.getByText(scenario.next).first()).toBeVisible();

      // Статус оплаты — отдельно
      await expect(page.getByText(scenario.payment, { exact: true }).first()).toBeVisible();

      // Согласованность количества и суммы
      if (scenario.matchedText) {
        await expect(page.getByText(scenario.matchedText).first()).toBeVisible();
      }
      if (scenario.total) {
        await expect(page.getByText(scenario.total).first()).toBeVisible();
      }

      // Строки таблицы и ожидающая позиция
      if (scenario.pendingInTable === false) {
        await expect(page.locator("tbody tr")).toHaveCount(10);
        await expect(page.locator("tbody tr", { hasText: "Ожидает подбора" })).toHaveCount(
          0,
        );
        await expect(page.locator("tbody tr").nth(9).getByText("Подобрано")).toBeVisible();
      }
      if (scenario.pendingInTable === true) {
        await expect(page.locator("tbody tr")).toHaveCount(10);
        await expect(
          page.locator("tbody tr").nth(9).getByText("Ожидает подбора"),
        ).toBeVisible();
      }

      // Скачивание счёта
      if (scenario.invoiceDownload === false) {
        await expect(page.getByRole("link", { name: /Скачать счёт PDF/ })).toHaveCount(0);
      }
      if (scenario.invoiceDownload === true && scenario.syntheticNote) {
        // В синтетическом сценарии — предупреждение, что PDF от исходных данных
        await expect(page.getByText(/исходный учебный счёт DEMO-853933/i)).toBeVisible();
      }

      // Маркировка синтетики
      if (scenario.syntheticNote) {
        await expect(page.getByText(scenario.syntheticNote).first()).toBeVisible();
      }
    });
  }

  test("возврат к исходным данным после обхода сценариев", async ({ page }) => {
    await page.goto("/");

    await clickScenario(page, /Оплачено, готовим к отгрузке/);
    await expect(page.getByText("136 786 ₽").first()).toBeVisible();
    await expect(page).toHaveURL(/scenario=preparing-shipment/);

    await page.getByRole("button", { name: /Вернуться к исходным данным/ }).click();

    await expect(page.getByText("131 786 ₽").first()).toBeVisible();
    await expect(page.getByText("9 из 10").first()).toBeVisible();
    await expect(page.getByText("Подбираем товары").first()).toBeVisible();
    await expect(page.getByText("Не оплачено").first()).toBeVisible();
    await expect(page.locator("tbody tr")).toHaveCount(10);
    await expect(page.locator("tbody tr").nth(9)).toContainText("Ожидает подбора");
    await expect(page).not.toHaveURL(/scenario=/);
  });

  test("прямая ссылка на сценарий открывает нужное состояние", async ({ page }) => {
    await page.goto("/?scenario=proposal-ready");
    await expect(page.getByText("136 786 ₽").first()).toBeVisible();
    await expect(page.getByRole("button", { name: /Предложение готово/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  test("симуляция согласования переводит на сценарий «Заказ подтверждён»", async ({
    page,
  }) => {
    await page.goto("/?scenario=proposal-ready");
    await page
      .getByRole("button", { name: /Согласовать предложение \(демо-симуляция\)/ })
      .click();
    await expect(page).toHaveURL(/scenario=confirmed/);
    await expect(page.getByText("Заказ подтверждён").first()).toBeVisible();
  });

  test("при перезагрузке основной ссылки показывается исходный сценарий", async ({
    page,
  }) => {
    await page.goto("/?scenario=shipped");
    await expect(page.getByText("Заказ отгружен").first()).toBeVisible();
    await page.goto("/");
    await expect(page.getByText("9 из 10").first()).toBeVisible();
    await expect(page.getByText("131 786 ₽").first()).toBeVisible();
  });
});
