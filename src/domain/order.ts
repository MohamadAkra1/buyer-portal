/**
 * Доменные модели заявки.
 *
 * Денежные значения хранятся в целых копейках (integer), чтобы исключить
 * ошибки арифметики с плавающей точкой. Отсутствующая цена — это `null`,
 * а не ноль: `null` означает «стоимость ещё не определена».
 */

export const ORDER_NUMBER = "853933";

export type ItemMatchStatus = "matched" | "pending";

export interface OrderItem {
  id: number;
  /** Позиция из исходной заявки клиента. */
  clientName: string;
  /** Предложенный товар поставщика; null, пока подбор не завершён. */
  supplierName: string | null;
  supplierSku: string | null;
  quantity: number;
  unit: string;
  unitPriceKopecks: number | null;
  lineTotalKopecks: number | null;
  /** Срок отгрузки из материалов; null, если ещё не известен. */
  shippingEta: string | null;
  status: ItemMatchStatus;
}

export interface Payer {
  name: string;
  inn: string;
  kpp: string;
  address: string;
  email: string;
  isFictional: boolean;
  note: string;
}

export interface Invoice {
  number: string;
  filename: string;
  url: string;
  isTraining: boolean;
  note: string;
}

export interface Order {
  number: string;
  paymentStatus: PaymentStatus;
  processedCount: number;
  totalCount: number;
  currency: string;
  totalKopecks: number;
  payer: Payer;
  invoice: Invoice;
  items: OrderItem[];
  processingNote: string;
}

export type OrderStatus =
  | "received"
  | "matching"
  | "proposal_ready"
  | "confirmed"
  | "preparing_shipment"
  | "shipped"
  | "cancelled";

export type PaymentStatus = "unpaid" | "partially_paid" | "paid";

/** Информация об оплате в снимке состояния. */
export interface PaymentInfo {
  status: PaymentStatus;
  /**
   * Оплаченная сумма в копейках. Присутствует только для синтетических
   * сценариев частичной/полной оплаты; в исходных данных оплат нет.
   */
  paidKopecks?: number;
}
