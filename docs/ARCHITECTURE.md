# Kiến trúc

## 1. Monorepo

```mermaid
flowchart LR
  subgraph apps
    web["apps/web<br/>Next.js 16 (App Router, RSC)"]
    api["apps/api<br/>NestJS 11 + Prisma 7"]
  end
  subgraph packages
    contracts["@servo/contracts<br/>zod schema · enum · ErrorCode · money"]
    client["@servo/api-client<br/>orval hooks + customFetch"]
    tokens["@servo/design-tokens<br/>token → CSS variables"]
    eslint["@servo/eslint-config"]
    tsconfig["@servo/tsconfig"]
  end
  web --> client --> contracts
  web --> contracts
  web --> tokens
  api --> contracts
  api -. "openapi.json (pnpm gen:api)" .-> client
```

| Gói                    | Vai trò                                                                                                      | Build                              |
| ---------------------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------- |
| `@servo/contracts`     | Nguồn sự thật cho request/response, enum, mã lỗi, hàm tính tiền dùng chung. Sửa API **bắt đầu từ đây**.      | `tsdown` → ESM + CJS (D5)          |
| `@servo/api-client`    | Hook TanStack Query + model sinh bằng orval từ `apps/api/openapi.json`; `customFetch` lo cookie/CSRF/refresh | TS nguồn, Next transpile           |
| `@servo/design-tokens` | Token gốc (`tokens.ts`) → `tokens.css` (light/dark) → `@theme` của Tailwind v4                               | `tsdown` + `scripts/build-css.mjs` |
| `@servo/eslint-config` | Flat config dùng chung (`base`, `nest`, `next` + `eslint-plugin-boundaries`)                                 | —                                  |
| `@servo/tsconfig`      | `base`, `library`, `nestjs`, `nextjs`                                                                        | —                                  |

Turborepo chạy `build`, `lint`, `typecheck`, `test`, `test:e2e` theo đồ thị phụ thuộc (`dependsOn: ["^build"]`) và cache kết quả.

## 2. Backend — Clean Architecture theo module

```
apps/api/src/
  main.ts            # HTTP: helmet, CORS, cookie, body limit, prefix /api/v1, Swagger
  worker.ts          # Tiến trình chỉ chạy BullMQ worker (scale riêng)
  app.module.ts      # core modules + FEATURE_MODULES
  core/              # hạ tầng dùng chung, không chứa nghiệp vụ
  modules/<feature>/
    domain/          # entity, value object, quy tắc, lỗi nghiệp vụ — TS thuần
    application/     # use case + port (interface) — chỉ phụ thuộc domain
    infrastructure/  # Prisma repository, mapper, adapter dịch vụ ngoài
    presentation/    # controller, DTO (createZodDto từ contracts), Swagger
    <feature>.module.ts  # bind port → implementation bằng DI token
```

```mermaid
flowchart TB
  P[presentation<br/>Controller] --> A[application<br/>Use case]
  A --> D[domain<br/>Entity · Rule · DomainError]
  A --> Port((Port<br/>interface))
  I[infrastructure<br/>PrismaRepo · Adapter] -. implements .-> Port
  I --> Prisma[(PostgreSQL)]
```

Quy tắc:

- `domain` không import Nest/Prisma. `application` chỉ biết domain + port. `presentation` chỉ gọi use case.
- Lỗi nghiệp vụ là `DomainError(ErrorCode.X)`; `ProblemDetailsFilter` đổi mọi lỗi thành **RFC 9457** `application/problem+json` có `code` (D14).
- Transaction: use case gọi `UnitOfWork.run(fn)`; repository lấy client qua `TransactionHost.client` nên tự tham gia transaction (D15).
- Gọi chéo module qua port toàn cục, ví dụ `NOTIFIER` (`core/notify/notifier.port.ts`) — module A không import nội bộ module B.

### Core

| Thư mục                   | Nội dung                                                                                              |
| ------------------------- | ----------------------------------------------------------------------------------------------------- |
| `config`                  | Validate env bằng zod (`env.schema.ts`), `AppConfig` inject được; không đọc `process.env` ngoài đây   |
| `database`                | `PrismaService` (adapter `pg`), `TransactionHost`, `UnitOfWork`                                       |
| `auth`                    | JWT access token, `AuthGuard` (cookie hoặc Bearer), `RolesGuard`, `@Public() @Roles() @CurrentUser()` |
| `security`                | CSRF double-submit (D23), cookie options                                                              |
| `errors`                  | `AppError`/`DomainError`, Problem Details                                                             |
| `logger`                  | nestjs-pino, request id `x-request-id`, redact secret                                                 |
| `redis`, `cache`, `queue` | ioredis fail-fast, cache JSON, BullMQ producer + `WorkerHost` (`@QueueProcessor`)                     |
| `realtime`                | SSE fan-out qua Redis pub/sub (D30, D31)                                                              |
| `mail`                    | React Email → Nodemailer qua queue `mail`                                                             |
| `storage`                 | S3 presigned PUT                                                                                      |
| `health`                  | `/health`, `/health/live`, `/health/ready` (terminus)                                                 |
| `pagination`              | cursor base64url (D11)                                                                                |

