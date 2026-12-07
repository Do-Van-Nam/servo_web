# Prompt: Dựng dự án web full-stack (Next.js + NestJS + PostgreSQL) từ bản thiết kế Claude Design

> Cách dùng: đặt file zip thiết kế vào thư mục gốc (ví dụ `design.zip`), mở Claude Code ở thư mục đó, bật **Plan mode** (Shift+Tab) rồi dán toàn bộ nội dung bên dưới. Sửa các mục trong `[...]` trước khi gửi.

---

## Bối cảnh

Bạn là senior full-stack engineer. Nhiệm vụ: từ file thiết kế `[Servo nhà hàng UIUX (1).zip]` (export từ Claude Design), dựng **một monorepo web full-stack chuẩn production** gồm frontend Next.js, backend NestJS, database PostgreSQL, code **đầy đủ tất cả màn hình** trong thiết kế cùng API thật phía sau. Dự án còn được dùng làm **template mẫu** cho các dự án sau, nên mọi cấu hình nền tảng phải hoàn chỉnh, có tài liệu và dễ tái sử dụng.

- Tên dự án: `[ten-du-an]` — domain dự kiến: `[example.com]`
- Ngôn ngữ UI: `[vi (mặc định), en]`
- Vai trò người dùng: `[ví dụ: user, admin]`
- Hệ điều hành dev: `[Windows / macOS]` — mọi script phải chạy được trên cả hai (không dùng cú pháp chỉ có ở bash trong npm scripts; dùng `cross-env` khi cần).

## Nguyên tắc làm việc

1. **Không đoán phiên bản thư viện.** Kiểm tra bản stable mới nhất và tài liệu chính thức trước khi cài.
2. Làm theo **từng phase**. Hết mỗi phase phải chạy `typecheck`, `lint`, `test`, `build` cho toàn monorepo và sửa hết lỗi, rồi **commit** (Conventional Commits).
3. Không để `any`, `// TODO` trống, code chết, `console.log`. Chỗ tạm thời ghi vào `docs/DECISIONS.md`.
4. Thiết kế mơ hồ thì ghi giả định vào `docs/DESIGN_ANALYSIS.md` và đi tiếp, chỉ dừng hỏi khi quyết định khó đảo ngược.
5. UI bám sát thiết kế: khoảng cách, màu, font, bo góc, shadow, icon, responsive (mobile / tablet / desktop) và mọi state (loading / empty / error / disabled / hover / focus).
6. Bảo mật mặc định: không commit secret, validate mọi input ở biên, không tin dữ liệu từ client.

## Tech stack (đã chốt)

| Hạng mục              | Lựa chọn                                                                                                                                                                                               |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Monorepo              | pnpm workspaces + Turborepo (cache task, chạy song song)                                                                                                                                               |
| Frontend              | Next.js (App Router, bản stable mới nhất), React Server Components, TypeScript `strict`                                                                                                                |
| Styling               | Tailwind CSS v4, design token dưới dạng CSS variables, shadcn/ui tuỳ biến theo token, next-themes (light/dark)                                                                                         |
| FE data               | Server Components fetch phía server; TanStack Query cho phần tương tác phía client; API client sinh tự động từ OpenAPI bằng orval                                                                      |
| FE form / i18n        | react-hook-form + zod; next-intl                                                                                                                                                                       |
| Backend               | NestJS (bản stable mới nhất), TypeScript `strict`                                                                                                                                                      |
| Database              | PostgreSQL + Prisma (migration, seed)                                                                                                                                                                  |
| Validation & contract | zod schema dùng chung trong `packages/contracts`, BE dùng qua `nestjs-zod`, sinh OpenAPI/Swagger, FE sinh client từ OpenAPI                                                                            |
| Auth                  | Access token ngắn hạn + refresh token xoay vòng (lưu hash trong DB), gửi qua cookie `httpOnly`, `secure`, `sameSite`; argon2 hash mật khẩu; RBAC bằng guard + decorator; quên mật khẩu, xác thực email |
| Cache / queue         | Redis + BullMQ (gửi email, thông báo, job nền)                                                                                                                                                         |
| Email                 | Nodemailer + React Email templates; Mailpit khi dev                                                                                                                                                    |
| File                  | S3-compatible storage (MinIO khi dev), upload bằng presigned URL                                                                                                                                       |
| Thông báo             | In-app notification (lưu DB, realtime qua SSE hoặc Socket.IO), email; Web Push (VAPID) dạng tuỳ chọn bật/tắt                                                                                           |
| Logging / monitoring  | nestjs-pino (JSON log, request id), Sentry cho FE và BE, health check bằng @nestjs/terminus                                                                                                            |
| Bảo mật BE            | helmet, CORS theo env, @nestjs/throttler, CSRF cho request dùng cookie, giới hạn kích thước body                                                                                                       |
| Env                   | Validate bằng zod (BE), `@t3-oss/env-nextjs` (FE); `.env.example` đầy đủ                                                                                                                               |
| Test                  | Vitest (unit, FE + packages), Jest hoặc Vitest cho Nest (chọn một, ghi DECISIONS), Supertest + Testcontainers Postgres cho e2e API, Playwright cho E2E web                                             |
| Chất lượng            | ESLint flat config dùng chung, Prettier, `eslint-plugin-boundaries`, husky + lint-staged + commitlint                                                                                                  |
| Hạ tầng               | Docker Compose cho dev (postgres, redis, minio, mailpit); Dockerfile multi-stage cho `api` và `web` (Next `output: standalone`); GitHub Actions CI                                                     |

