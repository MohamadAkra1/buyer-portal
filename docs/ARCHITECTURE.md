# Архитектура

Документ разделён на две части:

1. **Реализованный прототип** — то, что действительно работает в репозитории.
2. **Предлагаемая production-архитектура** — проект серверной части. Она **не реализована** и не выдаётся за работающий backend.

---

## 1. Реализованный прототип

### 1.1. Общая схема

```text
order.json ──► validateOrder (Zod) ──► ORIGINAL_ORDER (валидированный снимок)
positions.csv ──► тест сверки (unit)
                        │
                        ▼
          scenarios.ts: снимки состояний (SCENARIOS)
          ├── matching (исходные данные, без изменений)
          ├── received, proposal-ready, confirmed, partially-paid,
          │   preparing-shipment, shipped, cancelled (синтетические)
                        │
                        ▼
   useScenario (URL ?scenario=) ──► OrderPageView (client component)
                        │
        ┌───────────────┼──────────────────┬─────────────────┐
        ▼               ▼                  ▼                 ▼
  OrderHeader     StatusStepper       ItemsTable         InvoiceCard
  CurrentSituation OrderTotals         PayerDetails      ScenarioSwitcher
                        │
                        ▼
         domain/money.ts — целые копейки, Intl ru-RU
         domain/status.ts — статусы, переходы, оплата
         domain/filtering.ts — поиск и фильтры
```

- Сборка: `next build` с `output: "export"` → статические файлы `out/` (HTML, JS, CSS, PDF). Серверного runtime нет.
- Хостинг: GitHub Pages, `basePath = /buyer-portal` через `NEXT_PUBLIC_BASE_PATH` (инлайнится при сборке).
- Все данные лежат в бандле; сетевых запросов, кроме загрузки статики, нет.

### 1.2. Слои

| Слой           | Файлы                                                                           | Ответственность                                                                                             |
| -------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Данные         | `src/data/order.json`, `positions.csv`, `scenarios.ts`                          | Оригинальный JSON — единственный источник исходных данных; CSV — для сверки; сценарии — производные снимки. |
| Домен          | `src/domain/order.ts`, `money.ts`, `status.ts`, `filtering.ts`, `validation.ts` | Типы, целочисленные денежные расчёты, state machine, фильтрация, Zod-валидация. Не импортирует React.       |
| Инфраструктура | `src/lib/assets.ts`, `src/hooks/useScenario.ts`                                 | Base path и SHA-256; состояние активного сценария в URL.                                                    |
| UI             | `src/components/**`, `src/app/**`                                               | Пропс-ориентированные компоненты, доступная разметка, адаптивная вёрстка.                                   |

### 1.3. Ключевые решения

- **Single source of truth.** `order.json` валидируется один раз при импорте модуля `scenarios.ts`; все суммы в UI считаются из позиций (`calculatePricedSubtotal`), а не берутся из `totalKopecks` или хардкода. `totalKopecks` из JSON проверяется тестом.
- **Неизменяемость исходника.** `ORIGINAL_ORDER.items` — эталон; снимки создаются через `structuredClone`/`map` с копированием объектов. Тест проверяет, что после обхода всех сценариев оригинал не изменён.
- **Деньги.** Только целые копейки; `calculateLineTotal` проверяет целочисленность, неотрицательность и `Number.isSafeInteger`. Форматирование — `Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB" })`.
- **Отсутствие цены.** `null` в модели и «Уточняется»/«Не рассчитана» в UI; `pending`-позиция исключена из суммы, но не из списка.
- **Состояние.** Единственное глобальное состояние — id сценария в query-параметре URL. Никаких localStorage/куки: основная ссылка всегда открывает исходные данные, прямые ссылки на сценарии работают, неизвестный id игнорируется.
- **Граница «демо».** Переключатель сценариев отделён визуально (пунктирная сиреневая рамка, метка «Демонстрационный режим») и семантически (роль `group` с названием «Демо-сценарии», `aria-pressed`, объявление смены через `aria-live`).
- **Скачивание PDF.** Нативная ссылка `<a download href={assetUrl("/materials/invoice-demo.pdf")}>`; base path учитывается. Дублирующая ссылка «Открыть PDF» — в новой вкладке.
- **Доступность.** Семантические `header/main/section/table/ol/dl`, `aria-current="step"` у текущего этапа, `role="progressbar"`, `aria-live` для смены сценария/фильтра/копирования, видимый `:focus-visible`, `prefers-reduced-motion` в CSS, табличные цифры (`font-variant-numeric: tabular-nums`).

