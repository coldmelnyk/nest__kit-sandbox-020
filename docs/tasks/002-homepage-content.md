# 002. Хранить и отдавать контент главной страницы

- **Когда:** 2026-11-29
- **Ветка:** `feature/homepage-content`
- **Источник:** [макет главной в Figma, `homepage` (4843:868)](https://www.figma.com/design/wrhZfPrzyowDls5NbHpHQ6/Microwar--Copy---Copy-?node-id=4843-868). `docs/requirements/` в проекте нет — требованиями служат макет и ответы владельца
- **Оценка:** 1 день
- **Внешние зависимости:** нет; решения владельца получены (Р-1 – Р-5)

## Зачем

Тексты и ссылки на картинки главной страницы должны храниться на сервере: сайт читает их по API, администратор меняет их без выпуска фронтенда.

## Предложено (подтвердить)

Подробности, о которых владельца не спрашивали:

- Пределы: карточек продуктов 1–4, преимуществ 1–12, абзацев About 1–4 (в макете — 2, 8 и 2). Заголовки до 120 знаков, подписи до 60, подзаголовки до 200, тексты до 2000, ссылки до 2048.
- Ссылка на страницу и на файл — адрес `https://…` или путь от корня сайта `/…`. Другие схемы (`javascript:`, `http:`, `data:`) и `//host` отклоняются.
- Иконки преимуществ — фиксированный список: `target`, `cube`, `shield`, `stack`, `tryzub`, `armed_forces_cross`, `ai`, `compass`.
- Повтор `POST` с теми же `id`, языком и блоками возвращает созданную запись; любое другое занятое `id` или язык — 409.
- Присланный в `PATCH` блок заменяется целиком. При одновременных правках одного блока побеждает последняя.
- Сид `homepage.demo_content` заполняет `en` текстами макета и `uk` черновым переводом; ссылки на файлы выдуманы.
- CORS: адрес в `CORS_ALLOWED_ORIGINS` — origin ровно в том виде, в каком его шлёт браузер: `http` или `https`, строчными буквами, без пути, косой черты в конце, `*` и порта по умолчанию; с другим значением приложение не стартует. Переменная необязательна: пустая — из браузера с другого адреса не пускают никого. Разрешены заголовки запроса `Content-Type`, `X-Admin-Key`, `X-Request-Id`; сайту виден заголовок ответа `X-Request-Id`. Cookie не разрешены.

## Что сделать

1. Модуль `src/modules/homepage`: схема `homepage`, миграция, чтение, создание и изменение контента.
2. Доступ по ключу администратора: глобальный guard, пометка `@Public()`, переменная `ADMIN_API_KEY`.
3. Сид с демо-контентом.
4. CORS для сайтов из `CORS_ALLOWED_ORIGINS`: чтение и запись (Р-4).
5. Записи: решения, устройство, окружение, глоссарий, правила проекта.

## Контракт

Язык `:locale` — `en` или `uk`. Запись требует заголовка `X-Admin-Key`.

| Метод и путь | Доступ | Ответ | Ошибки |
| --- | --- | --- | --- |
| `GET /homepage-contents/:locale` | открыт | 200, контент | 400 `VALIDATION_FAILED`, 404 `HOMEPAGE_CONTENT_NOT_FOUND` |
| `POST /homepage-contents` | ключ | 201, контент | 400, 401 `UNAUTHORIZED`, 409 `HOMEPAGE_CONTENT_ALREADY_EXISTS` |
| `PATCH /homepage-contents/:locale` | ключ | 200, контент | 400 `VALIDATION_FAILED` или `HOMEPAGE_CONTENT_NO_BLOCKS`, 401, 404 |

Тело `POST` — `id` (UUID от клиента), `locale` и все пять блоков; незнакомые поля отбрасываются. Тело `PATCH` — хотя бы один из блоков; незнакомое имя блока или поля внутри блока — 400, ничего не сохраняется (Р-5). Ответ — `id`, `locale`, блоки, `createdAt`, `updatedAt`.

| Блок | Поля | Что в макете |
| --- | --- | --- |
| `hero` | `title`, `subtitle`, `imageUrl` | первый экран |
| `products[]` | `name`, `tagline`, `imageUrl`, `linkUrl` | карточки Rangermobile и Beezooka |
| `combat` | `titleAccent`, `title`, `description`, `button { label, url }`, `videoUrl`, `posterUrl` | «Proven in combat. Not in a lab.» и видео |
| `features[]` | `icon`, `label` | сетка преимуществ |
| `about` | `title`, `titleAccent`, `paragraphs[]` | «About Microwar» |

`titleAccent` — часть заголовка, выделенная цветом.

Из браузера API доступен сайтам из `CORS_ALLOWED_ORIGINS`: методы `GET`, `HEAD`, `POST`, `PATCH`. Остальные сайты не получают `Access-Control-Allow-Origin`.

## Готово, когда

- [x] сохранённый контент читается без ключа — тест: `homepage contents › creates the content and reads it back without a key`
- [x] запись без верного ключа отклоняется и ничего не пишет — тесты: `homepage contents › refuses to create without the admin key`, `homepage contents › refuses to update without the admin key`
- [x] приложение не стартует без ключа или с коротким ключом — тест: `environment schema › refuses a missing or short admin key`
- [x] повтор создания не даёт дубля, занятый язык или id — 409 — тесты: `homepage contents › answers a repeated create with the saved content`, `homepage contents › refuses a taken locale or id`
- [x] `PATCH` меняет только присланные блоки — тест: `homepage contents › replaces only the sent blocks`
- [x] `PATCH` с незнакомым именем отклоняется и ничего не пишет — тест: `homepage contents › refuses an update with an unknown name and saves nothing`
- [x] `PATCH` без блоков отклоняется — тест: `homepage contents › refuses an update without blocks`
- [x] одновременные правки разных блоков не теряются — тест: `homepage contents › keeps both blocks of two overlapped updates`
- [x] неверные данные отклоняются с 400 — тесты: `homepage contents › rejects invalid content`, `homepage contents › rejects an invalid update and changes nothing`, `homepage contents › rejects an unknown locale in the path`
- [x] неизвестные поля не сохраняются — тест: `homepage contents › stores no unknown fields`
- [x] языки не влияют друг на друга — тест: `homepage contents › keeps the languages apart`
- [x] несохранённый язык — 404 — тест: `homepage contents › answers 404 for a locale with no content`
- [x] сид создаёт `en` и `uk` один раз и проходит проверки API — тест: `homepage demo content seed › saves valid content for both locales once`
- [x] сайт из списка читает ответы, в том числе отказы, и видит `X-Request-Id` — тесты: `CORS › lets every listed site read the answer and the request id`, `CORS › lets a listed site read a rejection`
- [x] сайт из списка может писать с ключом, preflight ключа не требует — тест: `CORS › allows a listed site to write with the admin key without asking for the key in the preflight`
- [x] сайт вне списка разрешения не получает — тест: `CORS › gives a site outside the list no permission`
- [x] с неверным адресом в `CORS_ALLOWED_ORIGINS` приложение не стартует — тесты: `environment schema › reads the allowed origins as a list, empty when not set`, `environment schema › refuses an origin a browser would never send`
- [x] запись в `docs/` по `documentation.md`

## Не входит

- Шапка и подвал, подписка на рассылку.
- Загрузка файлов: хранятся только ссылки.
- Интерфейс администратора, пользователи и сессии.
- Удаление контента, история изменений, черновики.
## Итог

Сделано по плану, решения — Р-1 – Р-5. CORS добавлен в эту задачу по просьбе владельца после первой версии. Запись из браузера была условием пересмотра Р-1: владелец оставил один ключ (Р-4).

После открытия PR владелец попросил исправить `PATCH`: без известных блоков он отвечал 200 и ничего не менял. Теперь незнакомые поля и пустой запрос отклоняются (Р-5).

Сверх плана:

- появился `src/app/app.setup.ts`: общие настройки приложения для запуска и e2e;
- в `package.json` добавлен скрипт `prisma:migrate`: правило миграций на него ссылается, а его не было;
- оснастка тестов: `useTestApp` принимает подмену провайдеров, добавлены `runOverlapped` и `defineFactory`;
- до слияния владельцу инфраструктуры нужно задать обязательную переменную `ADMIN_API_KEY`; локально её нужно добавить в `.env.dev`. Для сайта и админки на другом адресе стенду нужна и `CORS_ALLOWED_ORIGINS`.

Найдено по пути, в отдельные задачи:

- `kit-integrity` не совпадает на файлах с переводами строк LF: выгрузка коммита `dev` с LF проверку не проходит, значит в CI на Linux она, вероятно, красная. Хэши в `.claude/kit.json` сняты с файлов с CRLF. Это вопрос к claude-kit: файлы kit здесь не менялись и не правятся;
- на Windows с `core.autocrlf=true` свежая копия не проходит `format:check`: в проекте нет `.gitattributes`;
- `useTestApp` очищает базу один раз на файл, а не перед каждым тестом (новые тесты чистят её сами), и не слушает порт;
- роли расходятся с правилами: у `EventLogger` только `write` и нет реестра событий; ошибка валидации отдаёт тексты, а не `path` и `rules`; `Transactions` не ограничивает время одного запроса;
- нет скриптов `npm run seed` и `seed:built`: сид запускается как `node dist/seed.js` после `npm run build`;
- нет `docs/requirements/`, на которую ссылается `AGENTS.md`;
- в макете «Modular and scalable» встречается дважды (у второй иконка AI) — похоже на черновую подпись; в подвале — lorem ipsum.
