# CLAUDE.md

Hướng dẫn cho Claude Code khi làm việc trong repo này. Đọc kèm `docs/ARCHITECTURE.md` và `docs/DECISIONS.md`.

## Dự án

Servo — web nhà hàng (site khách, QR tại bàn, quản trị, bếp) + API cho app nhân viên mobile.
Monorepo pnpm + Turborepo: `apps/web` (Next.js 16), `apps/api` (NestJS 11 + Prisma 7), `packages/{contracts,api-client,design-tokens,eslint-config,tsconfig}`.
UI tiếng Việt mặc định (`vi`, không prefix URL), tiếng Anh dưới `/en`.

## Lệnh

```bash
pnpm infra:up                      # docker: postgres, redis, S3 (RustFS), mailpit
pnpm db:migrate && pnpm db:seed
pnpm dev                           # web :3000, api :4000
pnpm lint && pnpm typecheck && pnpm test && pnpm build
pnpm test:e2e                      # cần Docker (Testcontainers) hoặc E2E_DATABASE_URL/E2E_REDIS_URL
pnpm gen:api                       # sau MỌI thay đổi API: openapi.json → @servo/api-client
pnpm --filter @servo/api test -- path/to/file.spec.ts   # chạy 1 file test
```

Hết mỗi thay đổi: chạy `typecheck`, `lint`, `test` của package bị ảnh hưởng (và `build` nếu đụng config). Commit theo Conventional Commits (commitlint chặn sai định dạng).

## Luật bắt buộc

1. **Contracts trước.** Đổi request/response/enum/mã lỗi → sửa `packages/contracts` trước, `pnpm --filter @servo/contracts build`, rồi API, rồi `pnpm gen:api`, rồi web. Không định nghĩa lại type API ở web.
2. **Mọi input qua zod** ở biên: API dùng `createZodDto(Schema)` từ contracts; form web dùng schema contracts (+ refine riêng nếu cần). Không tin số tiền/giá từ client — server luôn tính lại bằng `computeTotals`.
3. **Không import sai tầng** (API): `domain` thuần TS (không Nest/Prisma); `application` chỉ domain + port; `infrastructure` hiện thực port; `presentation` chỉ gọi use case. Gọi chéo module qua port toàn cục (vd. `NOTIFIER`), không import nội bộ module khác.
4. **Không import sai tầng** (web, eslint-plugin-boundaries ép): `app/` chỉ import `features/*/index.ts`, `components`, `core`, `lib`; feature không import feature khác; `components/` không gọi API.
5. **Lỗi**: ném `DomainError(ErrorCode.X)`; thêm mã mới vào `ErrorCode` (contracts) + `ERROR_STATUS` (api) + chuỗi `errors.X` trong `apps/web/messages/{vi,en}.json`.
6. **Không hardcode màu/khoảng cách** trong component: dùng utility sinh từ token (`bg-surface-1`, `text-text-secondary`…). Thêm token ở `packages/design-tokens`.
7. **i18n**: mọi chuỗi hiển thị nằm trong `messages/vi.json` + `messages/en.json` (cùng khoá). Thông báo lưu i18n key + params, không lưu câu đã dịch.
8. Không `any`, không `console.log`, không `// TODO` trống, không code chết. Việc tạm thời ghi vào `docs/DECISIONS.md` mục "Tạm thời".
9. Không đọc `process.env` ngoài `core/config` (API) / `core/env.ts` (web). Không commit `.env` hay secret.
10. Không đoán API thư viện: kiểm tra phiên bản đã cài trong `node_modules` (Next 16, Prisma 7, nestjs-zod 5 có thay đổi lớn so với tài liệu cũ).

## Quy ước đặt tên

- File: `kebab-case.ts`; class `PascalCase`; use case `<verb>-<noun>.use-case.ts` → `class VerbNounUseCase { execute() }`.
- Port: `<name>.port.ts` + DI token `export const X = Symbol('X')`; Prisma repo `prisma-<name>.repository.ts`.
- Controller route theo `docs/DESIGN_ANALYSIS.md §7`, `@ApiTags('<feature>')`, operationId `<Controller>_<method>` (orval đặt tên hook theo đó).
- Web: file `kebab-case.tsx` (export component `PascalCase`), hook `use-xxx.ts`, mỗi feature có `index.ts` là API công khai.
- Test: `*.spec.ts` (api, vitest), `*.test.ts(x)` (web/packages), e2e API `test/e2e/*.e2e-spec.ts`, Playwright `apps/web/e2e/*.spec.ts`.

## Thêm tính năng

`pnpm gen:feature <name>` rồi làm theo `docs/ADD_FEATURE.md`.
