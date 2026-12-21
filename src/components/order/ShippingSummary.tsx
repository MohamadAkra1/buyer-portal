import { CalendarClock } from "lucide-react";
import type { OrderItem } from "@/domain/order";

/**
 * Компактное резюме сроков отгрузки: группировка по срокам,
 * количество позиций в каждой группе. Строится из данных, без хардкода.
 */
export function ShippingSummary({ items }: { items: readonly OrderItem[] }) {
  const groups = new Map<string, number>();
  for (const item of items) {
    const key = item.shippingEta ?? "Уточняется";
    groups.set(key, (groups.get(key) ?? 0) + 1);
  }

  const entries = [...groups.entries()].sort((a, b) => b[1] - a[1]);

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-ink-soft">
      <span className="inline-flex items-center gap-1.5 font-medium text-ink">
        <CalendarClock className="h-4 w-4 text-ink-muted" aria-hidden="true" />
        Сроки отгрузки
      </span>
      {entries.map(([eta, count]) => (
        <span key={eta} className="tnum">
          {count} {pluralPositions(count)} — {eta.toLowerCase()}
        </span>
      ))}
    </div>
  );
}

function pluralPositions(count: number): string {
  if (count % 10 === 1 && count % 100 !== 11) return "позиция";
  if ([2, 3, 4].includes(count % 10) && ![12, 13, 14].includes(count % 100))
    return "позиции";
  return "позиций";
}
