import { describe, expect, it } from "vitest";
import {
  ORIGINAL_ORDER,
  SCENARIOS,
  scenarioCounts,
  scenarioPricedSubtotal,
  DEFAULT_SCENARIO_ID,
  getScenario,
} from "@/data/scenarios";
import { validateOrder } from "@/domain/validation";
import {
  calculateLineTotal,
  calculatePricedSubtotal,
  formatMoney,
  getMatchedCount,
  getPendingCount,
  getMatchingProgress,
  getTotalUnits,
} from "@/domain/money";
import rawOrder from "@/data/order.json";

describe("исходные учебные данные", () => {
  it("1. читаются и проходят валидацию", () => {
    const order = validateOrder(rawOrder);
    expect(order.number).toBe("853933");
    expect(order.currency).toBe("RUB");
  });

  it("2. структура JSON валидна (superRefine согласованность)", () => {
    expect(() => validateOrder(rawOrder)).not.toThrow();
    // Контрпример: рассинхронизация processedCount ловится
    const broken = { ...(rawOrder as object), processedCount: 5 } as unknown;
    expect(() => validateOrder(broken)).toThrow(/processedCount/);
  });

  it("3. количество позиций = 10", () => {
    expect(ORIGINAL_ORDER.items.length).toBe(10);
    expect(ORIGINAL_ORDER.totalCount).toBe(10);
  });

  it("4. ровно 9 подобранных позиций", () => {
    expect(getMatchedCount(ORIGINAL_ORDER.items)).toBe(9);
    expect(ORIGINAL_ORDER.processedCount).toBe(9);
  });

  it("5. ровно 1 ожидающая позиция", () => {
    expect(getPendingCount(ORIGINAL_ORDER.items)).toBe(1);
  });

  it("6. прогресс подбора 90%", () => {
    expect(getMatchingProgress(ORIGINAL_ORDER.items)).toBe(90);
  });

  it("7. сумма оценённых позиций = 13 178 600 копеек", () => {
    expect(calculatePricedSubtotal(ORIGINAL_ORDER.items)).toBe(13178600);
    expect(ORIGINAL_ORDER.totalKopecks).toBe(13178600);
  });

  it("8. каждая из 9 оценённых позиций: quantity × price = lineTotal", () => {
    const priced = ORIGINAL_ORDER.items.filter((item) => item.unitPriceKopecks !== null);
    expect(priced).toHaveLength(9);
    for (const item of priced) {
      expect(item.lineTotalKopecks).toBe(
        calculateLineTotal(item.quantity, item.unitPriceKopecks!),
      );
    }
  });

  it("9. ожидающая позиция не входит в предварительную стоимость", () => {
    const pending = ORIGINAL_ORDER.items.find((item) => item.status === "pending")!;
    expect(pending.unitPriceKopecks).toBeNull();
    expect(pending.lineTotalKopecks).toBeNull();
    expect(calculatePricedSubtotal([pending])).toBe(0);
  });

  it("10. отсутствие цены не превращается в 0 (null сохраняется)", () => {
    const pending = ORIGINAL_ORDER.items.find((i) => i.status === "pending")!;
    expect(pending.unitPriceKopecks).not.toBe(0);
    expect(pending.unitPriceKopecks).toBeNull();
  });

  it("позиция №10 — Тройник DN160/110 45°, 4 шт., все null-поля", () => {
    const item = ORIGINAL_ORDER.items[9]!;
    expect(item.id).toBe(10);
    expect(item.clientName).toBe("Тройник DN160/110 45°");
    expect(item.quantity).toBe(4);
    expect(item.supplierName).toBeNull();
    expect(item.supplierSku).toBeNull();
    expect(item.shippingEta).toBeNull();
  });

  it("контрольные суммы позиций совпадают с ТЗ", () => {
    const expectedTotals = [
      1630400, 2896000, 492000, 455000, 588000, 371000, 152000, 4870000, 1724200,
    ];
    const actual = ORIGINAL_ORDER.items
      .filter((i) => i.lineTotalKopecks !== null)
      .map((i) => i.lineTotalKopecks);
    expect(actual).toEqual(expectedTotals);
  });

  it("общее количество единиц товара = 106", () => {
    expect(getTotalUnits(ORIGINAL_ORDER.items)).toBe(106);
  });

  it("позиции 1–7: отгрузка 2–3 рабочих дня; 8–9: 5–7 рабочих дней", () => {
    const items = ORIGINAL_ORDER.items;
    expect(
      items.slice(0, 7).every((i) => i.shippingEta === "2-3 рабочих дня после оплаты"),
    ).toBe(true);
    expect(
      items.slice(7, 9).every((i) => i.shippingEta === "5-7 рабочих дней после оплаты"),
    ).toBe(true);
    expect(items[9]!.shippingEta).toBeNull();
  });
});

