import { Download, FileText, FlaskConical, ExternalLink } from "lucide-react";
import type { Invoice } from "@/domain/order";
import { LinkButton } from "@/components/ui/Button";
import { assetUrl, INVOICE_PDF_PATH } from "@/lib/assets";
import type { InvoiceAvailability } from "@/data/scenarios";

/**
 * Блок скачивания счёта. Оригинальный учебный PDF отдаётся как есть.
 * Для синтетических сценариев PDF доступен как «исходный учебный счёт»
 * с явным пояснением, либо не показан, если счёт ещё не выписывался.
 */
export function InvoiceCard({
  invoice,
  availability,
  syntheticItems,
}: {
  invoice: Invoice;
  availability: InvoiceAvailability;
  /** Есть ли в снимке синтетические позиции. */
  syntheticItems: boolean;
}) {
  const pdfHref = assetUrl(invoice.url || INVOICE_PDF_PATH);

  if (availability === "not-issued") {
    return (
      <div className="flex items-start gap-3 rounded-lg border border-line bg-slate-50 p-4">
        <FileText className="mt-0.5 h-5 w-5 shrink-0 text-ink-muted" aria-hidden="true" />
        <div>
          <p className="font-medium text-ink">Счёт ещё не выписан</p>
          <p className="mt-0.5 text-sm text-ink-soft">
            Счёт формируется после завершения подбора и подготовки предложения.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-start gap-3">
        <FileText className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
        <div className="min-w-0">
          <p className="font-semibold text-ink">Учебный счёт {invoice.number}</p>
          <p className="mt-0.5 text-sm text-ink-soft">
            PDF · {invoice.filename}. Учебный документ, не предназначен для оплаты.
          </p>
        </div>
      </div>

      {availability === "reference-only" ? (
        <p className="flex items-start gap-2 rounded-lg border border-warning-border bg-warning-soft p-3 text-sm text-warning">
          <FlaskConical className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            В этом демо-сценарии состав заявки отличается от исходных данных
            {syntheticItems ? " (есть синтетические позиции)" : ""}, поэтому скачивается
            исходный учебный счёт DEMO-853933 на 131 786 ₽ из предоставленных материалов.
            Новая версия счёта по этому сценарию не создавалась.
          </span>
        </p>
      ) : (
        <p className="text-sm text-ink-muted">
          Счёт соответствует исходным учебным данным: 10 позиций, итог 131 786 ₽ по 9
          оценённым позициям.
        </p>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <LinkButton href={pdfHref} download={invoice.filename} className="sm:min-w-56">
          <Download className="h-5 w-5" aria-hidden="true" />
          Скачать счёт PDF
        </LinkButton>
        <LinkButton
          href={pdfHref}
          target="_blank"
          rel="noopener noreferrer"
          variant="secondary"
        >
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
          Открыть PDF
        </LinkButton>
      </div>
    </div>
  );
}
