"use client";

import { useMemo, useState } from "react";
import { Search, X, PackageSearch, ListFilter } from "lucide-react";
import type { OrderItem } from "@/domain/order";
import {
  filterItems,
  isQueryActive,
  type ItemsQuery,
  type MatchFilter,
  DEFAULT_QUERY,
  FILTER_LABELS,
} from "@/domain/filtering";
import { formatMoney } from "@/domain/money";
import { Badge } from "@/components/ui/Badge";

/** Отдельная товарная строка: исходная позиция + предложение поставщика. */
function ItemRow({ item }: { item: OrderItem }) {
  const pending = item.status === "pending";
  return (
    <tr className={pending ? "bg-warning-soft/50" : undefined}>
      <td className="px-4 py-3 align-top text-sm text-ink-muted tnum">{item.id}</td>
      <td className="min-w-72 px-4 py-3 align-top">
        <div className="space-y-1.5">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
              Ваша позиция
            </p>
            <p className="text-sm font-medium text-ink">{item.clientName}</p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
              Предложенный товар
            </p>
            {pending ? (
              <p className="flex items-center gap-1.5 text-sm text-warning">
                <PackageSearch className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Подбираем подходящий товар
              </p>
            ) : (
              <p className="text-sm text-ink-soft">{item.supplierName}</p>
            )}
            {item.supplierSku ? (
              <p className="mt-0.5 text-xs text-ink-muted tnum">
                Артикул: {item.supplierSku}
              </p>
            ) : null}
          </div>
        </div>
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-right align-top text-sm text-ink tnum">
        {item.quantity}&nbsp;{item.unit}
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-right align-top text-sm tnum">
        {item.unitPriceKopecks === null ? (
          <span className="text-warning">Уточняется</span>
        ) : (
          formatMoney(item.unitPriceKopecks)
        )}
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-right align-top text-sm font-semibold tnum">
        {item.lineTotalKopecks === null ? (
          <span className="font-normal text-warning">Не рассчитана</span>
        ) : (
          formatMoney(item.lineTotalKopecks)
        )}
      </td>
      <td className="px-4 py-3 align-top text-sm text-ink-soft">
        {item.shippingEta ?? <span className="text-warning">Уточняется</span>}
      </td>
      <td className="whitespace-nowrap px-4 py-3 align-top">
        <Badge tone={pending ? "warning" : "success"}>
          {pending ? "Ожидает подбора" : "Подобрано"}
        </Badge>
      </td>
    </tr>
  );
}