## 3. Luồng một request

```mermaid
sequenceDiagram
  participant B as Trình duyệt
  participant N as Next (RSC / proxy.ts)
  participant A as API (Nest)
  participant DB as PostgreSQL
  B->>N: GET /admin/menu (cookie sv_at)
  N->>N: proxy.ts: locale + kiểm tra role trong JWT (D26)
  N->>A: fetch /api/v1/dishes (chuyển tiếp cookie, x-request-id)
  A->>A: pino (request id) → Throttler → AuthGuard → RolesGuard → CsrfGuard
  A->>A: ZodValidationPipe (contracts) → Controller → Use case
  A->>DB: Prisma repository
  DB-->>A: rows
  A-->>N: JSON (ZodSerializer) hoặc Problem Details
  N-->>B: HTML stream; client hydrate + TanStack Query
```

## 4. Luồng xác thực

```mermaid
sequenceDiagram
  participant W as Web
  participant A as API
  participant DB as DB
  W->>A: GET /auth/csrf
  A-->>W: Set-Cookie sv_csrf (đọc được bằng JS)
  W->>A: POST /auth/login + x-csrf-token
  A->>DB: argon2 verify; tạo Session + RefreshToken(hash)
  A-->>W: Set-Cookie sv_at (JWT 15') + sv_rt (path /api/v1/auth)
  Note over W,A: ... 15 phút sau, API trả 401
  W->>A: POST /auth/refresh (cookie sv_rt)
  A->>DB: token.usedAt? → nếu đã dùng: thu hồi cả Session (REFRESH_TOKEN_REUSED)
  A->>DB: đánh dấu usedAt, phát token mới cùng Session
  A-->>W: Set-Cookie sv_at + sv_rt mới
  W->>A: thử lại request ban đầu
```

- `customFetch` (api-client) gom các 401 đồng thời thành **một** lần refresh.
- `proxy.ts` refresh phía server khi access token hết hạn lúc điều hướng trang.
- App mobile dùng `POST /auth/pin-login`, nhận token trong body và gửi `Authorization: Bearer` (không cần CSRF) (D22).

## 5. Realtime & thông báo

```mermaid
flowchart LR
  UC[Use case] -->|publish| RT[RealtimeService] -->|Redis pub/sub servo:events| RT2[mọi instance API] -->|SSE| FE[Web / app]
  UC -->|NOTIFIER.notify| N[Notifications] -->|lưu DB + job BullMQ| Q[(queue notifications)]
  Q --> W[Worker] --> C1[InApp SSE] & C2[Email] & C3[Web Push]
```

Chi tiết: [NOTIFICATIONS.md](NOTIFICATIONS.md).

## 6. Frontend — feature-first

```
apps/web/src/
  app/[locale]/       # route mỏng: (public) (auth) (app) admin, layout, error, loading, not-found
  features/<feature>/ # api/ components/ hooks/ schemas/ server/ index.ts (public API)
  components/ui       # UI kit (shadcn tuỳ biến theo token) — không gọi API
  components/layout   # SiteHeader, AdminShell, QrShell…
  core/               # env, http server, session, providers, realtime, analytics, errors
  i18n/ messages/     # next-intl (vi mặc định không prefix, en dưới /en)
  proxy.ts            # locale + bảo vệ route (Next 16)
```

`eslint-plugin-boundaries` ép: `app` → `features/*/index.ts`, `components`, `core`, `lib`; feature không import feature khác; `components` không import `core`/api-client.

Dữ liệu: Server Component gọi `core/http/server.ts` (chuyển tiếp cookie); phần tương tác dùng hook orval + TanStack Query, realtime qua `useEventSource` rồi invalidate query.

## 7. Triển khai

```mermaid
flowchart LR
  LB[Reverse proxy / LB] --> WEB[web: next standalone]
  LB --> API[api: node dist/main.js]
  API --> PG[(PostgreSQL)]
  API --> R[(Redis)]
  WK[worker: node dist/worker.js] --> R & PG
  API --> S3[(S3)]
  WK --> SMTP[SMTP] & PUSH[Web Push]
```

- Image multi-stage, user non-root: `docker/api.Dockerfile`, `docker/web.Dockerfile`; mẫu `docker/compose.prod.yml`.
- Service `migrate` chạy `prisma migrate deploy` trước khi API khởi động.
