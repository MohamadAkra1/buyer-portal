import { FlaskConical, Package } from "lucide-react";

/**
 * Компактная верхняя панель: название продукта, контекст заявки,
 * маркировка демонстрационного режима.
 */
export function TopBar() {
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
        <span className="flex items-center gap-2 font-bold tracking-tight text-ink">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white">
            <Package className="h-5 w-5" aria-hidden="true" />
          </span>
          Кабинет покупателя
        </span>
        <span className="hidden text-sm text-ink-muted sm:inline" aria-hidden="true">
          /
        </span>
        <span className="text-sm text-ink-soft">
          Заявка №853933 · ООО Учебный покупатель
        </span>
        <span className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-warning-border bg-warning-soft px-3 py-1 text-xs font-medium text-warning">
          <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
          Демонстрационный режим. Учебные данные
        </span>
      </div>
    </header>
  );
}
