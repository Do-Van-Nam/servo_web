# Quyết định kỹ thuật (ADR rút gọn)

Mỗi mục: quyết định — lý do — hệ quả. Mục "Tạm thời" ghi những chỗ cố ý chưa hoàn thiện.

## Phiên bản & công cụ

| #   | Quyết định                                                                           | Lý do                                                                                                                                                               |
| --- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | **NestJS 11.2** (không dùng 12)                                                      | `nestjs-zod@5.6` (bản mới nhất) chỉ khai báo peer `@nestjs/common ^10 \|\| ^11` và `@nestjs/swagger ≤ 11`. Lên Nest 12 khi nestjs-zod hỗ trợ.                       |
| D2  | **TypeScript 6.0.3** (không dùng 7.0)                                                | `typescript-eslint@8.74` yêu cầu `typescript < 6.1`.                                                                                                                |
| D3  | **Prisma 7.10.1** (bỏ qua `8.0.0-rc`)                                                | dist-tag `latest` của `prisma` đang trỏ RC; dùng bản stable mới nhất. Prisma 7: generator `prisma-client`, driver adapter `@prisma/adapter-pg`, `prisma.config.ts`. |
| D4  | pnpm 12 + Turborepo 2                                                                | Theo đề bài. Build script của dependency phải được duyệt trong `allowBuilds` (`pnpm-workspace.yaml`).                                                               |
| D5  | Gói dùng chung (`contracts`, `design-tokens`) build **dual ESM + CJS** bằng `tsdown` | API Nest chạy CommonJS, web chạy ESM. `api-client` xuất thẳng mã TS (chỉ web dùng, Next transpile).                                                                 |
| D6  | Test API bằng **Vitest** + `unplugin-swc` (không dùng Jest)                          | Một test runner cho cả monorepo; SWC giữ `emitDecoratorMetadata` cho DI của Nest.                                                                                   |
| D7  | Next 16 dùng **`proxy.ts`** thay `middleware.ts`                                     | Next 16 đổi tên middleware thành proxy (chạy Node runtime).                                                                                                         |

## Kiến trúc & dữ liệu

| #   | Quyết định                                                                                                            | Lý do / hệ quả                                                                                          |
| --- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| D10 | **UUID v7** sinh ở ứng dụng (`uuidv7`)                                                                                | Sắp xếp theo thời gian → cursor pagination ổn định bằng `id`, không lộ số lượng bản ghi.                |
| D11 | Cursor = `id` cuối trang (base64url của JSON `{id}` hoặc `{id, sortKey}`)                                             | API list trả `{ items, nextCursor }`.                                                                   |
| D12 | Số đơn / số hóa đơn dùng cột `number` autoincrement riêng                                                             | Mã người đọc: `1042`, `W1051` (web), `HD7412` (hóa đơn). Seed đặt sequence bắt đầu như thiết kế.        |
| D13 | Tiền là `Int` VND; VAT 8% tính trên tiền món, không tính trên phí giao                                                | `computeTotals` trong `@servo/contracts` dùng chung FE–BE; BE luôn tự tính lại, không tin số từ client. |
| D14 | Lỗi theo **RFC 9457 Problem Details** + `code` từ `ErrorCode` (contracts)                                             | FE map `code` → chuỗi i18n `errors.<CODE>`.                                                             |
| D15 | Transaction: use case nhận port `UnitOfWork` (`run(fn)`), hiện thực bằng Prisma interactive transaction               | Domain/application không biết Prisma.                                                                   |
| D16 | Soft delete cho `User`, `Dish`, `DiningTable`, `Category`; xóa trong UI có **hoàn tác 10 giây** (`POST /:id/restore`) | Đúng hành vi thiết kế, an toàn dữ liệu.                                                                 |

## Auth & bảo mật