describe("форматирование денег", () => {
  /** Intl в ru-RU разделяет разряды неразрывным пробелом — нормализуем. */
  const norm = (value: string) => value.replace(/\u00a0/g, " ");

  it("11. рубли: 13178600 коп. → 131 786 ₽", () => {
    expect(norm(formatMoney(13178600))).toBe("131 786 ₽");
  });

  it("12. копейки: 152050 коп. → 1 520,50 ₽", () => {
    expect(norm(formatMoney(152050))).toBe("1 520,50 ₽");
  });

  it("13. большие суммы: 12345678900 коп. → 123 456 789 ₽", () => {
    expect(norm(formatMoney(12345678900))).toBe("123 456 789 ₽");
  });

  it("нулевая сумма форматируется без дробной части", () => {
    expect(norm(formatMoney(0))).toBe("0 ₽");
  });

  it("нечелое число копеек отклоняется", () => {
    expect(() => formatMoney(1.5)).toThrow(TypeError);
  });
});

describe("денежная арифметика", () => {
  it("calculateLineTotal точен для целых копеек", () => {
    expect(calculateLineTotal(32, 90500)).toBe(2896000);
  });

  it("отрицательные и дробные значения отклоняются", () => {
    expect(() => calculateLineTotal(-1, 100)).toThrow(RangeError);
    expect(() => calculateLineTotal(1.5, 100)).toThrow(TypeError);
  });
});

describe("демо-сценарии", () => {
  it("22. все сценарии математически согласованы", () => {
    for (const scenario of SCENARIOS) {
      const subtotal = scenarioPricedSubtotal(scenario);
      const recomputed = calculatePricedSubtotal(scenario.items);
      expect(subtotal).toBe(recomputed);
      // Сумма каждой matched-позиции = quantity × price
      for (const item of scenario.items) {
        if (item.status === "matched") {
          expect(item.lineTotalKopecks).toBe(item.quantity * item.unitPriceKopecks!);
        } else {
          expect(item.lineTotalKopecks).toBeNull();
        }
      }
    }
  });

  it("в сценарии proposal_ready нет позиций pending (нет противоречия)", () => {
    const proposal = SCENARIOS.find((s) => s.id === "proposal-ready")!;
    expect(getPendingCount(proposal.items)).toBe(0);
    expect(proposal.orderStatus).toBe("proposal_ready");
  });

  it("сценарий с paid-оплатой имеет согласованную сумму платежа", () => {
    const paid = SCENARIOS.find((s) => s.id === "preparing-shipment")!;
    expect(paid.payment.paidKopecks).toBe(scenarioPricedSubtotal(paid));
  });

  it("сценарий частичной оплаты: платёж меньше суммы, но больше нуля", () => {
    const partial = SCENARIOS.find((s) => s.id === "partially-paid")!;
    const subtotal = scenarioPricedSubtotal(partial);
    expect(partial.payment.paidKopecks!).toBeGreaterThan(0);
    expect(partial.payment.paidKopecks!).toBeLessThan(subtotal);
  });

  it("23. исходные данные не изменяются при переключении сценариев", () => {
    for (const scenario of SCENARIOS) {
      if (scenario.id === DEFAULT_SCENARIO_ID) {
        expect(scenario.items).toEqual(ORIGINAL_ORDER.items);
      } else {
        // Снимки созданы копированием: имена клиента не искажаются
        for (const [index, item] of scenario.items.entries()) {
          expect(item.clientName).toBe(ORIGINAL_ORDER.items[index]!.clientName);
          expect(item.quantity).toBe(ORIGINAL_ORDER.items[index]!.quantity);
        }
      }
    }
    // После всех манипуляций оригинал нетронут
    expect(ORIGINAL_ORDER.items[9]!.unitPriceKopecks).toBeNull();
  });

  it("24. возврат к исходному сценарию возвращает исходные items", () => {
    const original = SCENARIOS.find((s) => s.id === DEFAULT_SCENARIO_ID)!;
    expect(scenarioCounts(original)).toEqual({ total: 10, matched: 9, pending: 1 });
    expect(scenarioPricedSubtotal(original)).toBe(13178600);
  });

  it("получение сценария по неизвестному id даёт исходный", () => {
    expect(getScenario("no-such").id).toBe(DEFAULT_SCENARIO_ID);
    expect(getScenario(null).id).toBe(DEFAULT_SCENARIO_ID);
  });
});
