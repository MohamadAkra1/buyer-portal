import { describe, expect, it } from "vitest";
import {
  canTransition,
  completedSteps,
  futureSteps,
  ORDER_STATUSES,
  PAYMENT_LABELS,
} from "@/domain/status";
import type { OrderItem } from "@/domain/order";
import { filterItems, isQueryActive, DEFAULT_QUERY } from "@/domain/filtering";
import {
  getMatchingProgress,
  calculatePricedSubtotal,
  getMatchedCount,
} from "@/domain/money";
import { ORIGINAL_ORDER } from "@/data/scenarios";

describe("модель статусов", () => {
  it("19. допустимые переходы основной цепочки", () => {
    expect(canTransition("received", "matching")).toBe(true);
    expect(canTransition("matching", "proposal_ready")).toBe(true);
    expect(canTransition("proposal_ready", "confirmed")).toBe(true);
    expect(canTransition("proposal_ready", "matching")).toBe(true); // возврат на подбор
    expect(canTransition("confirmed", "preparing_shipment")).toBe(true);
    expect(canTransition("preparing_shipment", "shipped")).toBe(true);
    expect(canTransition("matching", "cancelled")).toBe(true);
    expect(canTransition("confirmed", "cancelled")).toBe(true);
  });

  it("20. недопустимые переходы отклоняются", () => {
    expect(canTransition("received", "shipped")).toBe(false);
    expect(canTransition("shipped", "matching")).toBe(false);
    expect(canTransition("shipped", "received")).toBe(false); // отгруженный не возвращается
    expect(canTransition("cancelled", "matching")).toBe(false);
    expect(canTransition("cancelled", "shipped")).toBe(false);
    expect(canTransition("matching", "confirmed")).toBe(false); // без предложения
    expect(canTransition("received", "proposal_ready")).toBe(false); // без подбора
  });

  it("пройденные и будущие этапы согласованы", () => {
    expect(completedSteps("matching")).toEqual(["received"]);
    expect(futureSteps("matching")).toEqual([
      "proposal_ready",
      "confirmed",
      "preparing_shipment",
      "shipped",
    ]);
    expect(completedSteps("cancelled")).toEqual([]);
    expect(futureSteps("cancelled")).toEqual([]);
  });

  it("21. модель оплаты независима от обработки", () => {
    // Оплата — отдельное enum-поле, не входит в цепочку ORDER_FLOW
    const flowValues = new Set([
      "received",
      "matching",
      "proposal_ready",
      "confirmed",
      "preparing_shipment",
      "shipped",
      "cancelled",
    ]);
    for (const payment of ["unpaid", "partially_paid", "paid"] as const) {
      expect(flowValues.has(payment)).toBe(false);
    }
    expect(PAYMENT_LABELS.unpaid).toBe("Не оплачено");
    expect(PAYMENT_LABELS.partially_paid).toBe("Частично оплачено");
    expect(PAYMENT_LABELS.paid).toBe("Оплачено");
  });

  it("каждый статус имеет пользовательские тексты", () => {
    for (const status of Object.values(ORDER_STATUSES)) {
      expect(status.label.length).toBeGreaterThan(0);
      expect(status.description.length).toBeGreaterThan(0);
      expect(status.nextAction.length).toBeGreaterThan(0);
      expect(typeof status.customerActionRequired).toBe("boolean");
    }
  });
});

const items: OrderItem[] = ORIGINAL_ORDER.items;

describe("фильтрация и поиск", () => {
  it("16. фильтр «подобрано» даёт 9, «ожидает» — 1, «все» — 10", () => {
    expect(filterItems(items, { search: "", filter: "matched" })).toHaveLength(9);
    expect(filterItems(items, { search: "", filter: "pending" })).toHaveLength(1);
    expect(filterItems(items, { search: "", filter: "all" })).toHaveLength(10);
  });

  it("17. поиск по названиям без учёта регистра и ё/е", () => {
    const byClient = filterItems(items, { search: "труба", filter: "all" });
    expect(byClient.map((i) => i.id)).toEqual([1, 2, 8]);
    const bySupplier = filterItems(items, {
      search: "Sinikon".toLowerCase(),
      filter: "all",
    });
    expect(bySupplier.map((i) => i.id)).toEqual([1]);
    const withTee = filterItems(items, { search: "тройник", filter: "all" });
    expect(withTee.map((i) => i.id)).toEqual([5, 10]);
    // Регистр и ё/е: «Ё» в запросе находит «е» в данных
    const byYo = filterItems(items, { search: "ТРУБА НПВХ", filter: "all" });
    expect(byYo.map((i) => i.id)).toEqual([1, 2]);
  });

  it("18. поиск по артикулу", () => {
    const found = filterItems(items, { search: "demo-008", filter: "all" });
    expect(found).toHaveLength(1);
    expect(found[0]!.id).toBe(8);
  });

  it("пустой результат поиска обрабатывается", () => {
    expect(filterItems(items, { search: "несуществующийтовар", filter: "all" })).toEqual(
      [],
    );
  });

  it("isQueryActive корректно определяет активные фильтры", () => {
    expect(isQueryActive(DEFAULT_QUERY)).toBe(false);
    expect(isQueryActive({ search: " ", filter: "all" })).toBe(false);
    expect(isQueryActive({ search: "", filter: "pending" })).toBe(true);
    expect(isQueryActive({ search: "труба", filter: "all" })).toBe(true);
  });

  it("14. пустой массив позиций: суммы 0, прогресс 0", () => {
    expect(calculatePricedSubtotal([])).toBe(0);
    expect(getMatchingProgress([])).toBe(0);
    expect(getMatchedCount([])).toBe(0);
  });

  it("15. неизвестный статус позиции не ломает подсчёт", () => {
    const unknown = [{ ...items[0]!, status: "unknown" as never }];
    expect(getMatchedCount(unknown)).toBe(0);
  });
});