| #   | Quyết định                                                                                                                                                                           | Chi tiết                                                                                                |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| D20 | Access token **JWT HS256** (thư viện `jose`), TTL 15 phút, cookie `sv_at` (`httpOnly`, `sameSite=lax`, `secure` theo env, `path=/`)                                                  | Server Component của Next đọc cookie và chuyển tiếp sang API.                                           |
| D21 | Refresh token: chuỗi ngẫu nhiên 48 byte, lưu **SHA-256 hash** trong bảng `Session`, cookie `sv_rt` (`httpOnly`, `path=/api/v1/auth`)                                                 | Xoay vòng mỗi lần refresh; dùng lại token đã xoay ⇒ thu hồi **cả family** (`ERR REFRESH_TOKEN_REUSED`). |
| D22 | App mobile (PIN login) nhận token trong body (`TokenAuthResponse`) và gửi `Authorization: Bearer`                                                                                    | Guard chấp nhận cả cookie lẫn Bearer. CSRF chỉ áp cho request xác thực bằng cookie.                     |
| D23 | CSRF: **double-submit cookie** — cookie `sv_csrf` (đọc được bằng JS, ký HMAC bằng `CSRF_SECRET`) phải khớp header `x-csrf-token` với mọi method không an toàn có cookie phiên        | Kèm `sameSite=lax` + CORS allowlist.                                                                    |
| D24 | Mật khẩu **argon2id**; PIN nhân viên cũng argon2 + duy nhất trong cùng role                                                                                                          |                                                                                                         |
| D25 | Web và API khác port nhưng **cùng site** (localhost / `example.com` + `api.example.com`) ⇒ cookie gửi được với `credentials: 'include'`; production đặt `COOKIE_DOMAIN=.example.com` |                                                                                                         |
| D26 | Proxy Next (`proxy.ts`) chỉ kiểm tra có phiên + role (giải mã JWT, không tin cho dữ liệu); quyền thật luôn kiểm tra ở API                                                            | Nếu access token hết hạn mà còn refresh cookie ⇒ proxy gọi `/auth/refresh` và đính `Set-Cookie` mới.    |

## Realtime, queue, thông báo

| #   | Quyết định                                                                                                                                                                                          | Lý do                                                                                                                                                      |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D30 | Realtime bằng **SSE** (không dùng Socket.IO)                                                                                                                                                        | Luồng chủ yếu server → client; SSE đi qua HTTP thường, tự reconnect, xác thực bằng cookie sẵn có, không cần sticky session. Client gửi hành động qua REST. |
| D31 | Fan-out giữa các instance API qua **Redis pub/sub** (`servo:events`)                                                                                                                                | Scale ngang được.                                                                                                                                          |
| D32 | Thông báo: use case ghi `Notification` vào DB rồi đẩy job BullMQ `notifications`; worker gọi lần lượt các adapter `NotificationChannel` (in-app SSE, email, web push) theo `NotificationPreference` | Mỗi kênh độc lập, retry riêng.                                                                                                                             |
| D33 | Nội dung thông báo lưu **i18n key + params**, không lưu câu đã dịch                                                                                                                                 | Hiển thị đúng ngôn ngữ người đọc. Email/push render theo `user.locale`.                                                                                    |

## FE

| #   | Quyết định                                                                                                                             | Lý do                                                    |
| --- | -------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| D40 | next-intl, `localePrefix: 'as-needed'` — `vi` không prefix, `en` dưới `/en`                                                            | URL tiếng Việt gọn; hreflang rõ ràng.                    |
| D41 | Giỏ hàng web và giỏ QR lưu **localStorage** (theo bàn với QR)                                                                          | Không cần đăng nhập; giá luôn tính lại ở server khi đặt. |
| D42 | Server Component gọi API bằng `fetch` phía server (`core/http/server.ts`, chuyển tiếp cookie); client dùng hook orval + TanStack Query | Đúng đề bài.                                             |
| D43 | Biểu đồ vẽ bằng CSS (flex bar) như thiết kế, không thêm thư viện chart                                                                 | Thiết kế chỉ có cột/thanh đơn giản.                      |

## Tạm thời / cần làm khi lên production

(cập nhật trong quá trình làm)
