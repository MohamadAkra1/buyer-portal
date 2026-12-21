import { calculatePricedSubtotal, getMatchedCount, getPendingCount } from "@/domain/money";
import type { Order, OrderItem, OrderStatus, PaymentInfo } from "@/domain/order";
import { validateOrder } from "@/domain/validation";
import rawOrder from "./order.json";

/**
 * Исходные учебные данные. Основной источник истины.
 * Файл не изменяется ни одним сценарием: снимки создаются копированием.
 */
export const ORIGINAL_ORDER: Order = validateOrder(rawOrder);

/**
 * Синтетическое предложение по позиции №10 («Тройник DN160/110 45°»).
 * Используется ТОЛЬКО в демо-сценариях завершённого подбора.
 * Это данные, придуманные для демонстрации; работодателем они не предоставлялись.
 */
const SYNTHETIC_TEE_OFFER: OrderItem = {
  id: 10,
  clientName: "Тройник DN160/110 45°",
  supplierName: "Тройник ПВХ для наружной канализации DN160/110, 45°",
  supplierSku: "DEMO-010",
  quantity: 4,
  unit: "шт.",
  unitPriceKopecks: 125000,
  lineTotalKopecks: 500000,
  shippingEta: "5-7 рабочих дней после оплаты",
  status: "matched",
};

export type InvoiceAvailability = "available" | "reference-only" | "not-issued";

export interface Scenario {
  id: string;
  /** Название в переключателе. */
  label: string;
  orderStatus: OrderStatus;
  payment: PaymentInfo;
  items: OrderItem[];
  /** Снимок содержит синтетические (не предоставленные) данные. */
  synthetic: boolean;
  /** Пояснение для пользователя, что именно синтетическое. */
  note?: string;
  invoiceAvailability: InvoiceAvailability;
}

const originalItems = structuredClone(ORIGINAL_ORDER.items) as OrderItem[];

function allPending(items: readonly OrderItem[]): OrderItem[] {
  return items.map((item) => ({
    ...item,
    supplierName: null,
    supplierSku: null,
    unitPriceKopecks: null,
    lineTotalKopecks: null,
    shippingEta: null,
    status: "pending",
  }));
}

function withSyntheticTeeOffer(items: readonly OrderItem[]): OrderItem[] {
  return items.map((item) =>
    item.id === SYNTHETIC_TEE_OFFER.id ? { ...SYNTHETIC_TEE_OFFER } : { ...item },
  );
}

const SYNTHETIC_NOTE_PREFIX = "Синтетические данные:";

export const SCENARIOS: readonly Scenario[] = [
  {
    id: "matching",
    label: "Подбор товаров (исходные данные)",
    orderStatus: "matching",
    payment: { status: "unpaid" },
    items: originalItems,
    synthetic: false,
    invoiceAvailability: "available",
  },
  {
    id: "received",
    label: "Заявка получена",
    orderStatus: "received",
    payment: { status: "unpaid" },
    items: allPending(originalItems),
    synthetic: true,
    note: `${SYNTHETIC_NOTE_PREFIX} демонстрация начального этапа: подбор ещё не начат, все 10 позиций ожидают подбора.`,
    invoiceAvailability: "not-issued",
  },
  {
    id: "proposal-ready",
    label: "Предложение готово",
    orderStatus: "proposal_ready",
    payment: { status: "unpaid" },
    items: withSyntheticTeeOffer(originalItems),
    synthetic: true,
    note: `${SYNTHETIC_NOTE_PREFIX} по позиции №10 добавлено предложение — 4 шт. × 1 250 ₽ = 5 000 ₽. Предоставленных данных для этой позиции нет.`,
    invoiceAvailability: "reference-only",
  },
  {
    id: "confirmed",
    label: "Заказ подтверждён, ожидается оплата",
    orderStatus: "confirmed",
    payment: { status: "unpaid" },
    items: withSyntheticTeeOffer(originalItems),
    synthetic: true,
    note: `${SYNTHETIC_NOTE_PREFIX} предложение включает синтетическую позицию №10; оплата не поступала.`,
    invoiceAvailability: "reference-only",
  },
  {
    id: "partially-paid",
    label: "Частичная оплата",
    orderStatus: "confirmed",
    payment: { status: "partially_paid", paidKopecks: 5000000 },
    items: withSyntheticTeeOffer(originalItems),
    synthetic: true,
    note: `${SYNTHETIC_NOTE_PREFIX} демонстрация частичной оплаты — 50 000 ₽ из 136 786 ₽.`,
    invoiceAvailability: "reference-only",
  },
  {
    id: "preparing-shipment",
    label: "Оплачено, готовим к отгрузке",
    orderStatus: "preparing_shipment",
    payment: { status: "paid", paidKopecks: 13678600 },
    items: withSyntheticTeeOffer(originalItems),
    synthetic: true,
    note: `${SYNTHETIC_NOTE_PREFIX} демонстрация полной оплаты по синтетическому предложению (136 786 ₽).`,
    invoiceAvailability: "reference-only",
  },
  {
    id: "shipped",
    label: "Заказ отгружен",
    orderStatus: "shipped",
    payment: { status: "paid", paidKopecks: 13678600 },
    items: withSyntheticTeeOffer(originalItems),
    synthetic: true,
    note: `${SYNTHETIC_NOTE_PREFIX} демонстрация финального этапа; данные о доставке не предоставлялись и не показываются.`,
    invoiceAvailability: "reference-only",
  },
  {
    id: "cancelled",
    label: "Заявка отменена",
    orderStatus: "cancelled",
    payment: { status: "unpaid" },
    items: originalItems,
    synthetic: true,
    note: `${SYNTHETIC_NOTE_PREFIX} демонстрация отмены на этапе подбора; причина в данных отсутствует.`,
    invoiceAvailability: "not-issued",
  },
] as const;

export const DEFAULT_SCENARIO_ID = "matching";

export function getScenario(id: string | undefined | null): Scenario {
  return (
    SCENARIOS.find((scenario) => scenario.id === id) ??
    (SCENARIOS.find((s) => s.id === DEFAULT_SCENARIO_ID) as Scenario)
  );
}

export function isKnownScenarioId(id: string | undefined | null): boolean {
  return SCENARIOS.some((scenario) => scenario.id === id);
}

/** Предварительная стоимость снимка — всегда вычисляется из позиций. */
export function scenarioPricedSubtotal(scenario: Scenario): number {
  return calculatePricedSubtotal(scenario.items);
}

export function scenarioCounts(scenario: Scenario): {
  total: number;
  matched: number;
  pending: number;
} {
  return {
    total: scenario.items.length,
    matched: getMatchedCount(scenario.items),
    pending: getPendingCount(scenario.items),
  };
}
