"use client";

import { useState } from "react";
import { Building2, ChevronDown } from "lucide-react";
import type { Payer } from "@/domain/order";
import { CopyButton } from "@/components/ui/CopyButton";

/**
 * Реквизиты плательщика. Основные поля видны всегда,
 * полный блок раскрывается по нажатию. Копирование — реальное,
 * с текстовым подтверждением в aria-live регионе.
 */
export function PayerDetails({ payer }: { payer: Payer }) {
  const [open, setOpen] = useState(false);
  const [copyAnnouncement, setCopyAnnouncement] = useState("");

  const requisitesText = [
    payer.name,
    `ИНН ${payer.inn}`,
    `КПП ${payer.kpp}`,
    payer.address,
    payer.email,
  ].join("\n");

  const rows: ReadonlyArray<{ label: string; value: string }> = [
    { label: "ИНН", value: payer.inn },
    { label: "КПП", value: payer.kpp },
    { label: "Адрес", value: payer.address },
    { label: "Email", value: payer.email },
  ];

  return (
    <div aria-live="polite">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-semibold text-ink">
            <Building2 className="h-5 w-5 text-ink-muted" aria-hidden="true" />
            {payer.name}
          </p>
          <p className="mt-1 text-sm text-ink-muted">Покупатель / плательщик</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center rounded-full border border-warning-border bg-warning-soft px-2.5 py-1 text-xs font-medium text-warning">
            Учебные данные
          </span>
          <CopyButton
            value={requisitesText}
            label="Копировать реквизиты"
            className="border border-line"
            variant="secondary"
            onCopied={() => setCopyAnnouncement("Реквизиты скопированы в буфер обмена")}
          />
        </div>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-ink-muted">
        {payer.note} Счёт не предназначен для оплаты.
      </p>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="payer-details-full"
        className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-accent hover:text-blue-700"
      >
        {open ? "Скрыть реквизиты" : "Показать все реквизиты"}
        <ChevronDown
          className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <dl
          id="payer-details-full"
          className="animate-reveal grid gap-x-8 gap-y-3 rounded-lg bg-slate-50 p-4 sm:grid-cols-2"
        >
          {rows.map((row) => (
            <div key={row.label} className="min-w-0">
              <dt className="text-xs uppercase tracking-wide text-ink-muted">
                {row.label}
              </dt>
              <dd className="mt-0.5 flex min-w-0 items-baseline justify-between gap-2 text-sm font-medium text-ink">
                <span className="break-words tnum">{row.value}</span>
                <CopyButton
                  value={row.value}
                  label={`Копировать ${row.label.toLowerCase()}`}
                  onCopied={(message) => setCopyAnnouncement(message)}
                />
              </dd>
            </div>
          ))}
        </dl>
      ) : null}

      {/* Экранное объявление для скринридеров */}
      <p className="sr-only" role="status">
        {copyAnnouncement}
      </p>
    </div>
  );
}
