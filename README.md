# Аудит: учёт работ сотрудников аудиторской фирмы

Лабораторная работа № 7, вариант 4 («Аудит»). Веб-приложение с многоуровневой архитектурой:
**PostgreSQL → Prisma → NestJS (REST API) → React**.

Backend спроектирован на основе архитектурных механизмов NestJS (модули, Providers/DI, Guards,
Pipes, Exception Filters, Interceptors, DTO), frontend организован по методологии
**Feature-Sliced Design (FSD)**.

## Технологии

| Слой | Технологии |
|---|---|
| БД | PostgreSQL |
| ORM | Prisma (схема, миграции, сиды) |
| Сервер | Node.js, **NestJS**, TypeScript, Zod, multer, Passport (JWT Strategy) |
| Клиент | React, TypeScript, Vite, **Feature-Sliced Design**, Zustand, React Router, Axios |
| UI | Radix UI (в стиле shadcn/ui) + Tailwind CSS |
| Формы | React Hook Form + Zod |
| Тестирование API | Postman / Newman |

## Структура проекта

```text
apps/server/          REST API на NestJS
  prisma/             schema.prisma, миграции, сиды (seed-data.json)
  src/
    main.ts           bootstrap: префикс /api, CORS, статика /uploads
    app.module.ts     корневой модуль: подключение модулей, глобальные Guards и Filter
    config/           ConfigModule, env-валидация, конфигурация
    common/           decorators, guards, pipes, filters, interceptors, exceptions, utils
    database/         DatabaseModule + PrismaService (единственный клиент Prisma)
    modules/          бизнес-модули: auth, users, categories, employees, companies, works, reports
apps/client/          React-приложение (FSD)
  src/app/            инициализация, роутинг, стили
  src/pages/          страницы (композиция из widgets и features)
  src/widgets/        крупные блоки интерфейса: app-layout, data-table
  src/features/       пользовательские сценарии: auth/*, CRUD-формы сущностей
  src/entities/       бизнес-сущности: типы, сторы, справочники, API
  src/shared/         api, config, lib, model, types, ui-kit
postman/              коллекция Postman и тестовые сценарии (scenarios.md)
```

## Архитектура NestJS (backend)

- **Модули по бизнес-доменам**: `AuthModule`, `UsersModule`, `CategoriesModule`,
  `EmployeesModule`, `CompaniesModule`, `WorksModule`, `ReportsModule`. Каждый модуль —
  Controller + Service + DTO; бизнес-логика живёт в Services, контроллеры отвечают только
  за HTTP-слой и не обращаются к Prisma напрямую.
- **Dependency Injection**: `PrismaService` (наследует `PrismaClient`, управляет подключением
  через жизненный цикл NestJS) предоставляется глобальным `DatabaseModule`.
- **Аутентификация и авторизация**: `JwtStrategy` (проверка подписи/срока JWT, роль берётся
  из БД, а не из токена), глобальные `JwtAuthGuard` (`@Public()` — публичные маршруты) и
  `RolesGuard` (`@Roles('admin')` — централизованная проверка ролей), декоратор `@CurrentUser()`.
- **Валидация**: `ZodValidationPipe` (DTO на Zod) — формат ошибок валидации сохранён из
  прежнего API (`{error, message, details:[{path,message}]}`); query-параметры валидируются
  `ZodQueryPipe` с прежними текстами ошибок.
- **Обработка ошибок**: глобальный `AllExceptionsFilter` — единые форматы для ошибок
  валидации, авторизации, уникальности (P2002), внешних ключей (P2003), отсутствия записей
  (P2025), загрузки файлов и непредвиденных ошибок.
- **Interceptors** — только для сквозных задач: `UploadCleanupInterceptor` удаляет
  «осиротевший» файл, если запрос с загрузкой завершился ошибкой.
- **Загрузка фотографий**: `FileInterceptor` (multer): JPEG/PNG/WebP, до 5 МБ, файлы в
  `uploads/`, публичный путь `/uploads/...`.