## Cấu trúc monorepo

```
apps/
  web/                    # Next.js
  api/                    # NestJS
packages/
  contracts/              # zod schema request/response, enum, error code dùng chung FE–BE
  api-client/             # client + TanStack Query hooks sinh từ OpenAPI (orval)
  design-tokens/          # token gốc (JSON/TS) → sinh CSS variables + cấu hình Tailwind
  ui/                     # (tuỳ chọn) component dùng chung nếu sau này có thêm app web khác
  eslint-config/  tsconfig/
docker/                   # compose, init script
docs/
```

### Backend: Clean Architecture theo module

```
apps/api/src/
  main.ts  app.module.ts
  core/                   # config, logger, database (PrismaService), cache, queue, mail, storage,
                          # exception filters, interceptors, guards, decorators, pagination, Result/AppError
  modules/
    <feature>/
      domain/             # entity, value object, repository interface, domain error — TS thuần, không import Nest/Prisma
      application/        # use case (command/query), DTO dùng zod từ contracts, port interface
      infrastructure/     # Prisma repository impl, mapper, adapter gọi dịch vụ ngoài
      presentation/       # controller, request/response mapping, Swagger decorator
      <feature>.module.ts
```

Quy tắc:

- `domain` không phụ thuộc framework. `application` chỉ phụ thuộc `domain` và interface (port). `infrastructure` hiện thực port. `presentation` chỉ gọi use case.
- Bind interface → implementation bằng DI token của Nest trong `<feature>.module.ts`.
- Lỗi nghiệp vụ là domain error, được map sang HTTP bởi exception filter toàn cục theo chuẩn **RFC 9457 Problem Details**, có `code` lấy từ `packages/contracts`.
- Transaction qua unit-of-work hoặc Prisma interactive transaction bọc ở tầng application.
- Bảng có `createdAt`, `updatedAt`, soft delete (`deletedAt`) ở những chỗ hợp lý; ID dùng UUID v7 hoặc cuid2 (ghi DECISIONS).
- API có version (`/api/v1`), phân trang cursor cho list, filter/sort chuẩn hoá.

### Frontend: feature-first

```
apps/web/src/
  app/                    # route mỏng: [locale]/(public)/, (auth)/, (app)/, admin/, layout, error.tsx, loading.tsx, not-found.tsx
  features/
    <feature>/
      api/                # wrapper quanh hook sinh từ api-client, query keys
      components/
      hooks/
      schemas/            # zod form schema (tái sử dụng contracts)
      server/             # server actions / hàm fetch phía server
      index.ts            # public API
  components/ui/          # shadcn/ui đã tuỳ biến theo token
  core/                   # env, http (fetch server có cookie), auth session, i18n, providers, analytics, error reporting
  lib/  styles/
```

Quy tắc (ép bằng eslint-plugin-boundaries): `app/` chỉ import từ `features/*/index.ts`, `components`, `core`; feature không import nội bộ feature khác; component UI không gọi API trực tiếp.

## Phase 0 — Phân tích thiết kế (chỉ đọc, chưa code)

