# Thêm một tính năng

Thứ tự luôn là: **contracts → Prisma → domain → use case → controller → `pnpm gen:api` → trang FE → test**.

## 1. Sinh khung

```bash
pnpm gen:feature supplier y      # y = sinh cả phần web, n = chỉ BE; bỏ tham số để được hỏi
```

Generator (`scripts/plop/plopfile.mjs`) tạo:

| Vị trí                                                              | Nội dung                                                                               |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `packages/contracts/src/supplier.ts` (+ export ở `index.ts`)        | `SupplierSchema`, `SupplierQuerySchema`, `Create/UpdateSupplierRequestSchema`          |
| `apps/api/prisma/schema.prisma`                                     | model `Supplier` (UUID v7, `createdAt/updatedAt/deletedAt`)                            |
| `apps/api/src/modules/supplier/domain/supplier.ts`                  | record + quy tắc nghiệp vụ (TS thuần)                                                  |
| `…/application/supplier.port.ts`                                    | interface repository + DI token `SUPPLIER_REPOSITORY`                                  |
| `…/application/supplier.service.ts` (+ `.spec.ts`)                  | use case list/get/create/update/remove/restore, test với repo in-memory                |
| `…/infrastructure/prisma-supplier.repository.ts`                    | hiện thực Prisma, cursor theo `id`, tham gia `UnitOfWork`                              |
| `…/presentation/supplier.controller.ts`                             | `/api/v1/supplier`, DTO `createZodDto`, `@ApiTags('supplier')`, MANAGER+               |
| `…/supplier.module.ts` + đăng ký trong `modules/feature-modules.ts` | bind port → impl                                                                       |
| `apps/web/src/features/supplier/`                                   | `api/queries.ts` (bọc hook orval), `components/supplier-list.tsx` (+ test), `index.ts` |

## 2. Hoàn thiện

```bash
pnpm --filter @servo/contracts build
pnpm db:migrate                  # đặt tên migration, vd. add-supplier
pnpm gen:api                     # openapi.json → hook useSupplierList, useSupplierCreate…
```

Rồi:

1. **Contracts**: sửa field thật, thêm mã lỗi mới vào `ErrorCode` nếu cần (kèm `ERROR_STATUS` ở `apps/api/src/core/errors/app-error.ts` và `errors.<CODE>` trong `apps/web/messages/*.json`).
2. **Domain**: đặt quy tắc nghiệp vụ trong `domain/` và ném `DomainError(ErrorCode.X)`. Không import Nest/Prisma.
3. **Use case**: thao tác nhiều bảng thì bọc `this.uow.run(() => …)` (`@Inject(UNIT_OF_WORK)`). Gọi tính năng khác qua port toàn cục (vd. `@Inject(NOTIFIER)`), phát realtime qua `RealtimeService`.
4. **Controller**: chỉnh quyền (`@Public()`, `@Roles(...)`), giữ `@ZodResponse` để OpenAPI có schema response. Endpoint public cần `@Throttle`.
5. **Web**: thêm route `apps/web/src/app/[locale]/…/page.tsx` (route mỏng, chỉ import `@/features/supplier`), chuỗi i18n ở cả `vi.json` và `en.json`, mục menu admin trong `ADMIN_NAV` nếu là trang quản trị. Xem [WEB.md](WEB.md).
6. **Seed**: thêm dữ liệu mẫu ở `apps/api/prisma/seed.ts` để màn hình có nội dung.
7. **Test**: unit (domain + use case), e2e API trong `apps/api/test/e2e/`, Playwright cho luồng chính trong `apps/web/e2e/`.

## 3. Kiểm tra trước khi commit

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm build
pnpm test:e2e                    # cần Docker
```

CI chặn nếu `openapi.json` / `packages/api-client/src/gen` không khớp với code (quên `pnpm gen:api`).
