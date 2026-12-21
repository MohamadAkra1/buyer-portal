import type { OrderItem } from "./order";

/**
 * Денежная логика. Все вычисления — в целых копейках.
 * Никакой арифметики с плавающей точкой: умножение целых чисел в пределах
 * Number.MAX_SAFE_INTEGER даёт точный результат.
 */

export function calculateLineTotal(quantity: number, unitPriceKopecks: number): number {
  if (!Number.isInteger(quantity) || !Number.isInteger(unitPriceKopecks)) {
    throw new TypeError("quantity и unitPriceKopecks должны быть целыми числами (копейки)");
  }
  if (quantity < 0 || unitPriceKopecks < 0) {
    throw new RangeError("Денежные значения не могут быть отрицательными");
  }
  const total = quantity * unitPriceKopecks;
  if (!Number.isSafeInteger(total)) {
    throw new RangeError("Переполнение безопасного целого числа");
  }
  return total;
}

/**
 * Сумма только оценённых позиций. Позиции без цены (null) в сумму
 * не включаются — отсутствие цены не превращается в ноль.
 */
export function calculatePricedSubtotal(items: readonly OrderItem[]): number {
  return items.reduce((sum, item) => {
    if (item.lineTotalKopecks === null) return sum;
    return sum + item.lineTotalKopecks;
  }, 0);
}

/** Форматирование копеек в рубли по локали ru-RU (валюта RUB). */
export function formatMoney(kopecks: number): string {
  if (!Number.isInteger(kopecks)) {
    throw new TypeError("Ожидается целое количество копеек");
  }
  const hasKopecks = kopecks % 100 !== 0;
  return new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    minimumFractionDigits: hasKopecks ? 2 : 0,
    maximumFractionDigits: hasKopecks ? 2 : 0,
  }).format(kopecks / 100);
}

export function getMatchedCount(items: readonly OrderItem[]): number {
  return items.filter((item) => item.status === "matched").length;
}

export function getPendingCount(items: readonly OrderItem[]): number {
  return items.filter((item) => item.status === "pending").length;
}

/** Прогресс подбора 0..100, целое число процентов. */
export function getMatchingProgress(items: readonly OrderItem[]): number {
  if (items.length === 0) return 0;
  return Math.round((getMatchedCount(items) / items.length) * 100);
}

/** Общее количество единиц товара (не позиций!). */
export function getTotalUnits(items: readonly OrderItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}
