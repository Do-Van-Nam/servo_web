# apps/web — hướng dẫn cho người dựng trang

Next 16 (App Router, `proxy.ts`), next-intl 4 (`next/root-params`), Tailwind v4 + `@servo/design-tokens`,
radix-ui, TanStack Query 5, react-hook-form + zod (`@servo/contracts`).

## Lệnh

```bash
pnpm --filter @servo/web dev          # http://localhost:3000
pnpm --filter @servo/web typecheck    # next typegen && tsc --noEmit
pnpm --filter @servo/web lint
pnpm --filter @servo/web test         # vitest (jsdom)
pnpm --filter @servo/web test:e2e     # playwright (cần `pnpm build && pnpm start` hoặc server đang chạy)
SKIP_ENV_VALIDATION=true pnpm --filter @servo/web build
```

Biến môi trường đọc từ `.env` ở gốc monorepo (xem `.env.example`), khai báo trong `src/core/env.ts`.
Sentry chỉ bật khi có `NEXT_PUBLIC_SENTRY_DSN` / `SENTRY_DSN`.

## Cấu trúc & luật import (eslint-plugin-boundaries)

```
src/
  app/          route (mỏng): đọc params, gọi feature, ghép layout
  features/<x>/ api/ hooks/ components/ schemas/ lib/ + index.ts (public API)
  components/   ui/ (UI kit) + layout/ — chỉ render props, KHÔNG gọi API
  core/         env, http/server, auth/session, providers, realtime, analytics, errors
  i18n/         routing, navigation, request
  lib/          hàm thuần (cn, safeNextPath, route-access)
  proxy.ts      locale + chặn route thô (D26)
```

| từ                                       | được import                                                               |
| ---------------------------------------- | ------------------------------------------------------------------------- |
| app                                      | features (chỉ `index.ts`), components, core, lib, styles, i18n            |
| features                                 | chính feature đó, components, core, lib, i18n — không import feature khác |
| components                               | components, lib, i18n (cấm `@servo/api-client`)                           |
| core                                     | core, lib, i18n                                                           |
| root (`proxy.ts`, `instrumentation*.ts`) | core, lib, i18n                                                           |

Không `any`, không `console.*` (dùng `core/analytics` / `reportError`), không comment TODO.

## Thêm một trang

1. Tạo `src/app/[locale]/(site|auth)/<route>/page.tsx` hoặc `src/app/[locale]/admin/...`.
2. Locale lấy tự động qua `next/root-params` — **không** cần `setRequestLocale`, không cần đọc `params.locale`.
   `getTranslations('ns')` / `useTranslations('ns')` dùng trực tiếp.
3. Metadata: `export async function generateMetadata() { const t = await getTranslations('x'); return { title: t('metaTitle') }; }`
   (layout gốc đặt template `%s · Servo`).
4. Kiểu params: `PageProps<'/[locale]/menu/[slug]'>` / `LayoutProps<...>` (sinh bởi `next typegen`).
5. Link/điều hướng: luôn dùng `Link`, `useRouter`, `redirect`, `getPathname` từ `@/i18n/navigation`
   (vi không có tiền tố, en là `/en/...` — D40). `typedRoutes` không bật.
6. Trang admin: **không tự đặt `<h1>`** — `AdminShell` render h1 từ `admin.titles.<section>`.
   Section mới → thêm vào `ADMIN_NAV` (`components/layout/admin-shell.tsx`) + key `admin.nav.*`, `admin.titles.*`.
7. Component dùng `useSearchParams` phải bọc `<Suspense>` trong page.

## Phân quyền

- `proxy.ts` chỉ **giải mã** JWT `sv_at` (không tin) để chuyển hướng sớm. Quy tắc ở `lib/route-access.ts#requiredRoles`:
  `/admin/kitchen` → KITCHEN_ROLES, `/admin/**` → MANAGEMENT_ROLES, `/account`, `/notifications` → đăng nhập.
- Kiểm tra thật khi render: `await requireUser(await currentPath('/fallback'), ROLES?)` (`@/core/auth/session`) —
  redirect `/login?next=` hoặc `/forbidden`. Đã có sẵn ở `(member)/layout`, `admin/layout`, `admin/(management)/layout`.
- `getSession()` (cache theo request) khi chỉ cần biết ai đang đăng nhập. Trang công khai **không** gọi nó
  (để giữ static) — header dùng `AccountButton` phía client.
- D27: cookie refresh `sv_rt` có path `/api/v1/auth`, web không thấy → trang login tự `refreshSession()` im lặng.

## Gọi API

- Client: hook TanStack Query trong `features/<x>/api|hooks`, dùng hàm sinh từ `@servo/api-client`
  (đã `configureApiClient` trong `Providers`; 401 → `/login?next=…&expired=1`). Retry chỉ lỗi mạng/429/5xx.
- Server: `serverFetch<T>(path, { next: { revalidate, tags } , withCookies })` / `serverFetchOrNull` (`@/core/http/server`).
- Lỗi: `useErrorMessage()(error)` → câu đã dịch (`errors.<CODE>`); form: `applyProblemFieldErrors(error, form.setError, fields)`;
  báo Sentry: `reportError(error)` (bỏ qua 4xx).
- Realtime: `useEventSource('/realtime/...', { ORDER_CREATED: (data) => … }, { enabled })` — tự reconnect, backoff ≤ 30s.

## Form

