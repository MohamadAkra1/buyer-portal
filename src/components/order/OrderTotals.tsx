import { AlertTriangle, Sigma } from "lucide-react";
import type { OrderItem } from "@/domain/order";
import {
  calculatePricedSubtotal,
  formatMoney,
  getMatchedCount,
  getPendingCount,
  getTotalUnits,
} from "@/domain/money";

/**
 * Итоговый блок. Все значения вычисляются из данных.
 * «Предварительная стоимость» — пока есть позиции без цены.
 */
export function OrderTotals({ items }: { items: readonly OrderItem[] }) {
  const pricedSubtotal = calculatePricedSubtotal(items);
  const matched = getMatchedCount(items);
  const pending = getPendingCount(items);
  const totalUnits = getTotalUnits(items);
  const isPreliminary = pending > 0;

  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between gap-4">
        <span className="inline-flex items-center gap-2 text-sm font-medium text-ink-soft">
          <Sigma className="h-4 w-4 text-ink-muted" aria-hidden="true" />
          {isPreliminary ? "Предварительная стоимость" : "Стоимость предложения"}
        </span>
        <span className="text-2xl font-bold tracking-tight text-ink tnum sm:text-3xl">
          {formatMoney(pricedSubtotal)}
        </span>
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-xs text-ink-muted">Позиций в заявке</dt>
          <dd className="font-medium text-ink tnum">{items.length}</dd>
        </div>
        <div>
          <dt className="text-xs text-ink-muted">Подобрано</dt>
          <dd className="font-medium text-ink tnum">{matched}</dd>
        </div>
        <div>
          <dt className="text-xs text-ink-muted">Ожидает подбора</dt>
          <dd className="font-medium text-ink tnum">{pending}</dd>
        </div>
        <div>
          <dt className="text-xs text-ink-muted">Единиц товара</dt>
          <dd className="font-medium text-ink tnum">{totalUnits}</dd>
        </div>
      </dl>

      {isPreliminary ? (
        <p className="flex items-start gap-2 rounded-lg border border-warning-border bg-warning-soft p-3 text-sm text-warning">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Стоимость рассчитана по {matched} из {items.length} позиций.{" "}
            {pending === 1
              ? "Одна позиция ожидает подбора — итоговая стоимость может измениться после уточнения предложения."
              : `${pending} позиции ожидает подбора — итоговая стоимость может измениться.`}
          </span>
        </p>
      ) : (
        <p className="text-sm text-ink-muted">
          Стоимость рассчитана по всем позициям предложения.
        </p>
      )}
    </div>
  );
}
