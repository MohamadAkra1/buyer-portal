import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { OrderPageView } from "@/components/order/OrderPageView";

function renderPage() {
  window.history.replaceState(null, "", "/");
  return render(<OrderPageView />);
}

/** В разметке одновременно присутствуют desktop-таблица и mobile-карточки
 * (переключаются через CSS), поэтому многие тексты встречаются дважды. */
function expectTextPresent(text: string | RegExp) {
  expect(screen.getAllByText(text).length).toBeGreaterThan(0);
}

beforeEach(() => {
  window.history.replaceState(null, "", "/");
});

describe("интеграция: исходная заявка", () => {
  it("отображает номер заявки, покупателя, статусы, итог", () => {
    renderPage();

    expect(
      screen.getByRole("heading", { level: 1, name: /Заявка №853933/ }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/ООО Учебный покупатель/).length).toBeGreaterThan(0);
    expectTextPresent("Подбираем товары");
    expectTextPresent("Не оплачено");
    expectTextPresent("9 из 10");
    expect(screen.getAllByText("131 786 ₽").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("Предварительная стоимость").length).toBeGreaterThan(0);
  });

  it("показывает все 10 товарных строк (desktop-таблица)", () => {
    renderPage();
    const rows = screen.getAllByRole("row");
    expect(rows).toHaveLength(11); // 10 позиций + строка заголовков
    expect(
      screen.getAllByText("Труба ПВХ Sinikon DN110×3,2 SN4, 3000 мм").length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText("Клапан обратный канализационный DN110").length,
    ).toBeGreaterThan(0);
    // Оригинальные названия клиента не сокращены
    expect(screen.getAllByText("Тройник DN160/110 45°").length).toBeGreaterThan(0);
  });

  it("реквизиты доступны: ИНН, КПП, адрес, email", async () => {
    renderPage();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Показать все реквизиты" }));
    expect(screen.getByText("0000000000")).toBeInTheDocument();
    expect(screen.getByText("000000000")).toBeInTheDocument();
    expect(screen.getByText("Учебный адрес, дом 0")).toBeInTheDocument();
    expect(screen.getByText("buyer@example.com")).toBeInTheDocument();
  });

  it("текущий этап помечен aria-current=step, пройденный — завершён", () => {
    renderPage();
    const steppers = screen.getAllByRole("list", {
      name: "Этапы обработки заявки",
    });
    // desktop + mobile шкала
    for (const stepper of steppers) {
      const items = within(stepper).getAllByRole("listitem");
      const current = items.filter((li) => li.getAttribute("aria-current") === "step");
      expect(current).toHaveLength(1);
      expect(current[0]).toHaveTextContent("Подбираем товары");
    }
  });

  it("позиция №10: «Подбираем подходящий товар», «Уточняется», без нулей", () => {
    renderPage();
    expect(screen.getAllByText("Подбираем подходящий товар").length).toBeGreaterThanOrEqual(
      2,
    ); // таблица + карточка
    expect(screen.getAllByText("Уточняется").length).toBeGreaterThanOrEqual(2);
    expectTextPresent("Не рассчитана");
    expectTextPresent("Ожидает подбора");
    expect(screen.queryByText("0 ₽")).not.toBeInTheDocument();
    expect(screen.queryByText(/NaN|undefined|null/)).not.toBeInTheDocument();
  });

  it("предупреждение о предварительном итоге присутствует", () => {
    renderPage();
    expect(
      screen.getAllByText(/итоговая стоимость может измениться/i).length,
    ).toBeGreaterThan(0);
  });

  it("ссылка на PDF ведёт на /materials/invoice-demo.pdf с download", () => {
    renderPage();
    const download = screen.getByRole("link", { name: /Скачать счёт PDF/ });
    expect(download).toHaveAttribute("href", "/materials/invoice-demo.pdf");
    expect(download).toHaveAttribute("download", "invoice-demo.pdf");
    const open = screen.getByRole("link", { name: /Открыть PDF/ });
    expect(open).toHaveAttribute("href", "/materials/invoice-demo.pdf");
    expect(open).toHaveAttribute("target", "_blank");
  });

  it("сроки отгрузки сгруппированы в резюме", () => {
    renderPage();
    expectTextPresent(/7 позиций — 2-3 рабочих дня после оплаты/i);
    expectTextPresent(/2 позиции — 5-7 рабочих дней после оплаты/i);
    expectTextPresent(/1 позиция — уточняется/i);
  });
});

