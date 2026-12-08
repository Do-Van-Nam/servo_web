# Servo Web

Nền tảng web cho nhà hàng: **website khách hàng** (thực đơn, đặt bàn, giỏ hàng & theo dõi đơn), **gọi món QR tại bàn**, **web quản trị** (tổng quan, báo cáo, thực đơn, nhân sự, bàn & QR) và **màn hình bếp**. Cùng một API phục vụ app nhân viên trên mobile.

Monorepo: Next.js 16 · NestJS 11 · PostgreSQL + Prisma 7 · Redis + BullMQ · Tailwind v4. Repo cũng là **template** cho dự án mới — xem [docs/NEW_PROJECT.md](docs/NEW_PROJECT.md).

## Yêu cầu

| Công cụ        | Phiên bản                                     |
| -------------- | --------------------------------------------- |
| Node.js        | ≥ 24 (xem `.nvmrc`)                           |
| pnpm           | 12 (`corepack enable`)                        |
| Docker Desktop | để chạy Postgres, Redis, S3 (RustFS), Mailpit |

Chạy được trên Windows và macOS (script npm không dùng cú pháp riêng của bash).

## Khởi động nhanh

```bash
pnpm i
cp .env.example .env            # Windows PowerShell: Copy-Item .env.example .env
pnpm infra:up                   # postgres, redis, S3 RustFS (tự tạo bucket), mailpit
pnpm db:migrate && pnpm db:seed
pnpm dev                        # web http://localhost:3000 · api http://localhost:4000
```

| Địa chỉ                                 | Nội dung                                     |
| --------------------------------------- | -------------------------------------------- |
| http://localhost:3000                   | Website khách                                |
| http://localhost:3000/admin             | Quản trị (đăng nhập bằng tài khoản seed)     |
| http://localhost:3000/dev/design-system | Token + component (chỉ development)          |
| http://localhost:4000/api/docs          | Swagger                                      |
| http://localhost:4000/health            | Health check                                 |
| http://localhost:8025                   | Mailpit (email dev)                          |
| http://localhost:9001                   | Console S3 RustFS (`servo` / `servo-secret`) |

Tài khoản seed (mật khẩu mặc định `Servo@12345`, đổi bằng `SEED_ADMIN_*`): `admin@servo.local` (ADMIN) và nhân viên mẫu trong `apps/api/prisma/seed.ts`.

## Lệnh thường dùng

| Lệnh                                         | Việc                                                        |
| -------------------------------------------- | ----------------------------------------------------------- |
| `pnpm dev`                                   | web + api song song (watch)                                 |
| `pnpm build` / `lint` / `typecheck` / `test` | toàn monorepo qua Turborepo (có cache)                      |
| `pnpm test:e2e`                              | e2e API (Supertest + Testcontainers) và web (Playwright)    |
| `pnpm infra:up` / `infra:down`               | bật / tắt hạ tầng dev                                       |
| `pnpm db:migrate`                            | tạo/áp migration khi dev                                    |
| `pnpm db:deploy`                             | áp migration (production / CI)                              |
| `pnpm db:seed` / `db:reset` / `db:studio`    | seed, reset, Prisma Studio                                  |
| `pnpm gen:api`                               | xuất `openapi.json` từ API rồi sinh lại `@servo/api-client` |
| `pnpm gen:feature <name>`                    | sinh khung một tính năng (BE 4 tầng + contract + FE + test) |
| `pnpm rename -- --name X --scope @x`         | đổi tên dự án khi dùng làm template                         |
| `pnpm format`                                | Prettier                                                    |

## Biến môi trường

Một file `.env` ở gốc dùng chung cho cả hai app khi dev; mọi biến có mô tả trong [.env.example](.env.example).
API validate bằng zod (`apps/api/src/core/config/env.schema.ts`), web bằng `@t3-oss/env-nextjs` (`apps/web/src/core/env.ts`) — thiếu/sai biến là dừng khởi động với thông báo rõ ràng.

## Cấu trúc

```
apps/web        Next.js (App Router, feature-first)
apps/api        NestJS (Clean Architecture theo module)
packages/       contracts · api-client · design-tokens · eslint-config · tsconfig
docker/         compose dev/prod, Dockerfile
docs/           tài liệu
```

## Triển khai

```bash
cp docker/.env.prod.example docker/.env.prod     # điền secret thật
docker compose -f docker/compose.prod.yml --env-file docker/.env.prod up -d --build
```

Service `migrate` chạy `prisma migrate deploy` trước khi `api` khởi động; `worker` chạy BullMQ tách khỏi API. GitHub Actions: `.github/workflows/ci.yml` (lint, typecheck, test, build, e2e) và `docker.yml` (build & push image — đặt registry thật).

## Tài liệu

- [Kiến trúc](docs/ARCHITECTURE.md) · [Quyết định kỹ thuật](docs/DECISIONS.md) · [Bảo mật](docs/SECURITY.md)
- [Thông báo](docs/NOTIFICATIONS.md) · [Thêm tính năng](docs/ADD_FEATURE.md) · [Dự án mới từ template](docs/NEW_PROJECT.md)
- [Phân tích thiết kế & tiến độ](docs/DESIGN_ANALYSIS.md) · [Web](docs/WEB.md)
