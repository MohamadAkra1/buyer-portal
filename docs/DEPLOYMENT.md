# Публикация и проверка

## Выбранный хостинг

**GitHub Pages** — бесплатный статический хостинг с HTTPS, без секретов и без доступа к аккаунту для проверяющего. Приложение полностью статическое (`output: "export"`), поэтому Vercel/Cloudflare не требуются; GitHub Pages позволяет публиковать из того же репозитория, где лежит код.

- **Live URL:** <https://mohamadakra1.github.io/buyer-portal/>
- **Репозиторий:** <https://github.com/MohamadAkra1/buyer-portal>
- **PDF:** <https://mohamadakra1.github.io/buyer-portal/materials/invoice-demo.pdf>

Base path: приложение размещается в подкаталоге `/buyer-portal`, поэтому сборка выполняется с `NEXT_PUBLIC_BASE_PATH=/buyer-portal`. Все ссылки на статику и PDF учитывают base path (`next.config.ts`, `src/lib/assets.ts`).

## Workflow

`.github/workflows/deploy.yml`:

1. `actions/checkout@v4`
2. `pnpm/action-setup@v4` (pnpm 10.33.0) + `actions/setup-node@v4` (Node 22, cache pnpm)
3. `pnpm install --frozen-lockfile`
4. `NEXT_PUBLIC_BASE_PATH=/${{ github.event.repository.name }} pnpm build`
5. `actions/configure-pages@v5` → `actions/upload-pages-artifact@v3` (`out/`) → `actions/deploy-pages@v4`

Триггеры: push в `main`, ручной `workflow_dispatch`. Права: `contents: read`, `pages: write`, `id-token: write`. Concurrency: `pages` без отмены.

## Воспроизводимые шаги для нового репозитория

```bash
# 1. Создать публичный репозиторий и запушить код
gh repo create buyer-portal --public --source=. --remote=origin --push

# 2. Включить GitHub Pages с источником GitHub Actions
gh api -X POST repos/<owner>/buyer-portal/pages -f build_type=workflow

# 3. Дождаться workflow Deploy to GitHub Pages
gh run list --workflow=deploy.yml
```

Либо вручную: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

Переменные окружения и секреты не нужны. При форке под другим именем base path подставится автоматически из имени репозитория.

## Локальная проверка production-сборки

```bash
NEXT_PUBLIC_BASE_PATH=/buyer-portal pnpm build
node scripts/serve-static.mjs
# http://127.0.0.1:4173/buyer-portal/
```

`scripts/serve-static.mjs` отдаёт `out/` и по корню, и по префиксу `/buyer-portal`, корректно возвращает `application/pdf` для счёта и `404.html` для несуществующих путей.

## Smoke-проверка публичного URL

Чек-лист (выполнен для опубликованной версии, результаты — в `docs/TEST_REPORT.md`):

1. `GET https://mohamadakra1.github.io/buyer-portal/` → `200`, HTTPS-сертификат действителен.
2. Страница открывается без авторизации в чистом браузерном контексте.
3. Заявка №853933, «Подбираем товары», «Не оплачено», 9 из 10, 131 786 ₽, 10 позиций.
4. `GET .../materials/invoice-demo.pdf` → `200`, `Content-Type: application/pdf`, тело начинается с `%PDF-`, SHA-256 совпадает с оригиналом.
5. Кнопка «Скачать счёт PDF» скачивает файл `invoice-demo.pdf` с тем же SHA-256.
6. Сценарии переключаются, прямые ссылки `?scenario=...` работают, «Вернуться к исходным данным» очищает параметр.
7. Мобильные viewport (320, 375, 390) — без горизонтального переполнения, карточки товаров читаемы, скачивание доступно.
8. Несуществующий путь отдаёт страницу 404.

## Откат

GitHub Pages хранит историю деплоев (environments → github-pages). Откат — повторный запуск workflow на нужном коммите или revert-коммит в `main`.
