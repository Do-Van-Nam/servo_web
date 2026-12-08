# Thông báo (notifications)

Module: `apps/api/src/modules/notifications` (D30–D33). Mọi feature phát thông báo qua port
`Notifier` (`apps/api/src/core/notify/notifier.port.ts`), không gọi trực tiếp module notifications.

## Luồng

```mermaid
sequenceDiagram
  participant F as Use case (orders, qr, auth…)
  participant N as NotifyService (Notifier)
  participant DB as Postgres
  participant Q as BullMQ "notifications"
  participant W as NotificationProcessor
  participant C as Channel adapters
  F->>N: notify({ type, recipients, params, link })
  N->>DB: resolve recipients (userIds ∪ active users of roles) + preferences
  N->>DB: INSERT Notification (1 row / recipient = lịch sử in-app)
  N->>Q: 1 job / (notification, channel)  jobId = "<id>-<channel>" (BullMQ cấm ":" trong jobId)
  Q->>W: job
  W->>C: InAppChannel | EmailChannel | WebPushChannel
  C-->>C: SSE notification.created / Mailpit / Web Push
```

- `notify()` **không bao giờ throw**: lỗi được log, nghiệp vụ gọi nó không bị hỏng. Gọi **sau** khi
  transaction nghiệp vụ đã commit.
- Mỗi kênh là một job riêng ⇒ retry độc lập (5 lần, backoff mũ). Redis sập ⇒ giao ngay trong
  request (best effort, không retry).
- Kênh được chọn bởi `resolveChannels()` (`domain/preferences.ts`): tùy chọn người dùng (chỉ lưu
  override) + khả năng nhận (PUSH cần ≥ 1 subscription và `WEB_PUSH_ENABLED`).

Mặc định:

| Loại                   | IN_APP | EMAIL | PUSH |
| ---------------------- | :----: | :---: | :--: |
| `ORDER_CREATED`        |   ✓    |       |      |
| `ORDER_READY`          |   ✓    |       |  ✓   |
| `ORDER_LATE`           |   ✓    |       |  ✓   |
| `TABLE_CALL_STAFF`     |   ✓    |       |  ✓   |
| `TABLE_BILL_REQUESTED` |   ✓    |       |  ✓   |
| `RESERVATION_CREATED`  |   ✓    |   ✓   |      |
| `ACCOUNT_SECURITY`     |   ✓    |   ✓   |      |

## Payload

Bản ghi lưu **i18n key + params** (D33), không lưu câu đã dịch.

```ts
// NotifyCommand (core/notify/notifier.port.ts)
{ type: 'ORDER_READY', recipients: { roles: ['WAITER'], userIds?: [...] },
  params: { code: '1045', table: 'B05' }, link: '/admin/kitchen' }

// API / SSE — NotificationSchema (@servo/contracts)
{ id, type, params, link, readAt, createdAt }

// SSE event `notification.created` trên GET /api/v1/notifications/events
{ notification: Notification, unread: number }

// Web Push — WebPushPayloadSchema (service worker `push` event)
{ id, type, title, body, url }   // url đã có tiền tố /en với người dùng tiếng Anh
```

Với các loại `ORDER_*`, text hiển thị dùng `where` suy ra từ `table` ("Bàn B05" hoặc "Đơn online").

Params theo loại (web dùng key `notifications.<TYPE>.title|body` với cùng params):

| Loại                   | Params                                      |
| ---------------------- | ------------------------------------------- |
| `ORDER_CREATED`        | `code`, `table` (`''` với đơn web)          |
| `ORDER_READY`          | `code`, `table`                             |
| `ORDER_LATE`           | `code`, `table`, `minutes`                  |
| `TABLE_CALL_STAFF`     | `table`                                     |
| `TABLE_BILL_REQUESTED` | `table` (tuỳ chọn `total`: số VND)          |
| `RESERVATION_CREATED`  | `code`, `name`, `partySize`, `time`, `date` |
| `ACCOUNT_SECURITY`     | `event` (`password_changed`)                |

## API

| Method & path                                                   | Mô tả                                   |
| --------------------------------------------------------------- | --------------------------------------- |
| `GET /notifications?cursor=&limit=&unread=`                     | danh sách (cursor, mới nhất trước)      |
| `GET /notifications/unread-count`                               | `{ count }`                             |
| `POST /notifications/:id/read` · `POST /notifications/read-all` | trả `{ count }` chưa đọc còn lại        |
| `GET /notifications/events`                                     | SSE (cookie), heartbeat `ping` mỗi 25 s |
| `GET/PUT /me/notification-prefs`                                | ma trận loại × kênh                     |
| `GET /push/vapid-public-key`                                    | `{ enabled, publicKey }` (public)       |
| `POST/DELETE /push/subscriptions`                               | lưu / xoá subscription của trình duyệt  |

## Thêm một loại thông báo

1. Thêm giá trị vào `NotificationType` trong `packages/contracts/src/enums.ts` và enum
   `NotificationType` trong `apps/api/prisma/schema.prisma`; tạo migration (`pnpm db:migrate`).
2. Thêm câu vi/en vào `MESSAGES` trong
   `apps/api/src/modules/notifications/infrastructure/notification-messages.ts` (email/push) và
   `notifications.<TYPE>.title|body` trong messages của web (in-app).
3. Nếu cần mặc định email/push, thêm vào `EMAIL_BY_DEFAULT` / `PUSH_BY_DEFAULT` trong
   `domain/preferences.ts` (cập nhật bảng ở trên).
4. Trong use case: `@Inject(NOTIFIER) notifier: Notifier` rồi
   `await this.notifier.notify({ type, recipients, params, link })` sau khi commit.
5. Thêm test (xem `notify.service.spec.ts`, `notification-messages.spec.ts`), `pnpm gen:api`.

## Thêm một kênh

Hiện thực `NotificationChannelAdapter` (`domain/notification.ts`) trong `infrastructure/`, đăng ký
trong `notifications.module.ts` (provider + mảng `NOTIFICATION_CHANNELS`), thêm giá trị vào
`NotificationChannel` (contracts + Prisma) và mặc định trong `defaultChannelEnabled`.

## Cách test

- **Unit**: `pnpm --filter @servo/api test` (preferences, NotifyService với fake queue, render text).
- **In-app realtime**: đăng nhập web bằng `ha@servo.local` / `Servo@12345` (manager), mở trang
  quản trị; ở tab khác gọi món qua QR (`/t/<qrToken>`) ⇒ chuông + toast cập nhật ngay. Hoặc
  `curl -N --cookie "sv_at=…" http://localhost:4000/api/v1/notifications/events`.
- **Email**: `pnpm infra:up` ⇒ Mailpit tại http://localhost:8025. Đổi mật khẩu ở `/account` ⇒
  email `ACCOUNT_SECURITY`; tạo đặt bàn ⇒ `RESERVATION_CREATED` cho quản lý.
- **Web Push**: tạo khoá `pnpm --filter @servo/api exec web-push generate-vapid-keys`, đặt
  `WEB_PUSH_ENABLED=true`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` (API) và
  `NEXT_PUBLIC_VAPID_PUBLIC_KEY` (web), khởi động lại. Ở `/account` bật "Thông báo đẩy" (trình duyệt
  hỏi quyền), rồi đánh dấu một đơn "Hoàn thành" trong `/admin/kitchen` ⇒ phục vụ nhận push
  `ORDER_READY`; bấm vào mở đúng trang. Push chỉ chạy trên `localhost` hoặc HTTPS.
- **Redis sập**: dừng Redis ⇒ thông báo vẫn được lưu và giao inline (log `inline … delivery`).
