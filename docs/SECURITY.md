# Bảo mật

Tóm tắt các lớp bảo vệ đang có và việc cần làm trước khi chạy production. Quyết định chi tiết: `docs/DECISIONS.md` (D20–D26).

## Xác thực & phiên

| Hạng mục                                                    | Cách làm                                                                                                                                                                               |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mật khẩu                                                    | argon2id; tối thiểu 8 ký tự, có chữ và số (`PasswordSchema` trong `@servo/contracts`).                                                                                                 |
| PIN nhân viên (app mobile)                                  | 4 số, argon2, duy nhất trong cùng vai trò; endpoint `POST /auth/pin-login` bị giới hạn tần suất chặt.                                                                                  |
| Access token                                                | JWT HS256 15 phút, cookie `sv_at` `httpOnly` + `sameSite=lax` + `secure` (production).                                                                                                 |
| Refresh token                                               | Chuỗi ngẫu nhiên, DB chỉ lưu SHA-256. Xoay vòng mỗi lần dùng. Dùng lại token cũ ⇒ thu hồi **cả chuỗi phiên** và trả `REFRESH_TOKEN_REUSED`. Cookie `sv_rt` chỉ gửi tới `/api/v1/auth`. |
| Token email (xác thực, đặt lại mật khẩu, lời mời nhân viên) | Ngẫu nhiên, lưu hash, dùng một lần, có hạn (48 giờ / 1 giờ). Đặt lại mật khẩu thu hồi mọi phiên.                                                                                       |
| Chống dò tài khoản                                          | `forgot-password` luôn trả 200; lỗi đăng nhập không nói rõ sai email hay mật khẩu.                                                                                                     |
| Phân quyền                                                  | Guard toàn cục: mặc định mọi route cần đăng nhập, mở bằng `@Public()`; `@Roles()` kiểm tra vai trò. `proxy.ts` phía web chỉ để điều hướng — quyền thật luôn kiểm tra ở API.            |

## Request

- **CSRF**: double-submit cookie (`sv_csrf` ký HMAC) ↔ header `x-csrf-token` cho mọi method không an toàn khi xác thực bằng cookie. Request dùng `Authorization: Bearer` (app mobile) không cần CSRF.
- **CORS**: allowlist từ `CORS_ORIGINS`, có `credentials`.
- **Rate limit**: `@nestjs/throttler` toàn cục, chặt hơn ở `/auth/*`, `/qr/*/call-staff`, đặt bàn và đặt món công khai.
- **Validate**: mọi body/query/param qua zod (`nestjs-zod`); response cũng serialize qua schema để không lộ trường thừa (ví dụ `passwordHash`).
- **Giới hạn body**: 1 MB JSON. Upload ảnh đi thẳng lên S3 bằng presigned PUT, giới hạn loại `image/*` và 5 MB.
- **Header**: `helmet` ở API; Next đặt CSP, HSTS (production), `Referrer-Policy`, `X-Content-Type-Options`, `Permissions-Policy`, `frame-ancestors 'none'`.
- **Lỗi**: Problem Details (RFC 9457), không trả stack trace; log có `requestId`, che cookie/authorization/password.

## Dữ liệu công khai theo token

- Theo dõi đơn khách vãng lai: `trackingToken` ngẫu nhiên đi kèm mã đơn; thiếu token ⇒ 404.
- QR tại bàn: `qrToken` ngẫu nhiên, xoay được (`POST /tables/:id/rotate-qr`) khi mã bị lộ. Chỉ đọc/ghi được đơn của bàn đó trong lượt phục vụ hiện tại.

## Checklist trước production

- [ ] Sinh `JWT_ACCESS_SECRET`, `CSRF_SECRET` mới (≥ 32 byte ngẫu nhiên), lưu trong secret manager.
- [ ] `COOKIE_SECURE=true`, `COOKIE_DOMAIN=.your-domain`, chạy sau HTTPS.
- [ ] `SWAGGER_ENABLED=false` hoặc đặt `SWAGGER_USER`/`SWAGGER_PASSWORD`.
- [ ] Đổi mật khẩu tài khoản seed (hoặc không chạy seed ở production).
- [ ] SMTP thật có SPF/DKIM; S3 bucket chỉ public thư mục ảnh; VAPID key riêng.
- [ ] Bật Sentry (`SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN`) và cảnh báo.
- [ ] Sao lưu Postgres định kỳ; Redis bật AOF.
- [ ] Bật Dependabot/Renovate và `pnpm audit` trong CI.

## Báo lỗ hổng

Gửi riêng cho nhóm phát triển (không mở issue công khai), kèm bước tái hiện. Chúng tôi phản hồi trong 3 ngày làm việc.
