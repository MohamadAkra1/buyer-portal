import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ORIGINAL_ORDER } from "@/data/scenarios";
import { INVOICE_SHA256 } from "@/lib/assets";

/** Минимальный CSV-парсер с поддержкой кавычек (данные — RFC 4180-подобные). */
function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i]!;
    if (inQuotes) {
      if (char === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      cells.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current);
  return cells;
}

const root = path.resolve(__dirname, "../..");
const csvRaw = readFileSync(path.join(root, "src/data/positions.csv"), "utf8")
  .replace(/^\uFEFF/, "")
  .trim();
const lines = csvRaw.split(/\r?\n/);
const header = parseCsvLine(lines[0]!);
const csvRows = lines.slice(1).map((line) => {
  const cells = parseCsvLine(line);
  return Object.fromEntries(header.map((key, i) => [key, cells[i] ?? ""]));
});

describe("сверка CSV ↔ JSON", () => {
  it("CSV содержит 10 строк и совпадает с JSON по всем полям", () => {
    expect(csvRows).toHaveLength(10);
    expect(ORIGINAL_ORDER.items).toHaveLength(10);

    for (const [index, row] of csvRows.entries()) {
      const item = ORIGINAL_ORDER.items[index]!;
      expect(Number(row.id)).toBe(item.id);
      expect(row.clientName).toBe(item.clientName);
      expect(row.supplierName || null).toBe(item.supplierName);
      expect(row.supplierSku || null).toBe(item.supplierSku);
      expect(Number(row.quantity)).toBe(item.quantity);
      expect(row.unit).toBe(item.unit);
      expect(row.unitPriceKopecks === "" ? null : Number(row.unitPriceKopecks)).toBe(
        item.unitPriceKopecks,
      );
      expect(row.lineTotalKopecks === "" ? null : Number(row.lineTotalKopecks)).toBe(
        item.lineTotalKopecks,
      );
      expect(row.shippingEta || null).toBe(item.shippingEta);
      expect(row.status).toBe(item.status);
    }
  });

  it("сумма lineTotalKopecks по CSV = 13 178 600", () => {
    const sum = csvRows.reduce(
      (acc, row) => acc + (row.lineTotalKopecks ? Number(row.lineTotalKopecks) : 0),
      0,
    );
    expect(sum).toBe(13178600);
  });
});

describe("оригинальный PDF", () => {
  const pdfPath = path.join(root, "public/materials/invoice-demo.pdf");
  const copyPath = path.join(root, "materials/invoice-demo.pdf");

  it("файл существует, это PDF, SHA-256 совпадает с эталоном", () => {
    const buffer = readFileSync(pdfPath);
    expect(buffer.subarray(0, 5).toString()).toBe("%PDF-");
    const hash = createHash("sha256").update(buffer).digest("hex");
    expect(hash).toBe(INVOICE_SHA256);
    expect(INVOICE_SHA256).toBe(
      "2ef1a0789df8505bd1e3615409a79b0af3f1978f07ba7931021730a383d8c7fd",
    );
  });

  it("копия в materials/ идентична публикуемому файлу", () => {
    const a = readFileSync(pdfPath);
    const b = readFileSync(copyPath);
    expect(createHash("sha256").update(a).digest("hex")).toBe(
      createHash("sha256").update(b).digest("hex"),
    );
    expect(a.length).toBeGreaterThan(0);
    expect(statSync(pdfPath).isFile()).toBe(true);
  });
});
