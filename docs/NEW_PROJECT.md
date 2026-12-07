# Dùng repo này làm template cho dự án mới

## 1. Sao chép

```bash
git clone <repo-này> my-app && cd my-app
rm -rf .git design && git init
```

Xoá luôn `docs/DESIGN_ANALYSIS.md` (đặc thù Servo) hoặc viết lại cho thiết kế mới.

## 2. Đổi tên & thương hiệu

```bash
pnpm rename -- --name "Bistro" --scope @bistro --accent "#2F6FED" --dry-run   # xem trước
pnpm rename -- --name "Bistro" --scope @bistro --accent "#2F6FED"
pnpm install && pnpm build
```

Script (`scripts/rename.mjs`) thay:

| Từ                           | Thành                          | Ở đâu                                    |
| ---------------------------- | ------------------------------ | ---------------------------------------- |
| `@servo/*`                   | `@bistro/*`                    | package.json, import, config, tài liệu   |
| `Servo`                      | `Bistro`                       | i18n, metadata, email, tài liệu          |
| `servo-web`, `servo-dev`…    | `bistro`, `bistro-dev`…        | tên package gốc, project compose, bucket |
| `postgresql://servo@…/servo` | `postgresql://bistro@…/bistro` | `.env.example`, compose, CI              |
| `servo.local`                | `bistro.local`                 | email seed, MAIL_FROM                    |
| `#3D4A99` (accent)           | `--accent`                     | `packages/design-tokens/src/tokens.ts`   |

Sau khi đổi, kiểm tra thủ công: logo/tagline trong `apps/web/messages/*.json`, favicon & OG image trong `apps/web/src/app`, palette còn lại trong `tokens.ts`.

## 3. Thay design token

1. Sửa `packages/design-tokens/src/tokens.ts` (palette → semantic light/dark, radius, type scale).
2. `pnpm --filter @servo/design-tokens build` (sinh `dist/tokens.css`). Test `tokens.test.ts` kiểm tra độ tương phản WCAG AA của các cặp chữ/nền chính.
3. Mở `/dev/design-system` (chỉ chạy ở development) để soát mọi component ở hai theme.

## 4. Dọn nghiệp vụ mẫu

Tính năng nhà hàng nằm gọn trong:

- `packages/contracts/src/{menu,tables,orders,qr,payments,reservations,analytics,settings}.ts`
- `apps/api/src/modules/{menu,tables,orders,qr,payments,reservations,analytics,settings,uploads,events}`
- `apps/web/src/features/*` tương ứng và route trong `apps/web/src/app/[locale]`
- Model Prisma tương ứng trong `apps/api/prisma/schema.prisma` + `prisma/seed.ts`

Giữ lại phần nền: `auth`, `staff` (đổi thành quản lý user), `notifications`, `uploads`, toàn bộ `core/`, UI kit, i18n, proxy.

Sau khi xoá model: `pnpm --filter @servo/api exec prisma migrate dev --name reset-domain` (hoặc xoá thư mục `prisma/migrations` và tạo migration `init` mới khi dự án chưa có dữ liệu thật).

## 5. Thêm tính năng mới

`pnpm gen:feature <name>` — xem [ADD_FEATURE.md](ADD_FEATURE.md).

## 6. Biến môi trường & dịch vụ cần chuẩn bị cho production

| Mục              | Biến                                                                                                  |
| ---------------- | ----------------------------------------------------------------------------------------------------- |
| Domain & cookie  | `WEB_PUBLIC_URL`, `API_PUBLIC_URL`, `CORS_ORIGINS`, `COOKIE_DOMAIN`, `COOKIE_SECURE=true`             |
| Secret           | `JWT_ACCESS_SECRET`, `CSRF_SECRET` (≥ 32 ký tự ngẫu nhiên; API từ chối khởi động nếu còn `change-me`) |
| Database / Redis | `DATABASE_URL`, `REDIS_URL`                                                                           |
| SMTP             | `SMTP_*`, `MAIL_FROM`                                                                                 |
| S3               | `S3_*` (bucket public-read cho ảnh hoặc CDN phía trước)                                               |
| Web Push         | `WEB_PUSH_ENABLED`, `VAPID_*`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`                                         |
| Sentry           | `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN` (upload source map khi build)             |
| Swagger          | `SWAGGER_ENABLED=false` hoặc đặt `SWAGGER_USER/PASSWORD`                                              |

Xem thêm [SECURITY.md](SECURITY.md) và [DECISIONS.md](DECISIONS.md).