/** Мобильная карточка позиции (вместо таблицы на узких экранах). */
function ItemCard({ item }: { item: OrderItem }) {
  const pending = item.status === "pending";
  return (
    <li
      className={`rounded-lg border p-4 ${pending ? "border-warning-border bg-warning-soft/50" : "border-line bg-surface"}`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium text-ink-muted tnum">№ {item.id}</p>
        <Badge tone={pending ? "warning" : "success"}>
          {pending ? "Ожидает подбора" : "Подобрано"}
        </Badge>
      </div>
      <div className="mt-2 space-y-2">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
            Ваша позиция
          </p>
          <p className="text-sm font-medium text-ink">{item.clientName}</p>
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
            Предложенный товар
          </p>
          {pending ? (
            <p className="flex items-start gap-1.5 text-sm text-warning">
              <PackageSearch className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Подбираем подходящий товар
            </p>
          ) : (
            <p className="text-sm text-ink-soft">{item.supplierName}</p>
          )}
          {item.supplierSku ? (
            <p className="mt-0.5 text-xs text-ink-muted tnum">
              Артикул: {item.supplierSku}
            </p>
          ) : null}
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-line pt-3 text-sm">
          <div>
            <dt className="text-xs text-ink-muted">Количество</dt>
            <dd className="font-medium text-ink tnum">
              {item.quantity}&nbsp;{item.unit}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink-muted">Цена за единицу</dt>
            <dd className="font-medium text-ink tnum">
              {item.unitPriceKopecks === null ? (
                <span className="font-normal text-warning">Уточняется</span>
              ) : (
                formatMoney(item.unitPriceKopecks)
              )}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink-muted">Сумма</dt>
            <dd className="font-semibold text-ink tnum">
              {item.lineTotalKopecks === null ? (
                <span className="font-normal text-warning">Не рассчитана</span>
              ) : (
                formatMoney(item.lineTotalKopecks)
              )}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink-muted">Срок отгрузки</dt>
            <dd className="font-medium text-ink-soft">
              {item.shippingEta ?? <span className="text-warning">Уточняется</span>}
            </dd>
          </div>
        </dl>
      </div>
    </li>
  );
}

export function ItemsTable({
  items,
  onQueryChange,
}: {
  items: readonly OrderItem[];
  onQueryChange?: (active: boolean) => void;
}) {
  const [query, setQuery] = useState<ItemsQuery>(DEFAULT_QUERY);
  const visibleItems = useMemo(() => filterItems(items, query), [items, query]);
  const active = isQueryActive(query);

  // Оповещение об изменении фильтрации для скринридеров.
  const filterAnnouncement = active
    ? `Показаны ${visibleItems.length} из ${items.length} позиций.`
    : `Показаны все позиции: ${items.length}.`;

  function update(next: Partial<ItemsQuery>) {
    const merged = { ...query, ...next };
    setQuery(merged);
    onQueryChange?.(isQueryActive(merged));
  }

  return (
    <div>
      {/* Поиск и фильтры */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm grow sm:grow-0">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query.search}
            onChange={(event) => update({ search: event.target.value })}
            placeholder="Поиск: название или артикул"
            aria-label="Поиск по товарным позициям"
            className="min-h-11 w-full rounded-lg border border-line bg-white pl-9 pr-9 text-sm text-ink placeholder:text-ink-muted shadow-sm focus:border-accent"
          />
          {query.search !== "" ? (
            <button
              type="button"
              onClick={() => update({ search: "" })}
              aria-label="Очистить поиск"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-ink-muted hover:bg-slate-100 hover:text-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto py-1">
          <ListFilter className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
          <span className="sr-only">Фильтр по статусу подбора</span>
          {(["all", "matched", "pending"] as MatchFilter[]).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => update({ filter: value })}
              aria-pressed={query.filter === value}
              className={`min-h-9 shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                query.filter === value
                  ? "border-accent bg-accent text-white"
                  : "border-line bg-white text-ink-soft hover:bg-slate-50"
              }`}
            >
              {FILTER_LABELS[value]}
            </button>
          ))}
        </div>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {filterAnnouncement}
      </p>

      {/* Общая стоимость заявки не зависит от фильтров — подпись при активном поиске */}
      {active ? (
        <p className="mt-3 text-xs text-ink-muted">
          Показаны отфильтрованные позиции. Полная стоимость заявки указана в блоке «Итог» и
          от фильтров не зависит.
        </p>
      ) : null}

      {/* Desktop-таблица */}
      <div className="mt-4 hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-line text-xs uppercase tracking-wide text-ink-muted">
              <th scope="col" className="px-4 py-3 font-medium">
                №
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Позиция заявки / Предложенный товар
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Кол-во
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Цена за ед.
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Сумма
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Срок отгрузки
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Статус
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {visibleItems.map((item) => (
              <ItemRow key={item.id} item={item} />
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile-карточки */}
      <ul aria-label="Товарные позиции" className="mt-4 space-y-3 md:hidden">
        {visibleItems.map((item) => (
          <ItemCard key={item.id} item={item} />
        ))}
      </ul>

      {/* Пустой результат */}
      {visibleItems.length === 0 ? (
        <div className="mt-4 rounded-lg border border-dashed border-line bg-slate-50 p-8 text-center">
          <p className="font-medium text-ink">Ничего не найдено</p>
          <p className="mt-1 text-sm text-ink-muted">
            Попробуйте изменить поисковый запрос или сбросить фильтры.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery(DEFAULT_QUERY);
              onQueryChange?.(false);
            }}
            className="mt-3 inline-flex min-h-11 items-center rounded-lg border border-line bg-white px-4 py-2 text-sm font-medium text-accent shadow-sm hover:bg-accent-soft"
          >
            Сбросить фильтры
          </button>
        </div>
      ) : null}
    </div>
  );
}
