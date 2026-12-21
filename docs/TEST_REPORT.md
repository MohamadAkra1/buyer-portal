# Отчёт о тестировании

Фактические результаты проверок прототипа. Приведены только реально выполненные проверки и полученные значения; то, что не проверялось, перечислено в разделе «Ограничения проверок».

## 1. Условия

| Параметр      | Значение                                       |
| ------------- | ---------------------------------------------- |
| Дата проверок | 21 декабря 2026                                |
| ОС            | Kali GNU/Linux Rolling 2026.3                  |
| Node.js       | v22.22.3                                       |
| pnpm          | 10.33.0                                        |
| Next.js       | 15.5.31 (`output: "export"`)                   |
| React         | 19.1.0                                         |
| TypeScript    | 5.9.3 (strict, `noUncheckedIndexedAccess`)     |
| Zod           | 4.6.7                                          |
| Vitest        | 4.1.12                                         |
| Playwright    | 1.66.1                                         |
| Lighthouse    | 12.8.2 (mobile form factor)                    |
| Публичный URL | <https://mohamadakra1.github.io/buyer-portal/> |

## 2. Сводка

| Проверка                | Команда / инструмент                        | Результат                                                                                  |
| ----------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Форматирование          | `pnpm format:check`                         | PASS — все файлы соответствуют Prettier                                                    |
| Статический анализ      | `pnpm lint`                                 | PASS — 0 ошибок, 0 предупреждений                                                          |
| Типизация               | `pnpm typecheck`                            | PASS — 0 ошибок                                                                            |
| Unit + integration      | `pnpm test` (Vitest)                        | PASS — **59 / 59** в 4 файлах                                                              |
| Production build        | `pnpm build`                                | PASS — статический экспорт маршрутов `/`, `/_not-found`, `/icon.svg`; First Load JS 142 kB |
| E2E локально            | `npx playwright test` (Chromium + Firefox)  | PASS — **62 / 62** (31 тест × 2 браузера)                                                  |
| E2E в CI                | GitHub Actions, Chromium + Firefox + WebKit | PASS — **93 / 93** (31 × 3), 0 failed, 0 flaky; см. раздел 5                               |
| CI quality job          | GitHub Actions                              | PASS — см. раздел 5                                                                        |
| Deploy to GitHub Pages  | GitHub Actions                              | PASS — см. раздел 5                                                                        |
| Public smoke            | `node scripts/smoke-public.mjs`             | PASS — **31 / 31**                                                                         |
| Доступность             | axe-core (WCAG 2.0/2.1/2.2 A/AA)            | 0 нарушений serious/critical (original и proposal-ready)                                   |
| Аудит зависимостей      | `pnpm audit`                                | 0 уязвимостей (prod и dev)                                                                 |
| Поиск опасных паттернов | `git grep`                                  | `dangerouslySetInnerHTML` и `eval(` в `src/` не используются                               |
| Скриншоты               | `scripts/capture-screenshots.mjs`           | 15 PNG сняты с production-сборки                                                           |

## 3. Unit и integration (Vitest)

```text
✓ tests/unit/data.test.ts         (28 tests)
✓ tests/unit/domain.test.ts       (12 tests)
✓ tests/unit/csv.test.ts          (4 tests)
✓ tests/integration/render.test.tsx (15 tests)

Test Files  4 passed (4)
     Tests  59 passed (59)
```

Что покрыто:

