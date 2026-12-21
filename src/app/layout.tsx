import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Заявка №853933 — Кабинет покупателя",
  description:
    "Учебный прототип кабинета покупателя: статус обработки заявки, подобранные товары, предварительная стоимость и скачивание счёта. Данные вымышленные.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
