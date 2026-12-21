"use client";

import { Check } from "lucide-react";
import type { OrderStatus } from "@/domain/order";
import { ORDER_FLOW, ORDER_STATUSES } from "@/domain/status";

/**
 * Stepper обработки заявки. Desktop — горизонтальная шкала,
 * mobile — компактная вертикальная. Отмена показывается отдельным блоком
 * вместо цепочки.
 */
export function StatusStepper({ status }: { status: OrderStatus }) {
  if (status === "cancelled") {
    return (
      <div className="flex items-start gap-3 rounded-lg border border-danger-border bg-danger-soft p-4">
        <span
          className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-danger text-danger"
          aria-hidden="true"
        >
          <Check className="h-3.5 w-3.5" />
        </span>
        <div>
          <p className="font-medium text-danger">Заявка отменена</p>
          <p className="mt-0.5 text-sm text-ink-soft">
            Обработка заявки прекращена. Дальнейшие этапы не выполняются.
          </p>
        </div>
      </div>
    );
  }

  const currentIndex = ORDER_FLOW.indexOf(status);

  return (
    <>
      {/* Desktop: горизонтальная шкала */}
      <ol className="hidden md:flex md:items-start" aria-label="Этапы обработки заявки">
        {ORDER_FLOW.map((step, index) => {
          const info = ORDER_STATUSES[step];
          const isDone = index < currentIndex;
          const isCurrent = index === currentIndex;
          const isFuture = index > currentIndex;
          return (
            <li
              key={step}
              aria-current={isCurrent ? "step" : undefined}
              className={`relative flex flex-1 flex-col gap-2 ${index > 0 ? "pl-6" : ""}`}
            >
              {index > 0 ? (
                <span
                  aria-hidden="true"
                  className={`absolute left-0 top-3.5 h-0.5 w-6 ${isDone || isCurrent ? "bg-accent" : "bg-line"}`}
                />
              ) : null}
              <span
                aria-hidden="true"
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold ${
                  isDone
                    ? "border-success bg-success text-white"
                    : isCurrent
                      ? "border-accent bg-accent-soft text-accent"
                      : "border-line bg-white text-ink-muted"
                }`}
              >
                {isDone ? <Check className="h-3.5 w-3.5" /> : index + 1}
              </span>
              <div>
                <p
                  className={`text-sm font-medium leading-snug ${
                    isCurrent ? "text-accent" : isFuture ? "text-ink-muted" : "text-ink"
                  }`}
                >
                  {info.label}
                  <span className="sr-only">
                    {isDone
                      ? " — этап завершён"
                      : isCurrent
                        ? " — текущий этап"
                        : " — будущий этап"}
                  </span>
                </p>
                {isCurrent ? (
                  <p className="mt-1 hidden max-w-56 text-xs leading-relaxed text-ink-muted xl:block">
                    {info.description}
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>

      {/* Mobile: компактная вертикальная шкала */}
      <ol className="space-y-0 md:hidden" aria-label="Этапы обработки заявки">
        {ORDER_FLOW.map((step, index) => {
          const info = ORDER_STATUSES[step];
          const isDone = index < currentIndex;
          const isCurrent = index === currentIndex;
          const isFuture = index > currentIndex;
          if (isFuture) return null;
          return (
            <li
              key={step}
              aria-current={isCurrent ? "step" : undefined}
              className="relative flex gap-3 pb-4 last:pb-0"
            >
              {index < currentIndex ? (
                <span
                  aria-hidden="true"
                  className="absolute left-3.5 top-7 h-[calc(100%-1.25rem)] w-0.5 bg-success"
                />
              ) : null}
              <span
                aria-hidden="true"
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold ${
                  isDone
                    ? "border-success bg-success text-white"
                    : "border-accent bg-accent-soft text-accent"
                }`}
              >
                {isDone ? <Check className="h-3.5 w-3.5" /> : index + 1}
              </span>
              <div className="pt-0.5">
                <p
                  className={`text-sm font-medium ${isCurrent ? "text-accent" : "text-ink"}`}
                >
                  {info.label}
                  <span className="sr-only">
                    {isDone ? " — этап завершён" : " — текущий этап"}
                  </span>
                </p>
                {isCurrent ? (
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                    {info.description}
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
}