- **Данные и контрольные значения** (`data.test.ts`): заявка №853933, покупатель ООО «Учебный покупатель» (ИНН `0000000000`, КПП `000000000`), 10 позиций, 9 `matched` и 1 `pending`, 106 единиц, сумма 13 178 600 копеек, каждая строка `quantity × unitPrice = lineTotal`, позиция №10 без цены/суммы/предложения, сроки отгрузки, SHA-256 PDF, все 8 сценариев, неизменяемость исходных данных после обхода сценариев, неизвестный сценарий → исходный.
- **Деньги** (`data.test.ts`): форматирование `Intl.NumberFormat` ru-RU RUB — `131 786 ₽`, `1 520,50 ₽`, `123 456 789 ₽`; отсутствие лишних нулей; целочисленная арифметика; отклонение дробных и отрицательных значений.
- **Статусы, оплата, фильтрация** (`domain.test.ts`): 7 статусов обработки, 3 статуса оплаты, `ORDER_FLOW`, допустимые и недопустимые переходы `canTransition` (включая запрет переходов из `shipped` и `cancelled`), независимость оплаты от обработки, `completedSteps`/`futureSteps`, поиск без учёта регистра и «ё/е», фильтры «Все / Подобрано / Ожидает подбора», пустой результат.
- **CSV и PDF** (`csv.test.ts`): построчная сверка `positions.csv` ↔ `order.json` по всем полям; сигнатура `%PDF-` и SHA-256 `2ef1a0789df8505bd1e3615409a79b0af3f1978f07ba7931021730a383d8c7fd`.
- **Integration** (`render.test.tsx`): рендер страницы, заголовок, статусы, 10 позиций, ожидающая позиция №10 («Ожидает подбора», «Подбираем подходящий товар», «Уточняется», «Не рассчитана», отсутствие «0 ₽»), итог и предупреждение, реквизиты и их раскрытие, ссылки на PDF с base path, переключение сценариев, сброс к исходным данным, сценарии `received` и `cancelled`, поиск/фильтры и пустое состояние.

## 4. E2E (Playwright)

Локальный запуск: Chromium + Firefox, production-сборка с `NEXT_PUBLIC_BASE_PATH=/buyer-portal`, сервер `scripts/serve-static.mjs`.

```text
62 passed (22.9s)
```

31 тест на браузер:

- `main.spec.ts` (6): основной сценарий (заявка, статусы, 9 из 10, 131 786 ₽, 10 строк, позиция №10, учебные данные); скачивание PDF кнопкой с проверкой имени файла и SHA-256; прямая ссылка на PDF (`200`, `application/pdf`, SHA-256); копирование реквизитов (реальное чтение буфера в Chromium; в Firefox — проверка изменения состояния кнопки, т.к. чтение буфера не разрешено); неизвестный сценарий; отсутствие ошибок в консоли.
- `scenarios.spec.ts` (12): все 8 снимков состояния (статус, оплата, позиции, итог, предупреждения, доступность/отсутствие счёта, синтетические пометки); возврат к исходным данным после обхода всех сценариев; прямые ссылки; кнопка «Согласовать предложение (демо-симуляция)» → `confirmed`; перезагрузка основной ссылки → исходный сценарий.
- `responsive.spec.ts` (10): 320×568, 360×640, 375×667, 390×844, 414×896, 768×1024, 1024×768, 1280×800, 1440×900, 1920×1080 — `scrollWidth <= clientWidth`, видимость ключевых данных и кнопки скачивания, отсутствие горизонтального переполнения.
- `a11y.spec.ts` (3): axe-core на исходной странице (теги WCAG 2.0/2.1/2.2 A/AA) — 0 нарушений уровня serious/critical; axe-core на `?scenario=proposal-ready` (WCAG 2.0/2.1 AA) — 0 нарушений serious/critical; клавиатурный `Tab` переводит фокус на интерактивный элемент.

> Найденный в CI дефект: в WebKit тест axe на сценарии «Предложение готово» падал из-за промежуточного цвета активной кнопки во время CSS-перехода `transition-colors` (контраст 4.18 при пороге 4.5). Исправлено: у кнопок сценариев убран переход цвета, активная пометка «синт.» переведена на `text-white` (контраст 5.7:1 на `violet-600`), а тест теперь дожидается `aria-pressed="true"` перед сканированием. После исправления — 0 нарушений даже при немедленном запуске axe (3 повторения подряд на исходной странице и `?scenario=proposal-ready`).

WebKit: локально не запускался (в окружении не хватает системных библиотек и нет прав на их установку); в CI workflow устанавливает Chromium, Firefox и WebKit с `--with-deps` и запускает все 31 тест в трёх браузерах.

## 5. GitHub Actions

Workflow: [`.github/workflows/ci.yml`](../.github/workflows/ci.yml), [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml).