1. Giải nén `[design.zip]` vào `design/`, đọc toàn bộ file.
2. Viết `docs/DESIGN_ANALYSIS.md` gồm:
   - Danh sách **tất cả trang/màn**: route, quyền truy cập (public / đăng nhập / role), dữ liệu cần, state UI, hành động, render kiểu nào (SSR / SSG / ISR / client).
   - Sơ đồ điều hướng và luồng chính (mermaid).
   - **Design token**: palette → semantic token (`bg.primary`, `text.muted`, `border.subtle`…), typography scale, spacing, radius, shadow, breakpoint, font, icon set.
   - Danh sách component cần xây.
   - **Mô hình dữ liệu**: entity, quan hệ, ERD (mermaid).
   - **Danh sách API endpoint** theo module (method, path, quyền, request/response).
   - Giả định và chỗ thiếu.
3. Trình bày kế hoạch và chờ tôi duyệt rồi mới sang Phase 1.

## Phase 1 — Khởi tạo monorepo & hạ tầng dev

- pnpm workspaces, Turborepo pipeline (`dev`, `build`, `lint`, `typecheck`, `test`, `test:e2e`, `db:*`), tsconfig và eslint-config dùng chung, path alias.
- `docker/compose.yml`: postgres, redis, minio (tự tạo bucket), mailpit, kèm healthcheck. Script `pnpm infra:up` / `infra:down`.
- `pnpm dev` chạy web + api song song. Port, CORS, cookie domain cấu hình theo env.
- husky, lint-staged, commitlint, `.editorconfig`, `.nvmrc`, `.gitattributes` (xử lý xuống dòng CRLF/LF cho Windows).

## Phase 2 — Design tokens & UI kit

- `packages/design-tokens`: token gốc → sinh CSS variables (light/dark) + theme Tailwind v4. Không hardcode màu hay số trong component.
- Cài shadcn/ui, tuỳ biến toàn bộ theo token. Bổ sung component thiết kế yêu cầu: AppShell, Sidebar, Header, DataTable (sort / filter / phân trang), Form field, Modal / Drawer, Toast, Skeleton, EmptyState, ErrorState, Pagination, FileUpload, Avatar, Badge…
- Accessibility: focus ring, keyboard navigation, aria, contrast đạt WCAG AA.
- Trang `/dev/design-system` (chỉ ở development) hiển thị toàn bộ token và component.

## Phase 3 — Backend core

- Config module (validate env bằng zod), PrismaService, logger pino có request id, exception filter Problem Details, validation pipe từ zod, serialization response.
- Swagger tại `/api/docs` (tắt ở production hoặc bảo vệ bằng basic auth), xuất `openapi.json` bằng script để FE sinh client.
- helmet, CORS, throttler, CSRF, giới hạn body, graceful shutdown.
- Health check `/health` (db, redis), readiness/liveness.
- Redis cache, BullMQ queue + worker, mail service (React Email + Mailpit), storage service (presigned URL).
- Prisma schema + migration đầu tiên + `seed` (tài khoản admin, dữ liệu mẫu đủ để mọi màn có nội dung).

## Phase 4 — Auth & phân quyền

- Đăng ký, đăng nhập, đăng xuất, refresh token xoay vòng (phát hiện tái sử dụng token thì thu hồi cả chuỗi), xác thực email, quên / đặt lại mật khẩu, đổi mật khẩu, quản lý phiên đăng nhập.
- RBAC: decorator `@Roles()`, `@Public()`, guard toàn cục; (tuỳ chọn) permission chi tiết.
- FE: `middleware.ts` bảo vệ route, lấy session phía server, tự refresh khi hết hạn, chuyển về trang đích sau đăng nhập, ẩn/hiện UI theo quyền.
- (Để sẵn cấu trúc cho OAuth Google, chưa bật.)

## Phase 5 — Thông báo

- Module `notifications`: entity notification, đánh dấu đã đọc, đếm chưa đọc, cài đặt nhận thông báo theo loại và kênh (in-app / email / web push).
- Gửi qua queue (BullMQ), mỗi kênh là một adapter hiện thực chung một port `NotificationChannel`.
- Realtime: SSE hoặc Socket.IO (ghi DECISIONS) có xác thực, FE cập nhật badge và toast khi có thông báo mới, invalidate query liên quan.
- Web Push: VAPID key, service worker, xin quyền đúng thời điểm, lưu subscription; bấm thông báo mở đúng trang.
- Viết `docs/NOTIFICATIONS.md`: cấu trúc payload, cách thêm loại thông báo mới, cách test.

