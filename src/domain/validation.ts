import { z } from "zod";
import type { Order, OrderItem } from "./order";

/**
 * Валидация входных данных. Схемы строгие: null для отсутствующих значений
 * обязателен, silent-приведения к нулю исключены.
 */

const nullableString = z.string().min(1).nullable();

export const orderItemSchema = z.object({
  id: z.number().int().positive(),
  clientName: z.string().min(1),
  supplierName: nullableString,
  supplierSku: nullableString,
  quantity: z.number().int().positive(),
  unit: z.string().min(1),
  unitPriceKopecks: z.number().int().nonnegative().nullable(),
  lineTotalKopecks: z.number().int().nonnegative().nullable(),
  shippingEta: nullableString,
  status: z.enum(["matched", "pending"]),
});

export const orderSchema = z
  .object({
    number: z.string().regex(/^\d+$/, "Номер заявки — цифры"),
    paymentStatus: z.enum(["unpaid", "partially_paid", "paid"]),
    processedCount: z.number().int().nonnegative(),
    totalCount: z.number().int().positive(),
    currency: z.literal("RUB"),
    totalKopecks: z.number().int().nonnegative(),
    payer: z.object({
      name: z.string().min(1),
      inn: z.string().min(1),
      kpp: z.string().min(1),
      address: z.string().min(1),
      email: z.string().email(),
      isFictional: z.boolean(),
      note: z.string().min(1),
    }),
    invoice: z.object({
      number: z.string().min(1),
      filename: z.string().min(1),
      url: z.string().min(1),
      isTraining: z.boolean(),
      note: z.string().min(1),
    }),
    items: z.array(orderItemSchema).min(1),
    processingNote: z.string().min(1),
  })
  .superRefine((order, ctx) => {
    if (order.processedCount !== order.items.filter((i) => i.status === "matched").length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "processedCount не совпадает с числом позиций matched",
        path: ["processedCount"],
      });
    }
    if (order.totalCount !== order.items.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "totalCount не совпадает с числом позиций",
        path: ["totalCount"],
      });
    }
    for (const item of order.items) {
      // Согласованность статуса и данных: pending-позиция не может иметь цену.
      if (item.status === "pending") {
        if (
          item.supplierName !== null ||
          item.supplierSku !== null ||
          item.unitPriceKopecks !== null ||
          item.lineTotalKopecks !== null
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Позиция ${item.id}: pending, но содержит данные предложения`,
            path: ["items"],
          });
        }
      }
      if (item.status === "matched" && item.lineTotalKopecks !== null) {
        if (item.unitPriceKopecks === null) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Позиция ${item.id}: есть сумма, но нет цены за единицу`,
            path: ["items"],
          });
        } else if (item.quantity * item.unitPriceKopecks !== item.lineTotalKopecks) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Позиция ${item.id}: сумма не равна количеству × цене`,
            path: ["items"],
          });
        }
      }
    }
  });

export function validateOrder(raw: unknown): Order {
  const parsed = orderSchema.safeParse(raw);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Данные заявки не прошли валидацию: ${details}`);
  }
  return parsed.data as Order;
}

export function validateOrderItem(raw: unknown): OrderItem {
  return orderItemSchema.parse(raw) as OrderItem;
}