| Workflow               | Run                                                                                    | Коммит    | Результат                                                                                                                                                                                                                                                             |
| ---------------------- | -------------------------------------------------------------------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CI                     | [`50771755940`](https://github.com/MohamadAkra1/buyer-portal/actions/runs/50771755940) | `399537e` | **success**: job «Lint, types, unit & integration tests, build» — success (format, lint, typecheck, Vitest 4 файла / 59 тестов, production build на Next.js 15.5.31); job «E2E (Chromium, Firefox, WebKit)» — **93 passed** (31 тест × 3 браузера), 0 failed, 0 flaky |
| Deploy to GitHub Pages | [`50771755805`](https://github.com/MohamadAkra1/buyer-portal/actions/runs/50771755805) | `399537e` | **success**: сборка с `NEXT_PUBLIC_BASE_PATH=/buyer-portal` и публикация на GitHub Pages                                                                                                                                                                              |

Хронология и честный результат:

- Первый запуск CI (`50769710244`, коммит `1dfd859`) — success: Chromium + Firefox + WebKit, 93 E2E-теста; job quality — success.
- После обновления зависимостей запуск `50770860783` (коммит `548e11d`) — **failure** в job E2E: в WebKit упал axe-тест сценария «Предложение готово» из-за контраста 4.18 у активной кнопки в момент CSS-перехода `transition-colors` (в Chromium тест был «flaky» и прошёл со второй попытки из-за гонки с анимацией). Дефект исправлен в коммите `33e3ac5`: переход цвета у кнопок сценариев убран, активная пометка «синт.» стала `text-white` (контраст 5.7:1), тест дожидается `aria-pressed="true"` перед axe. Публичный сценарий `?scenario=proposal-ready` дополнительно проверен axe на GitHub Pages — 0 нарушений.
- Повторный запуск CI (`50771755940`, коммит `399537e`) — **success**, 93 passed, 0 failed, 0 flaky.
- Деплой этого же коммита (`50771755805`) — success; smoke-тест публичного URL после деплоя — 31/31 PASS.

Скриншоты CI/логов не прикладываются в репозиторий; статусы доступны по ссылкам на запуски (репозиторий публичный).

## 6. Доступность

- Автоматический аудит axe-core 4.14.1: 0 нарушений уровня serious/critical на исходной странице и в сценарии «Предложение готово» (устойчивое состояние).
- Ручная проверка: клавиатурная навигация (`Tab`), видимый фокус, `aria-current="step"` на текущем этапе, `role="progressbar"`, `aria-live` для смены сценария/фильтра/копирования, `prefers-reduced-motion` в CSS, контраст текста (исправлен `ink.muted` на `#5D6B80`).
- Полное соответствие WCAG 2.2 AA не заявляется: аудит автоматизированный + проверка основных сценариев, без ручного тестирования со скринридерами и без аудита всех сценариев на всех viewport.

## 7. Lighthouse

Запуск против опубликованного URL (`https://mohamadakra1.github.io/buyer-portal/`), Lighthouse 12.8.2. Mobile — режим по умолчанию (Lighthouse применяет симуляцию медленной сети и CPU), Desktop — `--preset=desktop`:

| Категория / метрика             | Mobile (по умолчанию) | Desktop (`--preset=desktop`) |
| ------------------------------- | --------------------- | ---------------------------- |
| Performance                     | **98**                | **100**                      |
| Accessibility                   | **100**               | **100**                      |
| Best Practices                  | **100**               | **100**                      |
| SEO                             | **100**               | **100**                      |
| First Contentful Paint          | 1.0 s                 | 0.3 s                        |
| Largest Contentful Paint        | 1.9 s                 | 0.4 s                        |
| Total Blocking Time             | 130 ms                | 0 ms                         |
| Cumulative Layout Shift         | 0                     | 0                            |
| Speed Index                     | 1.0 s                 | 0.4 s                        |
| Time to Interactive             | 1.9 s                 | 0.4 s                        |
| Server response time (документ) | 120 ms                | 30 ms                        |
| Дата запуска (UTC)              | 2026-12-21T09:33:57Z  | 2026-12-21T09:34:14Z         |

Что осталось в разделе «Возможности» (не влияет на достигнутые оценки или является особенностью GitHub Pages):

- `uses-long-cache-ttl` — GitHub Pages отдаёт статику с коротким Cache-Control, управлять им нельзя.
- `unused-javascript`, `legacy-javascript` — следствие бандла Next.js/React (полифилы и общий runtime); для статического экспорта не критично.
- `render-blocking-resources` — один CSS-файл; на мобильном оценка Performance 98.

Замечание: INP и другие полевые метрики не измерялись — для них нужен реальный трафик пользователей (CrUX). Lighthouse даёт лабораторные оценки; значения могут меняться между запусками.

## 8. Публичная production-проверка (smoke)

Скрипт: `scripts/smoke-public.mjs`. Запуск против GitHub Pages:

```bash
BASE_URL=https://mohamadakra1.github.io/buyer-portal node scripts/smoke-public.mjs
```

Результат: **31 / 31 PASS** — главная страница `200` по HTTPS без авторизации; заявка №853933, «Подбираем товары», «Не оплачено», 9 из 10, 131 786 ₽, 10 строк, позиция №10 «Ожидает подбора» без «0 ₽», маркировка учебных данных; скачивание PDF кнопкой (`%PDF-`, имя `invoice-demo.pdf`, SHA-256 = оригинал); прямая ссылка на PDF (`200`, `application/pdf`, SHA-256 = оригинал); переключение на `preparing-shipment` (136 786 ₽, «Оплачено», параметр в URL); возврат к исходным данным; неизвестный сценарий не ломает страницу; нет ошибок консоли; viewport 320×568, 390×844, 768×1024 без горизонтального скролла и с видимой кнопкой скачивания; несуществующий путь отдаёт `404`.

Smoke выполнен на опубликованной версии кода (коммит `399537e`, workflow `Deploy to GitHub Pages` run `50771755805` — success): **31 / 31 PASS**, дата 2026-12-21. Ранее тот же smoke проходил 31/31 на коммите `548e11d` (deploy run `50770860705`). Дополнительно `curl` подтверждает `HTTP 200` для главной страницы и PDF (`application/pdf`).

## 9. Адаптивность

- Проверено 10 viewport от 320×568 до 1920×1080 в E2E: горизонтального переполнения нет, обязательные данные и действия доступны.
- Мобильные устройства проверены эмуляцией viewport в Chromium (не на физических устройствах).
- Скриншоты production-сборки: `desktop-1440-original.png`, `desktop-1920-original.png`, `tablet-768-original.png`, `mobile-390-original.png`, `mobile-320-original.png`, `mobile-390-proposal-ready.png`, `desktop-1440-proposal-ready.png`, `desktop-1440-paid-preparing.png`, `desktop-1440-shipped.png`, `desktop-1440-cancelled.png`, `detail-pending-item.png`, `detail-totals.png`, `detail-invoice.png`, `detail-requisites.png`, `detail-scenario-switcher.png` (все в `docs/screenshots/`).

## 10. Безопасность и зависимости

- `pnpm audit` (prod + dev): **0 уязвимостей** после обновления `next` 15.5.4 → 15.5.31, `zod` 3.25.76 → 4.6.7, `vitest` 3.2.7 → 4.1.12 и добавления pnpm-overrides `postcss` 8.5.35, `sharp` 0.35.6.
- В `src/` нет `dangerouslySetInnerHTML` и `eval(`; пользовательский ввод не вставляется как HTML.
- Секретов, токенов и переменных окружения с ключами в репозитории нет; единственная переменная `NEXT_PUBLIC_BASE_PATH` задаёт base path.
- Приложение полностью статическое: нет серверного runtime, БД, форм оплаты и исходящих запросов с данными.
- Внешних шрифтов и CDN нет; используются системные шрифты.

## 11. Ограничения проверок

- WebKit проверен только в CI (локально не запускался).
- Мобильные сценарии — эмуляция viewport, не реальные устройства.
- Lighthouse — лабораторные измерения на одном запуске; полевые метрики (включая INP) недоступны без реального трафика.
- Нет тестирования со скринридерами (NVDA/VoiceOver) и полного ручного WCAG-аудита.
- Синтетические данные сценариев (позиция №10: 4 × 1 250 ₽; оплаты 50 000 ₽ / 136 786 ₽) не предоставлялись работодателем и помечены в интерфейсе.
- Один оригинальный PDF; для синтетических сценариев новая версия счёта не формируется.
- Backend, БД, аутентификация, платежи и интеграция с учётной системой не реализованы — описаны как production-предложение в `docs/ARCHITECTURE.md`.

## 12. Воспроизведение

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
NEXT_PUBLIC_BASE_PATH=/buyer-portal pnpm build
npx playwright test              # Chromium + Firefox локально
pnpm test:e2e                    # то же через скрипт (пересобирает и поднимает сервер)
pnpm audit
BASE_URL=https://mohamadakra1.github.io/buyer-portal node scripts/smoke-public.mjs
```

Для запуска WebKit локально: установить браузер с зависимостями (`npx playwright install --with-deps webkit`) и выполнить `PW_INCLUDE_WEBKIT=1 npx playwright test`.