```tsx
const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues });
<Form {...form}>
  <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
    <FormField
      control={form.control}
      name="email"
      render={({ field }) => (
        <FormItem>
          <FormLabel>{t('email')}</FormLabel>
          <FormControl>
            <Input {...field} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  </form>
</Form>;
```

`FormMessage` dịch qua `validation.<key>`: message zod của contracts (`invalid_phone`…) → mã issue (`too_small`) → `invalid`.

## i18n

- `messages/vi.json` là nguồn kiểu (`Messages` trong `src/i18n/global.d.ts`); `en.json` phải cùng key và cùng tham số
  ICU — `src/i18n/messages.test.ts` kiểm tra.
- Enum hiển thị: `t('enums.orderStatus.<STATUS>')`, chip trạng thái dùng `<StatusChip kind="order" value={…} />`.
- Ngày giờ: `useFormatter()` (timeZone `Asia/Ho_Chi_Minh`). Tiền: `formatMoney(amount, locale)` từ contracts.

## Giỏ hàng (D41)

`useCart(scope)` từ `@/features/cart` — scope `'web'` hoặc `` `qr:${token}` ``, lưu localStorage `servo:cart:<scope>`,
đồng bộ giữa tab. Giá luôn lấy lại từ API khi checkout.

## UI kit (`@/components/ui/*`)

| Component                                                | Props chính                                                                                                                                                    |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Button` / `buttonVariants`                              | `variant` primary·secondary·accent·accent-soft·outline·danger·ghost·link; `size` sm·md·lg·block·icon·icon-sm; `asChild`, `loading`                             |
| `Spinner`                                                | `className`                                                                                                                                                    |
| `Segmented<T>`                                           | `options {value,label}[]`, `value`, `onValueChange`, `label`, `size` xs·sm·md, `tone` inverse·accent·surface, `surface` 1·2, `fill`                            |
| `ChoiceChips<T>`, `Chip`                                 | `options`, `value`/`multiple`, `onValueChange`, `label`, `size` sm–xl, `tone` accent·note, `scroll`                                                            |
| `Input`, `Textarea`, `fieldClass`                        | props DOM chuẩn                                                                                                                                                |
| `Select*`                                                | radix Select: `Select`, `SelectTrigger`, `SelectValue`, `SelectContent`, `SelectItem`, `SelectGroup`                                                           |
| `Label`, `FieldHeading`                                  | —                                                                                                                                                              |
| `Form*`                                                  | `Form`, `FormField`, `FormItem`, `FormLabel`, `FormControl`, `FormDescription`, `FormMessage`, `validationKey`                                                 |
| `Card`, `CardHeader`, `CardTitle`, `CardMeta`, `Divider` | `radius` sheet·card·panel·row; `padding` none…xl                                                                                                               |
| `Badge`, `StatusChip`                                    | `tone` neutral·muted·accent·success·warning·danger·pink·danger-solid, `size` xs–lg; `StatusChip kind` order·table·role·reservation + `value`                   |
| `Avatar`                                                 | `name`, `size` sm·md·lg, `tone`                                                                                                                                |
| `Dialog*`, `Sheet*`                                      | radix Dialog; `SheetContent` = bottom sheet có grabber                                                                                                         |
| `toast`, `Toaster`                                       | `toast.success/error/info(msg, { action, duration, id })`; action Undo giữ 10s                                                                                 |
| `Skeleton`, `EmptyState`, `ErrorState`, `LoadMore`       | `EmptyState variant` card·plain; `ErrorState onRetry`                                                                                                          |
| `DataTable<T>`                                           | `columns {id,header,cell,width,align,sortValue,srHeader}`, `rows`, `rowKey`, `label`, `loading`, `empty`, `hasMore`, `onLoadMore`, `sortLabels`, `initialSort` |
| `QuantityStepper`                                        | `value`, `onChange`, `min`, `max`, `label`, `decreaseLabel`, `increaseLabel`, `format`, `variant` pill·square·sheet·large                                      |
| `ProgressBar`, `BarChart`, `StatCard`                    | CSS bar (D43): `BarChart data {key,label,value,valueLabel}`, `size`, `dense`, `formatValue`; `StatCard label,value,delta,tone`                                 |
| `Stepper`                                                | `steps {label,sub,state done·current·todo}[]`, `label`                                                                                                         |
| `ImageSlot`                                              | `src`, `alt`, `placeholder`, `aspect` 4/3·1/1, `sizes`, `priority` (→ `preload`)                                                                               |
| `FileUpload`                                             | `value`, `onChange({key,url}                                                                                                                                   | null)`, `presign(file)`, `onError`, `labels`, `accept`, `maxBytes` |
| `ThemeToggle`, `LocaleToggle`, `CartBar`                 | `CartBar count,label,amount,sublabel,variant pill·block,onClick`                                                                                               |

Layout: `SiteHeader`, `SiteFooter`, `QrShell`, `AdminShell`, `SkipLink` (`@/components/layout/*`).
Xem tất cả ở `/dev/design-system` (chỉ chạy ở dev).

## Token / Tailwind

Chỉ dùng utility sinh từ token: màu `bg-surface-1`, `text-secondary`, `border-subtle`…; bo góc `rounded-pill|sheet|card|panel|row|field|tile|thumb`;
chữ `text-display…text-micro`; `tracking-label`; breakpoint `wide:` (900px); container `max-w-form|site|admin|…`;
animation `animate-sw-in|sheet|pop|toast|spin|skeleton` (không có `animate-pulse`); lưới `grid-fit-N` / `grid-fill-N` (N×4px).
Không ghép tên class động (`text-${x}`) — Tailwind không sinh được.
