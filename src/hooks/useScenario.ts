"use client";

import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_SCENARIO_ID,
  getScenario,
  isKnownScenarioId,
  type Scenario,
} from "@/data/scenarios";

/**
 * Управление активным демо-сценарием.
 *
 * Сценарий хранится в URL (?scenario=...), а не в localStorage:
 * - прямые ссылки на состояние работают из коробки;
 * - при открытии основной ссылки всегда показывается исходный сценарий
 *   (предсказуемое поведение, требование ТЗ);
 * - неизвестный параметр безопасно игнорируется (fallback на исходный).
 */
export function useScenario(): {
  scenario: Scenario;
  scenarioId: string;
  isDefault: boolean;
  urlChanged: boolean;
  selectScenario: (id: string) => void;
  resetScenario: () => void;
} {
  const [scenarioId, setScenarioId] = useState<string>(DEFAULT_SCENARIO_ID);
  const [urlChanged, setUrlChanged] = useState(false);

  // Первичное чтение параметра — один раз при монтировании.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get("scenario");
    if (requested && isKnownScenarioId(requested) && requested !== DEFAULT_SCENARIO_ID) {
      setScenarioId(requested);
      setUrlChanged(true);
    } else if (requested && !isKnownScenarioId(requested)) {
      // Неизвестный сценарий: тихо убираем битый параметр.
      const url = new URL(window.location.href);
      url.searchParams.delete("scenario");
      window.history.replaceState(window.history.state, "", url);
    }
  }, []);

  const apply = useCallback((id: string, push: boolean) => {
    setScenarioId(id);
    const url = new URL(window.location.href);
    if (id === DEFAULT_SCENARIO_ID) {
      url.searchParams.delete("scenario");
    } else {
      url.searchParams.set("scenario", id);
    }
    if (push) {
      window.history.pushState(window.history.state, "", url);
    } else {
      window.history.replaceState(window.history.state, "", url);
    }
    setUrlChanged(id !== DEFAULT_SCENARIO_ID);
  }, []);

  const selectScenario = useCallback(
    (id: string) => {
      if (!isKnownScenarioId(id)) return;
      apply(id, true);
    },
    [apply],
  );

  const resetScenario = useCallback(() => {
    apply(DEFAULT_SCENARIO_ID, true);
  }, [apply]);

  return {
    scenario: getScenario(scenarioId),
    scenarioId,
    isDefault: scenarioId === DEFAULT_SCENARIO_ID,
    urlChanged,
    selectScenario,
    resetScenario,
  };
}
