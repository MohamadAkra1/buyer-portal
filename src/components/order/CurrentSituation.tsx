import { ArrowRight, Info } from "lucide-react";
import type { OrderStatus } from "@/domain/order";
import { ORDER_STATUSES } from "@/domain/status";
import type { Scenario } from "@/data/scenarios";
import { getMatchedCount, getPendingCount } from "@/domain/money";

/**
 * Главный информирующий блок: что происходит и что дальше.
 * Текст всегда строится из данных сценария, а не хардкодится.
 */
export function CurrentSituation({
  status,
  matched,
  total,
  pendingCount,
  scenario,
  onSimulateConfirm,
}: {
  status: OrderStatus;
  matched: number;
  total: number;
  pendingCount: number;
  scenario: Scenario;
  /** Демо-симуляция согласования: переключает на снимок «Заказ подтверждён». */
  onSimulateConfirm?: () => void;
}) {
  const info = ORDER_STATUSES[status];
  const pendingItems = scenario.items.filter((i) => i.status === "pending");
  const pendingNames = pendingItems
    .slice(0, 3)
    .map((i) => `«${i.clientName}»`)
    .join(", ");

  // Ситуационное описание подбора — только пока идёт подбор.
  let situationText: string | null = null;
  if (status === "received") {
    situationText = `Мы получили вашу заявку на ${total} позиций и передали её на обработку.`;
  } else if (status === "matching" && pendingCount > 0 && matched > 0) {
    situationText = `Уже подобрано ${matched} из ${total} позиций. ${
      pendingCount === 1
        ? `Уточняем наличие и стоимость оставшейся позиции${scenario.synthetic ? "" : `: ${pendingNames}`}.`
        : `Уточняем наличие и стоимость ${pendingCount} оставшихся позиций.`
    } Пока никаких действий от вас не требуется.`;
  } else if (status === "matching" && matched === 0) {
    situationText = `Начали подбор товаров по ${total} позициям. Пока никаких действий от вас не требуется.`;
  }

  const showInvoiceHint = status === "proposal_ready" || status === "confirmed";

  return (
    <div className="rounded-xl border border-accent-border bg-accent-soft p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
        <div className="min-w-0 space-y-2.5">
          <p className="font-medium text-ink">
            {status === "cancelled"
              ? "Обработка заявки прекращена."
              : (situationText ?? info.description)}
          </p>
          <p className="flex items-start gap-1.5 text-sm text-ink-soft">
            <ArrowRight
              className="mt-0.5 h-4 w-4 shrink-0 text-accent"
              aria-hidden="true"
            />
            <span>
              <span className="font-medium text-ink">Что дальше: </span>
              {info.nextAction}
              {info.customerActionRequired ? (
                <span className="font-medium text-warning"> Требуется ваше действие.</span>
              ) : null}
            </span>
          </p>
          {showInvoiceHint ? (
            <p className="text-sm text-ink-muted">
              Счёт можно скачать в блоке «Счёт» ниже. Учебный счёт не предназначен для
              оплаты.
            </p>
          ) : null}

          {status === "proposal_ready" && onSimulateConfirm ? (
            <div className="rounded-lg border border-line bg-white/70 p-3">
              <p className="text-sm text-ink">
                Проверьте состав предложения и стоимость. В демо-прототипе согласование —
                симуляция: данные никуда не отправляются, интерфейс переключается на
                следующий сценарий.
              </p>
              <button
                type="button"
                onClick={onSimulateConfirm}
                className="mt-2.5 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700"
              >
                Согласовать предложение (демо-симуляция)
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export { getMatchedCount, getPendingCount };