### 1.4. UI-компоненты

| Компонент                    | Назначение                                                                         |
| ---------------------------- | ---------------------------------------------------------------------------------- |
| `order/OrderPageView.tsx`    | Композиция страницы, сборка состояния сценария.                                    |
| `order/OrderHeader.tsx`      | Номер заявки, бейджи статуса обработки и оплаты, прогресс, блок стоимости.         |
| `order/CurrentSituation.tsx` | Главное сообщение «что происходит / что дальше», демо-кнопка согласования.         |
| `order/StatusStepper.tsx`    | Горизонтальная (desktop) и вертикальная (mobile) шкала; отдельный блок для отмены. |
| `order/OrderTotals.tsx`      | Итоговый блок, счётчики, предупреждение о предварительной стоимости.               |
| `order/ShippingSummary.tsx`  | Группировка позиций по сроку отгрузки.                                             |
| `order/PayerDetails.tsx`     | Реквизиты, раскрытие полного блока, копирование.                                   |
| `products/ItemsTable.tsx`    | Desktop-таблица, mobile-карточки, поиск, фильтр, пустое состояние.                 |
| `invoice/InvoiceCard.tsx`    | Скачивание/открытие PDF, режимы «доступен / только исходный / не выписан».         |
| `demo/ScenarioSwitcher.tsx`  | Демо-панель со сценариями и возвратом к исходным данным.                           |
| `layout/TopBar.tsx`          | Название продукта, контекст заявки, маркировка демо-режима.                        |
| `ui/*`                       | `Button`/`LinkButton`, `Badge`, `Card`/`CardHeader`, `CopyButton`, `ProgressBar`.  |

---

## 2. Предлагаемая production-архитектура (НЕ реализована)

> Ниже — проектное предложение для реальной эксплуатации. В прототипе этих компонентов нет.

### 2.1. Схема

```text
Customer Browser
       │  HTTPS, session cookie (SameSite=Lax, HttpOnly, Secure)
       ▼
Frontend / BFF (Next.js App Router, server components + route handlers)
       │  внутренний mTLS/JWT, идемпотентные вызовы
       ▼
Application API (TypeScript / NestJS)
       │
       ├── PostgreSQL (заявки, позиции, предложения, платежи, счета, аудит)
       ├── Object Storage (PDF-счета, версии, приватный bucket)
       ├── Accounting System Adapter (1С / ERP: цены, номенклатура, оплаты)
       └── Background Worker / Queue (события, синхронизация, письма)
```

- **Frontend / BFF.** Next.js рендерит страницы заявки на сервере; BFF держит сессию, проксирует запросы к Application API, не хранит бизнес-данные. Никаких прямых обращений браузера к API/хранилищу.
- **Application API.** Вся бизнес-логика: статусы, согласование, расчёт цен, выдача подписанных ссылок на счета. REST, версионирование `/api/v1`.
- **PostgreSQL.** Транзакционная согласованность: изменение позиции и пересчёт суммы — в одной транзакции; деньги — `bigint` в копейках (`*_kopecks`), валюта — `char(3)`.
- **Object Storage.** Приватный bucket; PDF не отдаётся напрямую, только через API-эндпоинт скачивания (стрим или короткоживущая подписанная ссылка после проверки прав).
- **Accounting System Adapter.** Изолирует интеграцию с учётной системой (забор номенклатуры, цен, остатков, сроков отгрузки; отправка подтверждений). Реализует retry с экспоненциальной задержкой, circuit breaker, dead-letter queue и идемпотентность по внешнему ключу.
- **Background Worker / Queue.** Обработка событий (`order.created`, `offer.priced`, `invoice.issued`, `payment.received`), повторная обработка (at-least-once + идемпотентные обработчики), синхронизация с учётной системой, уведомления.

