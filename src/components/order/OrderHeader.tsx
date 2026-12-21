import { Banknote, CalendarClock, CircleAlert, PackageSearch } from "lucide-react";
import type { OrderStatus, PaymentInfo } from "@/domain/order";
import { PAYMENT_LABELS } from "@/domain/status";
import { Badge } from "@/components/ui/Badge";
import { formatMoney } from "@/domain/money";

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <Badge tone="accent">
      {status === "matching" ? (
        <PackageSearch className="h-3.5 w-3.5" aria-hidden="true" />
      ) : null}
      {status === "cancelled" ? (
        <CircleAlert className="h-3.5 w-3.5" aria-hidden="true" />
      ) : null}
      {status === "preparing_shipment" || status === "shipped" ? (
        <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
      ) : null}
      {statusLabel(status)}
    </Badge>
  );
}

function statusLabel(status: OrderStatus): string {
  switch (status) {
    case "received":
      return "Заявка получена";
    case "matching":
      return "Подбираем товары";
    case "proposal_ready":
      return "Предложение готово";
    case "confirmed":
      return "Заказ подтверждён";
    case "preparing_shipment":
      return "Готовим к отгрузке";
    case "shipped":
      return "Заказ отгружен";
    case "cancelled":
      return "Заявка отменена";
  }
}

export function PaymentStatusBadge({ payment }: { payment: PaymentInfo }) {
  const tone =
    payment.status === "paid"
      ? "success"
      : payment.status === "partially_paid"
        ? "warning"
        : "neutral";
  return (
    <Badge tone={tone}>
      <Banknote className="h-3.5 w-3.5" aria-hidden="true" />
      {PAYMENT_LABELS[payment.status]}
    </Badge>
  );
}

/** Заголовок заявки: номер, статус, оплата, прогресс подбора, стоимость. */
export function OrderHeader({
  orderNumber,
  status,
  payment,
  matched,
  total,
  pricedSubtotal,
  hasPending,
}: {
  orderNumber: string;
  status: OrderStatus;
  payment: PaymentInfo;
  matched: number;
  total: number;
  pricedSubtotal: number;
  hasPending: boolean;
}) {
  const progress = total === 0 ? 0 : Math.round((matched / total) * 100);
  const isCancelled = status === "cancelled";

  return (
    <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-start">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Заявка №{orderNumber}
          </h1>
          <OrderStatusBadge status={status} />
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-ink-soft">
          <span>
            Подобрано позиций:{" "}
            <span className="font-semibold text-ink tnum">
              {matched} из {total}
            </span>
          </span>
          <span aria-hidden="true" className="hidden text-line sm:inline">
            •
          </span>
          <PaymentStatusBadge payment={payment} />
        </div>
        {/* Прогресс подбора */}
        <div className="max-w-md">
          <div className="mb-1 flex justify-between text-xs">
            <span className="text-ink-muted">Прогресс подбора товаров</span>
            <span className="font-medium text-ink tnum">{progress}%</span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Прогресс подбора товаров"
            className="h-2 overflow-hidden rounded-full bg-slate-200"
          >
            <div
              className={`h-full rounded-full transition-[width] duration-500 ${isCancelled ? "bg-slate-400" : "bg-accent"}`}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Стоимость — заметный блок справа */}
      <div
        className={`rounded-xl border p-4 sm:min-w-64 ${
          isCancelled ? "border-line bg-slate-50" : "border-accent-border bg-accent-soft"
        }`}
      >
        <p className="text-sm font-medium text-ink-soft">
          {hasPending || status === "matching" || status === "received"
            ? "Предварительная стоимость"
            : "Стоимость предложения"}
        </p>
        <p className="mt-1 text-3xl font-bold tracking-tight text-ink tnum">
          {formatMoney(pricedSubtotal)}
        </p>
        <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">
          {hasPending
            ? `Рассчитано по ${matched} из ${total} позиций. ${total - matched === 1 ? "Одна позиция" : `${total - matched} позиции`} ожидает подбора — итоговая стоимость может измениться.`
            : `Рассчитано по всем ${total} позициям.`}
        </p>
      </div>
    </div>
  );
}