describe("интеграция: демо-сценарии", () => {
  it("переключение на «Предложение готово» обновляет статусы и сумму", async () => {
    renderPage();
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: /Предложение готово/ }));
    // 131 786 + 4 × 1 250 = 136 786 ₽ — пересчитано, не захардкожено
    expect(screen.getAllByText("136 786 ₽").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("Предложение готово").length).toBeGreaterThan(0);
    expectTextPresent(/Ожидаем вашего согласования/i);
    // Подбор завершён — «Ожидает подбора» исчезает из таблицы и прогресса
    const table = screen.getByRole("table");
    expect(within(table).queryByText("Ожидает подбора")).toBeNull();
    expectTextPresent("10 из 10");
  });

  it("кнопка согласования — явная симуляция, переключает на «Заказ подтверждён»", async () => {
    renderPage();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /Предложение готово/ }));

    const confirm = screen.getByRole("button", {
      name: /Согласовать предложение/i,
    });
    expect(confirm).toHaveTextContent(/симуляц/i);
    await user.click(confirm);
    expect(screen.getAllByText("Заказ подтверждён").length).toBeGreaterThan(0);
    // Сценарий синтетический — в URL
    expect(new URLSearchParams(window.location.search).get("scenario")).toBe("confirmed");
  });

  it("фильтрация не меняет общую стоимость; пустой результат сбрасывается", async () => {
    renderPage();
    const user = userEvent.setup();

    const search = screen.getByRole("searchbox", {
      name: /Поиск по товарным позициям/,
    });
    await user.type(search, "тройник");

    // В таблице осталось 2 позиции (№5 и №10), но общий итог не изменился
    expect(screen.getAllByRole("row")).toHaveLength(3); // header + 2
    expect(screen.getAllByText("131 786 ₽").length).toBeGreaterThanOrEqual(2);
    expectTextPresent(/Полная стоимость заявки/i);

    await user.clear(search);
    await user.type(search, "неттакоготовара");
    expect(screen.getByText("Ничего не найдено")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Сбросить фильтры" }));
    expect(screen.getAllByRole("row")).toHaveLength(11);
  });

  it("возврат к исходным данным восстанавливает исходное состояние и URL", async () => {
    renderPage();
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: /Заказ отгружен/ }));
    expect(screen.getAllByText("136 786 ₽").length).toBeGreaterThanOrEqual(2);
    expect(new URLSearchParams(window.location.search).get("scenario")).toBe("shipped");

    await user.click(screen.getByRole("button", { name: /Вернуться к исходным данным/ }));
    expect(screen.getAllByText("131 786 ₽").length).toBeGreaterThanOrEqual(2);
    expectTextPresent("Подбираем товары");
    expect(screen.getAllByRole("row")).toHaveLength(11);
    expect(new URLSearchParams(window.location.search).get("scenario")).toBeNull();
  });

  it("оплаченный сценарий показывает статус оплаты отдельно от обработки", async () => {
    renderPage();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /Оплачено, готовим к отгрузке/i }));
    expectTextPresent("Оплачено");
    expect(screen.getAllByText("Готовим к отгрузке").length).toBeGreaterThan(0);
  });

  it("отменённый сценарий: нет будущих этапов и активного скачивания счёта", async () => {
    renderPage();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /Заявка отменена/ }));
    expectTextPresent("Заявка отменена");
    expectTextPresent(/Обработка заявки прекращена/i);
    expect(screen.queryByRole("link", { name: /Скачать счёт PDF/ })).toBeNull();
  });

  it("сценарий «Заявка получена»: все позиции ожидают подбора, счёт не выписан", async () => {
    renderPage();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /Заявка получена/ }));
    expectTextPresent("0 из 10");
    expectTextPresent(/Счёт ещё не выписан/i);
    expect(screen.queryByText("131 786 ₽")).not.toBeInTheDocument();
  });
});