### 2.2. Модель данных

```text
customers            (id, name, inn, kpp, address, email, created_at)
users                (id, email, password_hash/oidc_sub, name, is_active)
customer_memberships (customer_id, user_id, role, created_at)         -- RBAC: owner/accountant/viewer
orders               (id, number, customer_id, status, payment_status,
                      currency, priced_subtotal_kopecks, total_kopecks,
                      version, created_at, updated_at)
order_items          (id, order_id, position_no, client_name, quantity, unit,
                      match_status, created_at, updated_at)
supplier_offers      (id, order_item_id, supplier_name, supplier_sku,
                      unit_price_kopecks, line_total_kopecks, shipping_eta,
                      valid_from, valid_to, is_current, offer_version)
order_status_history (id, order_id, from_status, to_status, actor_type, actor_id,
                      reason, created_at)
payments             (id, order_id, amount_kopecks, status, external_ref,
                      paid_at, created_at)                            -- UNIQUE(external_ref)
invoices             (id, order_id, number, is_training, created_at)
invoice_versions     (id, invoice_id, version_no, object_key, sha256, size_bytes,
                      total_kopecks, created_by, created_at)
audit_events         (id, actor_type, actor_id, customer_id, entity_type, entity_id,
                      action, payload_json, ip, user_agent, created_at)
```

- `order_items` хранит исходную позицию клиента; `supplier_offers` — версионируемые предложения (история цен и сроков сохраняется, `is_current` указывает на актуальное).
- `order_status_history` — полная история переходов; текущий статус в `orders` обновляется в той же транзакции.
- `invoice_versions` — каждая выданная версия счёта с SHA-256 и суммой; PDF в объектном хранилище неизменяем.
- `payments` отделена от `orders.status`: оплата меняет `payment_status` и создаёт запись, но не является шагом обработки.

### 2.3. API

```text
GET  /api/v1/orders/:id
GET  /api/v1/orders/:id/items
GET  /api/v1/orders/:id/status-history
GET  /api/v1/orders/:id/invoices
GET  /api/v1/orders/:id/invoices/:invoiceId/download
POST /api/v1/orders/:id/confirm
```

- `GET .../invoices/:invoiceId/download` проверяет права на заявку и счёт, затем стримит файл из object storage с `Content-Disposition: attachment` и заголовком `X-Content-SHA256`. Прямых публичных URL у bucket нет.
- `POST .../confirm` требует `Idempotency-Key`, проверяет допустимость перехода (`proposal_ready → confirmed`) и версию предложения (`If-Match` / `offer_version`), пишет `order_status_history` и `audit_events` в одной транзакции.
- Ошибки: единый формат `{ code, message, requestId }`, без внутренних деталей; 403/404 не раскрывают существование чужих сущностей.

### 2.4. Безопасность и доступ

