"use client";

import { useEffect, useState } from "react";
import { TopBar } from "@/components/layout/TopBar";
import { OrderHeader } from "@/components/order/OrderHeader";
import { CurrentSituation } from "@/components/order/CurrentSituation";
import { StatusStepper } from "@/components/order/StatusStepper";
import { PayerDetails } from "@/components/order/PayerDetails";
import { OrderTotals } from "@/components/order/OrderTotals";
import { ShippingSummary } from "@/components/order/ShippingSummary";
import { ItemsTable } from "@/components/products/ItemsTable";
import { InvoiceCard } from "@/components/invoice/InvoiceCard";
import { ScenarioSwitcher } from "@/components/demo/ScenarioSwitcher";
import { useScenario } from "@/hooks/useScenario";
import { ORIGINAL_ORDER } from "@/data/scenarios";
import { getMatchedCount, getPendingCount, calculatePricedSubtotal } from "@/domain/money";
import { Card, CardHeader } from "@/components/ui/Card";
import { FlaskConical } from "lucide-react";

export function OrderPageView() {
  const { scenario, scenarioId, isDefault, selectScenario, resetScenario } = useScenario();

  const items = scenario.items;
  const matched = getMatchedCount(items);
  const pending = getPendingCount(items);
  const pricedSubtotal = calculatePricedSubtotal(items);

  // Смена сценария — важное событие для скринридеров.
  const [announcement, setAnnouncement] = useState("");
  useEffect(() => {
    setAnnouncement(
      `Сценарий изменён: ${scenario.label}. Статус обработки: обновлён, оплата: обновлена.`,
    );
  }, [scenario.label]);

  return (
    <div className="min-h-screen">
      <TopBar />

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
        {/* Заголовок заявки */}
        <Card className="p-4 sm:p-6" ariaLabel="Сводка по заявке">
          <OrderHeader
            orderNumber={ORIGINAL_ORDER.number}
            status={scenario.orderStatus}
            payment={scenario.payment}
            matched={matched}
            total={items.length}
            pricedSubtotal={pricedSubtotal}
            hasPending={pending > 0}
          />
          <div className="mt-5">
            <CurrentSituation
              status={scenario.orderStatus}
              matched={matched}
              total={items.length}
              pendingCount={pending}
              scenario={scenario}
              onSimulateConfirm={
                scenario.orderStatus === "proposal_ready"
                  ? () => selectScenario("confirmed")
                  : undefined
              }
            />
          </div>
        </Card>

        {/* Этапы обработки */}
        <Card ariaLabel="Этапы обработки заявки">
          <CardHeader
            icon={<FlaskConical className="hidden" aria-hidden="true" />}
            title="Этапы обработки заявки"
            meta="Обработка и оплата — независимые статусы"
          />
          <div className="px-4 py-5 sm:px-6">
            <StatusStepper status={scenario.orderStatus} />
          </div>
        </Card>

        {/* Товарные позиции */}
        <Card ariaLabel="Товарные позиции">
          <CardHeader
            title="Товарные позиции"
            meta={`${items.length} поз. · ${matched} подобрано`}
          />
          <div className="px-4 py-4 sm:px-6 sm:py-5">
            <ItemsTable items={items} />
            <div className="mt-5 border-t border-line pt-4">
              <ShippingSummary items={items} />
            </div>
          </div>
        </Card>

        {/* Итог */}
        <Card ariaLabel="Стоимость">
          <CardHeader title="Стоимость" />
          <div className="px-4 py-4 sm:px-6 sm:py-5">
            <OrderTotals items={items} />
          </div>
        </Card>

        {/* Счёт */}
        <Card ariaLabel="Счёт">
          <CardHeader title="Счёт" />
          <div className="px-4 py-4 sm:px-6 sm:py-5">
            <InvoiceCard
              invoice={ORIGINAL_ORDER.invoice}
              availability={scenario.invoiceAvailability}
              syntheticItems={scenario.synthetic}
            />
          </div>
        </Card>

        {/* Реквизиты */}
        <Card ariaLabel="Реквизиты покупателя">
          <CardHeader title="Реквизиты покупателя" />
          <div className="px-4 py-4 sm:px-6 sm:py-5">
            <PayerDetails payer={ORIGINAL_ORDER.payer} />
          </div>
        </Card>

        {/* Демо-переключатель — отделён визуально и по смыслу */}
        <div className="pt-1">
          <ScenarioSwitcher
            activeId={scenarioId}
            onSelect={selectScenario}
            onReset={resetScenario}
          />
        </div>

        <footer className="pb-6 pt-2 text-center text-xs leading-relaxed text-ink-muted">
          <p>
            Кабинет покупателя — учебный прототип для тестового задания. Все реквизиты,
            товары и счёт вымышленные.
          </p>
          <p className="mt-1">Учебные данные. Счёт не предназначен для оплаты.</p>
          {!isDefault && (
            <p className="mt-1 font-medium text-violet-700">
              Показан демо-сценарий «{scenario.label}». {scenario.note}
            </p>
          )}
        </footer>
      </main>

      {/* Экранное объявление о смене сценария */}
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