- **Безопасность**: bcrypt-хеширование паролей; refresh-токены хранятся как sha256-хеши и
  ротируются атомарно (повторное использование отозванного токена невозможно); после смены
  или сброса пароля отзываются все сессии и ранее выданные access-токены
  (версия токена `users.tokenVersion` включается в JWT и увеличивается при смене пароля).

## Feature-Sliced Design (frontend)

Слои (импорты только вниз: `app → pages → widgets → features → entities → shared`):

- **app/** — `App.tsx` (роутинг), `router/RequireAuth`, глобальные стили.
- **pages/** — композиция страниц: login, register, forgot/reset-password, profile,
  employees, companies, categories, works, users, report, not-found. У каждого слайса — public API (`index.ts`).
- **widgets/** — `app-layout` (Layout с меню), `data-table` (панель фильтров, пагинация,
  сортировка, действия строк).
- **features/** — сценарии: `auth/{login,register,logout,change-password,forgot-password,reset-password}`,
  формы CRUD `category|company|employee|work` со своими Zod-схемами.
- **entities/** — `user` (типы, сессия, управление пользователями), `category|employee|company|work`
  (типы, сторы списков, справочники), `report` (типы и API ведомости).
- **shared/** — `api` (единственный axios-клиент, refresh-токены, обработка ошибок),
  `config`, `lib` (утилиты, уведомления), `model` (фабрики сторов), `types`, `ui-kit`.

## Модель данных

```text
categories (id, name, hourlyRate)
   1 ──< employees (id, fullName, passportNumber, birthDate, workPhone, photo, categoryId)
              1 ──< works (id, employeeId, companyId, workDate, hoursWorked) >── 1
                                                                companies (id, name, address, phone, photo)

roles (id, name)            — справочник ролей пользователей
   1 ──< users (id, username, passwordHash, resetTokenHash, resetTokenExpiresAt, tokenVersion, roleId)
              1 ──< refresh_tokens (id, tokenHash, userId, expiresAt, createdAt)
```

- Связи: категории 1:M сотрудники; сотрудники M:N предприятия через таблицу `works`.
- Внешние ключи с `ON DELETE RESTRICT`: нельзя удалить категорию с сотрудниками, сотрудника
  или предприятие с работами (API отвечает 409 с понятным сообщением).
- Правило: не более 24 часов работы у сотрудника за один день (проверяется в `WorksService`).

## Настройка окружения

Требуются Node.js 20+, Bun (или npm) и PostgreSQL.

Переменные окружения (`apps/server/.env`):

| Переменная | Назначение | По умолчанию |
|---|---|---|
| `DATABASE_URL` | строка подключения к PostgreSQL | обязательна |
| `PORT` | порт API | 4000 |
| `CLIENT_ORIGIN` | origin клиента для CORS | http://localhost:5173 |
| `UPLOAD_DIR` | каталог фотографий | uploads |
| `JWT_SECRET` | секрет подписи JWT | обязателен |
| `JWT_EXPIRES_IN` | время жизни access-токена | 12h |
| `REFRESH_TTL_DAYS` | время жизни refresh-токена, дней | 7 |

Клиент (опционально, `apps/client/.env`): `VITE_API_URL`, `VITE_FILES_URL` — в dev-режиме
запросы идут через Vite-proxy, переменные не нужны.

## Запуск

```bash
# 1. Создать базу данных PostgreSQL, например:
createdb lab7

# 2. Установить зависимости
bun install

# 3. База данных: миграции + наполнение (70 записей + пользователи)
cp apps/server/.env.example apps/server/.env   # указать DATABASE_URL и JWT_SECRET
bun run db:setup        # ensure-db + prisma generate + migrate deploy + сиды

# 4. Запуск (сервер + клиент)
bun run dev
# API:  http://localhost:4000/api
# UI:   http://localhost:5173
```

Прочие команды:

```bash
bun run typecheck            # typecheck сервера и клиента
cd apps/server
  bun run dev                # сервер в dev-режиме (tsc --watch + node --watch)
  bun run build              # production-сборка (dist/)
  bun run start              # запуск production-сборки
  bun run db:migrate         # prisma migrate dev
  bun run db:seed            # наполнение из prisma/seed-data.json (70 записей)
  bun run db:seed-users      # пользователи admin/user
  bun run db:gen-data        # генерация seed-data.json
  bun run db:reset           # сброс БД
cd apps/client
  bun run dev                # Vite dev-server
  bun run build              # production-сборка (tsc -b && vite build)
```

Тестовые учётные записи: `admin` / `Admin123` (администратор), `user` / `User1234` (пользователь).

## API endpoints

Базовый URL: `http://localhost:4000/api`. Формат ошибок:
`{error, message, details?: [{path, message}]}`.

| Метод | Путь | Доступ | Описание |
|---|---|---|---|
| GET | /health | публичный | проверка доступности API |
| POST | /auth/register | публичный | регистрация (201: token, refreshToken, user) |
| POST | /auth/login | публичный | вход (token, refreshToken, user) |
| POST | /auth/refresh | публичный | ротация refresh-токена (новая пара) |
| POST | /auth/logout | публичный | отзыв refresh-токена |
| GET | /auth/me | auth | текущий пользователь |
| POST | /auth/change-password | auth | смена пароля (возвращает новую пару токенов) |
| POST | /auth/forgot-password | публичный | запрос ссылки восстановления (в консоль сервера) |
| POST | /auth/reset-password | публичный | сброс пароля по токену |
| GET | /users | admin | список пользователей (пагинация) |
| PATCH | /users/:id | admin | смена роли |
| DELETE | /users/:id | admin | удаление пользователя |
| GET | /categories, /employees, /companies, /works | auth | списки: пагинация `page,limit`, поиск `search`, сортировка `sortBy,order`, фильтры (`rateMin/rateMax`, `categoryId,birthFrom,birthTo`, `address`, `employeeId,companyId,dateFrom,dateTo,hoursMin,hoursMax`) |
| GET | /…/:id | auth | детальная информация |
| HEAD | /…/:id | auth | проверка существования (200/404) |
| GET | /…/:id/exists | auth | `{id, exists}` |
| POST | /… | auth | создание (201); employees/companies — multipart с фото |
| PUT, PATCH | /…/:id | auth | обновление (employees/companies — с фото/удалением фото) |
| DELETE | /…/:id | admin | удаление (409 при связанных записях) |
| GET | /reports/payroll?year&month&companyId | auth | ведомость начислений |

Статика фотографий: `GET /uploads/...`.

## Тестирование API (Postman)

Коллекция: `postman/audit-api.postman_collection.json` (генерируется `postman/gen_postman.py`),
сценарии — в `postman/scenarios.md` (112 запросов).

1. Запустить сервер и наполнить БД (`bun run db:setup`).
2. Импортировать коллекцию в Postman (baseUrl `http://localhost:4000/api`).
3. Запускать коллекцию целиком (Collection Runner) или папками.
4. Сценарий «Создание с фото» требует выбрать файл JPEG/PNG/WebP в Body → form-data.
5. Сценарии восстановления пароля (27–30) требуют ручного шага: после «Восстановление пароля:
   запрос ссылки» скопировать токен из консоли сервера (`[reset] http://.../reset-password?token=…`)
   в коллекционную переменную `resetToken` и продолжить выполнение до «Вход с восстановленным паролем»
   (до удаления тестового пользователя в сценарии 35).

Автоматизация через Newman:

```bash
cd apps/server
bunx newman run postman/audit-api.postman_collection.json
```

При запуске Newman учитывайте: (1) запросы без собственного `Authorization`-заголовка наследуют
auth коллекции (`Bearer {{token}}`); (2) сценарии с `resetToken` требуют ручной вставки токена —
в автоматическом прогоне они ожидаемо падают.