- **Аутентификация.** OIDC (корпоративный IdP) или e-mail magic link + обязательная MFA для сотрудников; сессия — HttpOnly/Secure/SameSite cookie с ротацией.
- **Авторизация на уровне заявки.** Каждый запрос: `user → customer_memberships → orders.customer_id`. Заявка принадлежит организации; доступ есть только у участников этой организации с подходящей ролью (RBAC: `viewer` — чтение, `accountant` — счета/оплаты, `owner` — подтверждение).
- **Защита от IDOR/BOLA.** Знания номера заявки недостаточно: номер не является секретом и не используется для доступа. Права проверяются по `customer_id` из membership пользователя, а не по переданному id. Чужие заявки отвечают `404` (не `403`), чтобы не раскрывать существование. Все SQL-запросы фильтруются по `customer_id` (включая списки и вложенные ресурсы), доступ к `invoiceId` проверяется через принадлежность счёта заявке пользователя.
- **Изоляция организаций.** Row-level security в PostgreSQL как второй контур (политики по `customer_id`), отдельные ключи/префиксы в object storage на организацию, запрет кэширования приватных ответов на CDN.
- **Аудит.** `audit_events` пишется на каждое изменение (кто, что, когда, IP/UA), только append; доступ к журналу — у владельца организации и службы безопасности.
- **Целостность цен.** Суммы считаются на сервере в копейках из `supplier_offers`; клиентские суммы игнорируются. Подтверждение фиксирует версию предложения; при изменении предложения заказ возвращается в `matching`/`proposal_ready` с новой версией. Счёт привязан к версии предложения и сумме (`invoice_versions.total_kopecks`), PDF не перезаписывается.
- **Скачивание PDF.** Только через API после проверки прав; подписанные URL — короткоживущие (минуты) и одноразовые по возможности; `Content-Type: application/pdf`, `X-Content-Type-Options: nosniff`.
- **Секреты.** Хранятся в секрет-менеджере (Vault/облачный KMS), не в репозитории; ротация, минимальные привилегии сервисных аккаунтов.
- **Транспорт и заголовки.** HSTS, CSP с nonce, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors 'none'`.

### 2.5. Надёжность и эксплуатация

- **Идемпотентность.** `Idempotency-Key` для POST; уникальные внешние ключи платежей; обработчики очереди идемпотентны по `event_id` (таблица `processed_events`).
- **Повторная обработка событий.** Очередь с at-least-once доставкой, retry с backoff и jitter, DLQ с алертом; исходящие события — через transactional outbox.
- **Ошибки интеграции.** Adapter возвращает типизированные ошибки; временные — retry, постоянные — в DLQ и уведомление оператору; заявка не переходит в противоречивое состояние (переход выполняется только после подтверждения учётной системы либо помечается `pending_sync`).
- **Наблюдаемость.** Структурированные логи с `requestId`, метрики (latency, error rate, глубина очереди, задержка синхронизации), трассировка OpenTelemetry, алерты по SLO.
- **Резервное копирование.** PostgreSQL PITR + ежедневные снапшоты, версионирование объектов в bucket, регулярные учения по восстановлению, RPO/RTO зафиксированы.
- **Мониторинг.** Health/readiness-эндпоинты, синтетические проверки сценария «открыть заявку → скачать счёт».

### 2.6. Как учётная система синхронизирует данные

1. Учётная система — источник номенклатуры, цен, остатков и сроков отгрузки; заявка попадает в систему через интеграцию (webhook/поллинг).
2. Adapter нормализует данные в `supplier_offers` и создаёт события; Worker пересчитывает суммы и обновляет `order_items`/`offer_version` в транзакции.
3. Изменение цены после подтверждения создаёт новую версию предложения и возвращает заявку в `matching`/`proposal_ready`; история сохраняется в `supplier_offers` и `order_status_history`.
4. Оплаты из учётной системы приходят с `external_ref`, дедуплицируются и меняют только `payment_status`/`payments`.
5. Все события проходят через outbox → очередь; сбой доставки не теряет событие и не приводит к двойному применению.

### 2.7. Границы

| Возможность   | Прототип                        | Production-предложение                                    |
| ------------- | ------------------------------- | --------------------------------------------------------- |
| Данные заявки | статический `order.json`        | PostgreSQL + API                                          |
| Статусы       | снимки + state machine в домене | API + история переходов + аудит                           |
| Оплата        | отображение статуса             | `payments` + интеграция с учётной системой                |
| Счёт          | оригинальный статический PDF    | версионируемые PDF в object storage, скачивание через API |
| Доступ        | публичная демо-страница         | OIDC, RBAC, проверка принадлежности заявки                |
| Сценарии      | демо-снимки в UI                | реальные переходы с ограничениями                         |
