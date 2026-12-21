"use client";

import { FlaskConical, RotateCcw } from "lucide-react";
import { SCENARIOS, DEFAULT_SCENARIO_ID, type Scenario } from "@/data/scenarios";
import { buttonClassName } from "@/components/ui/Button";

/**
 * Демонстрационный переключатель сценариев. Визуально отделён от
 * клиентского интерфейса: сиреневая рамка, маркировка «Демо».
 * Каждый сценарий — отдельный снимок состояния (не бизнес-переход).
 */
export function ScenarioSwitcher({
  activeId,
  onSelect,
  onReset,
}: {
  activeId: string;
  onSelect: (id: string) => void;
  onReset: () => void;
}) {
  const isOriginal = activeId === DEFAULT_SCENARIO_ID;

  return (
    <div className="rounded-xl border-2 border-dashed border-violet-300 bg-violet-50/60 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <FlaskConical className="h-5 w-5 shrink-0 text-violet-600" aria-hidden="true" />
        <p className="grow font-medium text-violet-900">
          Демо-сценарий
          <span className="ml-2 rounded-full bg-violet-600 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-white">
            Демонстрационный режим
          </span>
        </p>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-violet-800">
        Сценарий — это снимок состояния заявки в другой момент времени. Это не реальные
        переходы: прототип статический и события backend не отправляет.
      </p>

      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Демо-сценарии">
        {SCENARIOS.map((scenario) => (
          <ScenarioChip
            key={scenario.id}
            scenario={scenario}
            active={scenario.id === activeId}
            onSelect={onSelect}
          />
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-violet-800" aria-live="polite">
          {isOriginal
            ? "Активны исходные учебные данные работодателя."
            : "Показаны синтетические демонстрационные данные (не предоставлялись работодателем)."}
        </p>
        <button
          type="button"
          onClick={onReset}
          disabled={isOriginal}
          className={buttonClassName({
            variant: "secondary",
            size: "sm",
            className: "!border-violet-300 !bg-white !text-violet-800 hover:!bg-violet-100",
          })}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Вернуться к исходным данным
        </button>
      </div>
    </div>
  );
}

function ScenarioChip({
  scenario,
  active,
  onSelect,
}: {
  scenario: Scenario;
  active: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(scenario.id)}
      aria-pressed={active}
      className={`min-h-9 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
        active
          ? "border-violet-600 bg-violet-600 text-white"
          : "border-violet-300 bg-white text-violet-800 hover:bg-violet-100"
      }`}
    >
      {scenario.label}
      {scenario.synthetic ? (
        <span
          className={`ml-1.5 text-xs font-semibold uppercase ${active ? "text-violet-100" : "text-violet-700"}`}
          title="Сценарий содержит синтетические данные"
        >
          синт.
        </span>
      ) : null}
    </button>
  );
}
