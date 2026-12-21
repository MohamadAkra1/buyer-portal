import type { OrderItem, ItemMatchStatus } from "./order";

export type MatchFilter = "all" | ItemMatchStatus;

export interface ItemsQuery {
  search: string;
  filter: MatchFilter;
}

export const DEFAULT_QUERY: ItemsQuery = { search: "", filter: "all" };

export const FILTER_LABELS: Record<MatchFilter, string> = {
  all: "Все позиции",
  matched: "Подобрано",
  pending: "Ожидает подбора",
};

function normalize(value: string): string {
  return value.toLowerCase().replaceAll("ё", "е");
}

/**
 * Поиск без учёта регистра (и буквы ё/е) по исходному названию,
 * предложенному товару и артикулу + фильтр по статусу подбора.
 */
export function filterItems(items: readonly OrderItem[], query: ItemsQuery): OrderItem[] {
  const search = normalize(query.search.trim());
  return items.filter((item) => {
    if (query.filter !== "all" && item.status !== query.filter) {
      return false;
    }
    if (search === "") return true;
    const haystacks = [item.clientName, item.supplierName ?? "", item.supplierSku ?? ""];
    return haystacks.some((value) => normalize(value).includes(search));
  });
}

export function isQueryActive(query: ItemsQuery): boolean {
  return query.search.trim() !== "" || query.filter !== "all";
}
