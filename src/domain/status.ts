import type { OrderStatus, PaymentStatus } from "./order";

/**
 * Модель статусов обработки. Обработка заявки и оплата — независимые
 * сущности: оплата не является шагом цепочки обработки.
 */

export interface StatusInfo {
  id: OrderStatus;
  label: string;
  description: string;
  /** Что произойдёт дальше. */
  nextAction: string;
  /** Требуется ли действие покупателя. */
  customerActionRequired: boolean;
}

export const ORDER_STATUSES: Record<OrderStatus, StatusInfo> = {
  received: {
    id: "received",
    label: "Заявка получена",
    description: "Мы получили вашу заявку и передали её на обработку.",
    nextAction: "Начнём подбор товаров.",
    customerActionRequired: false,
  },
  matching: {
    id: "matching",
    label: "Подбираем товары",
    description: "Уточняем наличие, стоимость и сроки отгрузки товаров по вашей заявке.",
    nextAction: "Подготовим предложение после завершения подбора.",
    customerActionRequired: false,
  },
  proposal_ready: {
    id: "proposal_ready",
    label: "Предложение готово",
    description: "Товары подобраны. Ознакомьтесь с предложением и проверьте его состав.",
    nextAction: "Ожидаем вашего согласования предложения.",
    customerActionRequired: true,
  },
  confirmed: {
    id: "confirmed",
    label: "Заказ подтверждён",
    description: "Предложение согласовано. Заказ передан в работу.",
    nextAction: "Мы сообщим о готовности к отгрузке после оплаты.",
    customerActionRequired: false,
  },
  preparing_shipment: {
    id: "preparing_shipment",
    label: "Готовим к отгрузке",
    description: "Заказ готовится к передаче покупателю.",
    nextAction: "Сообщим, когда заказ будет отгружен.",
    customerActionRequired: false,
  },
  shipped: {
    id: "shipped",
    label: "Заказ отгружен",
    description: "Товары переданы на отгрузку.",
    nextAction: "Дальнейших действий не требуется.",
    customerActionRequired: false,
  },
  cancelled: {
    id: "cancelled",
    label: "Заявка отменена",
    description: "Обработка заявки прекращена.",
    nextAction: "Будущие этапы не запланированы.",
    customerActionRequired: false,
  },
};

export const ORDER_FLOW: OrderStatus[] = [
  "received",
  "matching",
  "proposal_ready",
  "confirmed",
  "preparing_shipment",
  "shipped",
];

/** Допустимые переходы статуса обработки. */
export const STATUS_TRANSITIONS: Readonly<Record<OrderStatus, readonly OrderStatus[]>> = {
  received: ["matching", "cancelled"],
  matching: ["proposal_ready", "cancelled"],
  proposal_ready: ["confirmed", "matching", "cancelled"],
  confirmed: ["preparing_shipment", "cancelled"],
  preparing_shipment: ["shipped", "cancelled"],
  shipped: [],
  cancelled: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return STATUS_TRANSITIONS[from].includes(to);
}

export const PAYMENT_LABELS: Record<PaymentStatus, string> = {
  unpaid: "Не оплачено",
  partially_paid: "Частично оплачено",
  paid: "Оплачено",
};

/** Этапы, пройденные к моменту текущего статуса (индекс в основной цепочке). */
export function completedSteps(status: OrderStatus): ReadonlyArray<OrderStatus> {
  if (status === "cancelled") return [];
  const index = ORDER_FLOW.indexOf(status);
  return ORDER_FLOW.slice(0, Math.max(index, 0));
}

/** Будущие этапы основной цепочки. */
export function futureSteps(status: OrderStatus): ReadonlyArray<OrderStatus> {
  if (status === "cancelled") return [];
  const index = ORDER_FLOW.indexOf(status);
  if (index === -1) return [];
  return ORDER_FLOW.slice(index + 1);
}
