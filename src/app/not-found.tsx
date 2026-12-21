import Link from "next/link";
import { FileQuestion } from "lucide-react";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-4 px-6 text-center">
      <FileQuestion className="h-12 w-12 text-ink-muted" aria-hidden="true" />
      <h1 className="text-2xl font-semibold">Страница не найдена</h1>
      <p className="text-ink-soft">
        Такой страницы в кабинете покупателя нет. Откройте заявку по основной ссылке.
      </p>
      <Link
        href="/"
        className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-5 py-2.5 font-medium text-white transition-colors hover:bg-blue-700"
      >
        Перейти к заявке
      </Link>
    </main>
  );
}
