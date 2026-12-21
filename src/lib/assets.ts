/**
 * Помощник для статических ресурсов с учётом base path (GitHub Pages).
 * NEXT_PUBLIC_BASE_PATH инлайнится на этапе сборки.
 */
export const BASE_PATH: string = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function assetUrl(path: string): string {
  return `${BASE_PATH}${path}`;
}

export const INVOICE_PDF_PATH = "/materials/invoice-demo.pdf";

/** SHA-256 оригинального учебного PDF, зафиксирован при подготовке данных. */
export const INVOICE_SHA256 =
  "2ef1a0789df8505bd1e3615409a79b0af3f1978f07ba7931021730a383d8c7fd";