## Phase 6 — Code toàn bộ tính năng & màn hình

- Làm lần lượt **từng feature end-to-end**: contracts (zod) → Prisma model + migration → domain → use case → controller → sinh lại OpenAPI + api-client → trang và component FE → test.
- Mỗi trang: khớp thiết kế, responsive, đủ state, SEO metadata, `loading.tsx` / `error.tsx` phù hợp; list có phân trang, tìm kiếm, filter; form có validate, thông báo lỗi i18n, chống submit lặp; optimistic update ở chỗ hợp lý.
- Trang admin (nếu thiết kế có) dùng chung DataTable.
- Xong mỗi feature thì commit và đánh dấu tiến độ trong `docs/DESIGN_ANALYSIS.md`.

## Phase 7 — SEO, hiệu năng, quan sát

- `generateMetadata`, sitemap, robots, Open Graph image, canonical, hreflang cho đa ngôn ngữ.
- Tối ưu ảnh (`next/image`), font (`next/font`), bundle analyzer, Core Web Vitals.
- Sentry FE + BE (source map), abstraction `Analytics` (impl console khi dev).
- Security headers phía Next (CSP, HSTS, Referrer-Policy…).

## Phase 8 — Test, Docker & CI/CD

- Unit test: use case, domain, mapper, util, component quan trọng.
- E2E API: Supertest + Testcontainers Postgres, chạy migration thật.
- E2E web: Playwright cho đăng ký / đăng nhập, luồng chính, phân quyền, thông báo.
- Dockerfile multi-stage cho `api` và `web` (non-root user, image nhỏ), `docker/compose.prod.yml` mẫu, bước chạy `prisma migrate deploy` khi deploy.
- GitHub Actions: PR chạy lint + typecheck + test + build có cache Turborepo/pnpm, e2e chạy với service Postgres/Redis; workflow build và push image (để placeholder registry).

## Phase 9 — Tài liệu & đóng gói thành template

- `README.md`: yêu cầu môi trường, khởi động nhanh (`pnpm i` → `pnpm infra:up` → `pnpm db:migrate && pnpm db:seed` → `pnpm dev`), biến môi trường, lệnh thường dùng, deploy.
- `docs/ARCHITECTURE.md`: sơ đồ monorepo, tầng BE, luồng request, luồng auth (mermaid).
- `docs/ADD_FEATURE.md` + generator `pnpm gen:feature <name>` (plop): sinh module Nest đủ 4 tầng, zod contract, Prisma model mẫu, feature FE, test.
- `docs/NEW_PROJECT.md` + script `pnpm rename -- --name "X" --scope @x`: đổi tên dự án, package scope, brand token.
- `docs/DECISIONS.md`, `docs/NOTIFICATIONS.md`, `docs/SECURITY.md`.
- `CLAUDE.md` ở gốc (và `apps/web/CLAUDE.md`, `apps/api/CLAUDE.md` nếu cần): kiến trúc, quy ước đặt tên, lệnh hay dùng, luật bắt buộc (không import sai tầng, mọi input phải qua zod, không hardcode màu, cập nhật contracts trước khi sửa API…).

## Định nghĩa "hoàn thành"

- [ ] Mọi trang trong thiết kế đã code, khớp thiết kế ở light/dark và các breakpoint, chạy với dữ liệu thật từ API + seed.
- [ ] `pnpm lint`, `typecheck`, `test`, `test:e2e`, `build` đều pass trên toàn monorepo, chạy được trên Windows và macOS.
- [ ] Auth đầy đủ luồng, phân quyền đúng ở cả FE lẫn BE.
- [ ] Thông báo in-app realtime, email (xem được trên Mailpit) và web push hoạt động.
- [ ] `docker compose` dựng được toàn bộ stack production-like từ Dockerfile.
- [ ] Swagger đầy đủ, api-client sinh lại được bằng một lệnh.
- [ ] Đủ tài liệu ở Phase 9, generator và script rename chạy được.

Cuối cùng, gửi tôi bản tóm tắt: những gì đã làm, giả định đã đưa ra, việc tôi cần tự làm (Sentry DSN, SMTP thật, S3 thật, VAPID key production, domain, secret production…).
