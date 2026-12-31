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

| #   | Quyết định                                                                                                                                                                                             | Lý do                                                                                                          |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| D40 | next-intl, `localePrefix: 'as-needed'` — `vi` không prefix, `en` dưới `/en`                                                                                                                            | URL tiếng Việt gọn; hreflang rõ ràng.                                                                          |
| D41 | Giỏ hàng web và giỏ QR lưu **localStorage** (theo bàn với QR)                                                                                                                                          | Không cần đăng nhập; giá luôn tính lại ở server khi đặt.                                                       |
| D42 | Server Component gọi API bằng `fetch` phía server (`core/http/server.ts`, chuyển tiếp cookie); client dùng hook orval + TanStack Query                                                                 | Đúng đề bài.                                                                                                   |
| D43 | Biểu đồ vẽ bằng CSS (flex bar) như thiết kế, không thêm thư viện chart                                                                                                                                 | Thiết kế chỉ có cột/thanh đơn giản.                                                                            |
| D70 | `proxy.ts` (Next 16) gắn header `x-servo-pathname` (path không locale) để layout server biết trang hiện tại; locale đọc qua `next/root-params`                                                         | Layout không nhận `pathname`; tránh truyền qua client.                                                         |
| D71 | Proxy thử `POST /auth/refresh` khi access cookie hết hạn; không được (cookie refresh khác origin, D27) thì trang login tự refresh im lặng rồi quay lại `next`                                          | Không bắt đăng nhập lại khi phiên còn hạn.                                                                     |
| D72 | Text thông báo in-app dựng ở client từ `type` + `params` (`use-notification-text.ts`, chuỗi trong `messages/*.json`)                                                                                   | Đổi ngôn ngữ là đổi luôn lịch sử thông báo; server chỉ dựng text cho email/push.                               |
| D73 | `cn()` dùng `extendTailwindMerge` với tên token (màu, cỡ chữ, tracking, radius, shadow) lấy từ `@servo/design-tokens`                                                                                  | Mặc định tailwind-merge coi `text-on-inverse` là cỡ chữ và xoá nó khi có `text-body` → nút primary mất chữ.    |
| D74 | `@tanstack/react-query` là `peerDependency` của `@servo/api-client`                                                                                                                                    | Hai bản trong cây phụ thuộc → hai React context → "No QueryClient set".                                        |
| D75 | Playwright chạy `locale: 'vi-VN'`, timezone `Asia/Ho_Chi_Minh`; API phục vụ Playwright chạy với `THROTTLE_ENABLED=false`; spec không giả định dữ liệu trống (chọn bàn/ngày còn trống, scope theo vùng) | Chạy lặp lại trên cùng DB seed và song song desktop + mobile.                                                  |
| D76 | Deploy: web Vercel, API + Redis trên Render (`render.yaml`), DB Neon (`DIRECT_URL` cho migrate). Khi `NEXT_PUBLIC_API_URL` cùng origin với site, Next rewrite sang `API_INTERNAL_URL`                  | Hai domain `*.vercel.app` / `*.onrender.com` khác site nên cookie `SameSite=Lax` không gửi được nếu gọi thẳng. |

## Auth chi tiết

| #   | Quyết định                                                                                                                                                                                                    |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D50 | Access token JWT stateless 15': phiên bị thu hồi còn hiệu lực tối đa 15 phút (chấp nhận đổi lấy không phải tra DB mỗi request).                                                                               |
| D51 | Refresh không có grace period; hai refresh đồng thời ⇒ thu hồi cả family. Client chống bằng single-flight (`refreshSession`) và proxy chỉ refresh khi điều hướng.                                             |
| D52 | `/auth/refresh` trả token trong body khi client gửi `refreshToken` trong body (mobile), còn lại qua cookie. CSRF cookie cấp mới mỗi lần đăng nhập/refresh.                                                    |
| D53 | Login luôn chạy argon2 verify (hash giả khi không có user) để không lộ email tồn tại; forgot-password / resend-verification luôn trả OK.                                                                      |
| D54 | Verification token: SHA-256, dùng 1 lần; TTL xác thực email 24h, reset 1h, mời nhân viên 7 ngày; tạo token mới vô hiệu token cũ cùng loại; reset-password nhận cả STAFF_INVITE và đánh dấu email đã xác thực. |
| D55 | OAuth Google: port `OAuthProvider` + khung có sẵn, chưa bật (xem `modules/auth/infrastructure/oauth/oauth-provider.port.ts`).                                                                                 |
| D56 | Đổi role nhân viên ⇒ thu hồi mọi phiên của người đó.                                                                                                                                                          |

## Nghiệp vụ

| #   | Quyết định                                                                                                                                                                            |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D60 | Múi giờ `Asia/Ho_Chi_Minh` coi là UTC+7 cố định (VN không có DST); chia bucket giờ/ngày ở TypeScript (không phụ thuộc timezone DB, unit test được).                                   |
| D61 | Báo cáo: `today` = cả ngày địa phương so với hôm qua, bucket giờ 10–21; `7d`/`30d` = N ngày gần nhất so với N ngày trước. Biểu đồ tổng quan 11–18.                                    |
| D62 | Doanh thu = Payment tại bàn + đơn web PAID (theo thời điểm tạo đơn). Số đơn = mọi đơn không huỷ trong kỳ. Theo danh mục / top món dùng snapshot món của đơn đã thanh toán, trước VAT. |
| D63 | Hoá đơn bàn = các đơn dine-in chưa thanh toán, chưa huỷ; một Payment tất toán tất cả, bàn → FREE. Gọi thêm món khi bàn BILLING vẫn giữ BILLING.                                       |
| D64 | ORDER_LATE gửi đúng một lần mỗi đơn (dedupe Redis `SET NX` 24h), cron mỗi phút chỉ chạy ở tiến trình có `RUN_WORKERS`.                                                                |
| D65 | Cookie `sv_orders`: tối đa 20 cặp `{code, token}` (base64url JSON); DB chỉ lưu SHA-256 của token. Link theo dõi trong email theo locale `Accept-Language`.                            |
| D66 | Đặt bàn giữ bàn ± `reservationHoldMinutes` quanh khung giờ, chọn bàn nhỏ nhất đủ chỗ; mã `DB####` thử lại khi trùng.                                                                  |
| D67 | ORDER_READY: gửi waiter tạo đơn POS; mọi WAITER với đơn QR; khách (nếu đã đăng nhập) với đơn web.                                                                                     |
| D68 | Bảng `Notification` luôn lưu (lịch sử in-app); tuỳ chọn IN_APP chỉ bật/tắt đẩy realtime. Text email/push phía server ở `notification-messages.ts`.                                    |
| D69 | Tiến trình `dist/worker.js` riêng; khi tách đặt `RUN_WORKERS=false` cho API.                                                                                                          |

## Tạm thời / cần làm khi lên production

- **Rate limit** dùng storage in-memory của `@nestjs/throttler` — chạy nhiều instance API cần chuyển sang storage Redis. Route đăng nhập/mật khẩu 10 req/phút, route gửi mail 5 req/phút.
- **Đặt bàn đồng thời**: hai request cùng lúc cho bàn cuối cùng chưa được khoá serializable — có thể double-book trong cửa sổ rất ngắn.
- **Thanh toán online**: port `PaymentGateway` chưa nối cổng thật; đơn web `UNPAID` tới khi nhân viên xác nhận.
- **SMS** đặt bàn: adapter dev chỉ ghi log (`SmsSender`).
- Endpoint hành động `POST` (accept, request-bill…) trả 201 (mặc định của Nest).

(cập nhật trong quá trình làm)
