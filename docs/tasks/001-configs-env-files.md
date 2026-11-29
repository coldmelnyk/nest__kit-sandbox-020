# 001. Загружать `.env.local` и `.env.dev` при старте в окружении `dev`

- **Когда:** 2026-11-29
- **Ветка:** `feature/configs-env-files`
- **Источник:** расхождение кода с `.claude/rules/kit/nestjs/config.md`, таблица «Окружения»: для `dev` — `.env.local`, затем `.env.dev`; код файлов не читал
- **Оценка:** 1 час
- **Внешние зависимости:** нет

## Зачем

`npm run start:dev` читал только переменные процесса: `.env.dev` и `.env.local` игнорировались, и приложение падало на проверке конфигурации, пока переменные не заданы в терминале.

## Предложено (подтвердить)

- Если `NODE_ENV` в процессе не задан, файлы выбираются как для `dev`. Так `npm run start:dev` работает без переменных в терминале. В production это безопасно: файлов `dev` там нет, и схема всё равно не даст стартовать без `NODE_ENV`.
- Порядок силы: переменная процесса, затем `.env.local`, затем `.env.dev`. Отсутствующий файл пропускается.

## Что сделать

1. Чтение файлов окружения в `src/shared/configs/env-files.ts`.
2. `ConfigService` проверяет файлы и переменные процесса вместе.
3. `.env.dev` и `.env.production` — в `.gitignore`: в git только `.env.example`.
4. Раздел «Окружение» в `docs/architecture.md`.

## Контракт

Нет: API и данные не меняются. Меняется только откуда приложение берёт конфигурацию.

## Готово, когда

- [x] в `dev` значения берутся из `.env.local`, затем из `.env.dev` — тест: `env files › reads .env.local over .env.dev`
- [x] без `NODE_ENV` файлы выбираются как для `dev` — тест: `env files › treats a missing NODE_ENV as dev`
- [x] в других окружениях файлы `dev` не читаются — тест: `env files › reads no dev files in other environments`
- [x] отсутствующий файл не мешает — тест: `env files › skips a missing file`
- [x] запись в `docs/` по `documentation.md`

## Не входит

- Файл `.env.production` для `production` из той же таблицы правила.
- Чтение файлов командами Prisma (`prisma.config.ts`): они по-прежнему берут `DATABASE_URL` только из процесса.

## Итог

Сделано по плану. Ветки `dev` не было ни локально, ни на `origin`: создана локально от `main`, не отправлена.
Найдено по пути, в отдельные задачи: `.env.production` для `production` не загружается; `prisma migrate` не видит `.env.dev`.
