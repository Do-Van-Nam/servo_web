# Phân tích thiết kế — Servo Web

Nguồn: `design/Servo Web.dc.html` (web: website khách hàng, gọi món QR tại bàn, web quản trị) và
`design/design_handoff_servo_restaurant_os/` (app nhân viên Waiter/Chef/Manager, `README.md` + `Servo.dc.html`).
Logic, dữ liệu mẫu và chuỗi i18n nằm trong `<script data-dc-script>` cuối mỗi file.

## 1. Phạm vi

| Bề mặt                                                                            | Nguồn thiết kế | Trong dự án này                                                      |
| --------------------------------------------------------------------------------- | -------------- | -------------------------------------------------------------------- |
| Website khách hàng (trang chủ, thực đơn, đặt bàn, giỏ & thanh toán, theo dõi đơn) | Servo Web      | FE + API                                                             |
| Gọi món QR tại bàn (thực đơn, giỏ, lượt gọi, gọi phục vụ, yêu cầu thanh toán)     | Servo Web      | FE + API                                                             |
| Web quản trị (tổng quan, báo cáo, thực đơn, nhân sự, bàn & QR)                    | Servo Web      | FE + API                                                             |
| Bếp — hàng đợi 3 cột                                                              | Servo (Chef)   | FE (trang `/admin/kitchen`, KDS chạy trên trình duyệt) + API         |
| Phục vụ — sơ đồ bàn, gọi món, đơn, hóa đơn, biên nhận                             | Servo (Waiter) | **Chỉ API** (app mobile `servo`, `servo-react-native` dùng)          |
| Chọn vai trò + PIN                                                                | Servo          | API `POST /auth/pin-login` cho app mobile; web dùng email + mật khẩu |

## 2. Danh sách trang

Locale: `vi` (mặc định, không prefix) và `en` (prefix `/en`). Mọi route dưới `app/[locale]/`.

| Route                                                                         | Quyền                                                          | Dữ liệu                                                                                                        | State UI                                                   | Hành động                                                  | Render                             |
| ----------------------------------------------------------------------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------- | ---------------------------------- |
| `/` Trang chủ                                                                 | public                                                         | thông tin nhà hàng, 4 món nổi bật                                                                              | loading, error                                             | thêm/bớt giỏ, tới đặt bàn/thực đơn                         | ISR 60s (dữ liệu) + client cho giỏ |
| `/menu` Thực đơn                                                              | public                                                         | danh mục, món (lọc `?category=`)                                                                               | loading skeleton, empty, hết hàng (mờ .6)                  | thêm/bớt giỏ, cart bar nổi                                 | SSR (searchParams)                 |
| `/book` Đặt bàn                                                               | public                                                         | 7 ngày, khung giờ + tình trạng kín, khu vực                                                                    | khung kín (gạch ngang), disabled, success                  | chọn ngày/giờ/số khách/khu, nhập tên/SĐT/ghi chú, xác nhận | SSR shell + client                 |
| `/cart` Giỏ & thanh toán                                                      | public                                                         | giỏ (localStorage), phí giao, VAT                                                                              | empty, disabled nút, submitting                            | ± số lượng, giao/tự lấy, liên hệ, phương thức, đặt món     | client                             |
| `/orders` Đơn của tôi                                                         | public (khách: đơn lưu ở cookie; đã đăng nhập: theo tài khoản) | đơn gần nhất + danh sách                                                                                       | empty, realtime step                                       | —                                                          | SSR + SSE                          |
| `/orders/[code]` Theo dõi đơn                                                 | public + tracking token                                        | đơn, 4 bước có thời điểm                                                                                       | realtime                                                   | —                                                          | SSR + SSE                          |
| `/t/[qrToken]` Gọi món tại bàn                                                | public (token QR của bàn)                                      | bàn, thực đơn theo danh mục, lượt đã gọi, tạm tính                                                             | tab Thực đơn / Món đã gọi, sheet giỏ, ghi chú nhanh, empty | gửi order, gọi phục vụ, yêu cầu thanh toán                 | SSR + client + SSE                 |
| `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email` | khách (chưa đăng nhập)                                         | —                                                                                                              | lỗi form i18n, submitting                                  | —                                                          | SSR + client form                  |
| `/account`                                                                    | đăng nhập                                                      | hồ sơ, phiên đăng nhập, cài đặt thông báo                                                                      | —                                                          | đổi mật khẩu, thu hồi phiên, bật/tắt kênh, bật web push    | SSR + client                       |
| `/notifications`                                                              | đăng nhập                                                      | danh sách thông báo (cursor)                                                                                   | empty, unread                                              | đánh dấu đã đọc / tất cả                                   | SSR + SSE                          |
| `/admin` Tổng quan                                                            | MANAGER, ADMIN                                                 | 4 stat, doanh thu theo giờ 11h–18h, đơn đang xử lý, tình trạng bàn, món bán chạy                               | loading, realtime                                          | —                                                          | SSR + SSE                          |
| `/admin/reports` Báo cáo                                                      | MANAGER, ADMIN                                                 | khoảng today/7d/30d: doanh thu, số đơn, TB/đơn, so kỳ trước, biểu đồ, theo danh mục, theo phương thức, top món | loading                                                    | đổi khoảng, xuất CSV                                       | SSR (searchParams)                 |
| `/admin/menu` Thực đơn                                                        | MANAGER, ADMIN                                                 | món (lọc danh mục, tìm, phân trang cursor)                                                                     | empty, toggle còn hàng                                     | thêm/sửa (modal), xóa (hoàn tác 10s), upload ảnh           | SSR + client                       |
| `/admin/staff` Nhân sự                                                        | MANAGER, ADMIN                                                 | nhân viên                                                                                                      | empty                                                      | thêm/sửa/xóa (hoàn tác)                                    | SSR + client                       |
| `/admin/tables` Bàn & QR                                                      | MANAGER, ADMIN                                                 | bàn                                                                                                            | empty                                                      | thêm/sửa/xóa, tải QR (SVG)                                 | SSR + client                       |
| `/admin/kitchen` Bếp                                                          | CHEF, MANAGER, ADMIN                                           | đơn pending/cooking/ready                                                                                      | cột rỗng dashed, badge TRỄ                                 | nhận đơn, hoàn thành                                       | client + SSE                       |
| `/dev/design-system`                                                          | chỉ development                                                | token + component                                                                                              | —                                                          | —                                                          | SSG                                |

Trang hệ thống: `not-found`, `error`, `loading` cho từng nhóm; `/forbidden` khi sai role.

## 3. Điều hướng & luồng chính

```mermaid
flowchart LR
  subgraph Site[Website khách]
    H[/ Trang chủ/] --> M[/menu/]
    H --> B[/book/]
    M -->|cart bar| C[/cart/]
    C -->|Đặt món| T[/orders/code/]
    B -->|Xác nhận| BD[Đã đặt bàn]
  end
  subgraph QR[QR tại bàn /t/token]
    QM[Thực đơn] -->|sheet giỏ → Gửi order| QS[Món đã gọi]
    QS -->|Yêu cầu thanh toán| Bill((Bàn → billing))
  end
  subgraph Admin[/admin/]
    D[Tổng quan] --- R[Báo cáo] --- AM[Thực đơn] --- AS[Nhân sự] --- AT[Bàn & QR] --- K[Bếp]
  end
  L[/login/] --> Admin
```

```mermaid
sequenceDiagram
  participant G as Khách (web/QR)
  participant API
  participant Q as BullMQ
  participant K as Bếp (web/app)
  participant W as Phục vụ (app)
  G->>API: POST /public/orders hoặc /qr/{token}/orders
  API-->>G: 201 + trackingToken
  API->>Q: notify ORDER_CREATED (chef, manager)
  Q-->>K: SSE + push
  K->>API: POST /orders/{id}/accept → cooking
  API-->>G: SSE order.updated (step 2)
  K->>API: POST /orders/{id}/complete → ready
  Q-->>W: ORDER_READY (in-app + push)
  W->>API: POST /orders/{id}/serve → served
  W->>API: POST /payments (bàn) → bàn free, dashboard cập nhật
```

Trạng thái bàn: `FREE → SERVING` (đơn đầu tiên) `→ BILLING` (yêu cầu thanh toán) `→ FREE` (thanh toán).
Trạng thái đơn: `PENDING → COOKING → READY → SERVED`, hoặc `CANCELLED` từ PENDING.
Đơn web: bước hiển thị = Đã nhận (PENDING) · Bếp đang nấu (COOKING) · Đang giao / Sẵn sàng lấy (READY) · Đã giao / Đã lấy (SERVED).

## 4. Design token

### Palette gốc → semantic (2 theme, lấy từ `THEMES` trong Servo Web)

| Semantic                           | CSS var             | Dark                                                 | Light                      | Dùng cho                         |
| ---------------------------------- | ------------------- | ---------------------------------------------------- | -------------------------- | -------------------------------- |
| `bg.app`                           | `--bg`              | `#000000`                                            | `#F2F2F7`                  | nền trang                        |
| `bg.subtle`                        | `--bg2`             | `#08080A`                                            | `#E8E8ED`                  | thanh phụ                        |
| `bg.sidebar`                       | `--sb`              | `#0E0E10`                                            | `#FFFFFF`                  | sidebar admin                    |
| `surface.1`                        | `--s1`              | `#1C1C1E`                                            | `#FFFFFF`                  | card                             |
| `surface.2`                        | `--s2`              | `#2C2C2E`                                            | `#EDEDF1`                  | input, chip, hàng                |
| `surface.3`                        | `--s3`              | `#3A3A3C`                                            | `#D9D9DE`                  | viền input, divider, nút −       |
| `border.subtle`                    | `--ln`              | `#1C1C1E`                                            | `#E3E3E8`                  | đường kẻ header                  |
| `border.default`                   | `--ln2`             | `#2C2C2E`                                            | `#D1D1D6`                  |                                  |
| `text.primary`                     | `--tx`              | `#FFFFFF`                                            | `#0A0A0A`                  |                                  |
| `text.secondary`                   | `--tx2`             | `#98989F`                                            | `#5E5E66`                  |                                  |
| `text.tertiary`                    | `--tx3`             | `#7C7C82`                                            | `#8A8A92`                  | placeholder                      |
| `inverse.bg` / `inverse.fg`        | `--inv` / `--oninv` | `#FFF`/`#000`                                        | `#0A0A0A`/`#FFF`           | nút chính                        |
| `accent.soft` / `accent.text`      | `--acs` / `--act`   | `#232A5C`/`#B3C0FF`                                  | `#E4E8FB`/`#3D4A99`        | nav active, chip role            |
| `accent.solid`                     | —                   | `#3D4A99`                                            | `#3D4A99`                  | nút ＋, chip active, cột biểu đồ |
| `accent.strong`                    | —                   | `#4A58B5`                                            | `#4A58B5`                  | viền chọn, cột cao nhất          |
| `accent.muted-fg`                  | —                   | `#C9CFF3`                                            | `#C9CFF3`                  | chữ phụ trên nền accent          |
| `success` / `success.soft`         | `--gr` / `--grs`    | `#34C759`/`#12301D`                                  | `#1F8A3B`/`#DDF3E3`        |                                  |
| `success.solid` / `success.on`     | —                   | `#34C759` / `#08240F`                                | giống                      | tick, nút số lượng               |
| `warning` / `warning.soft`         | `--or` / `--ors`    | `#FF9F0A`/`#33240A`                                  | `#A85F00`/`#FCEBD2`        | đang làm                         |
| `danger` / `danger.soft`           | `--rd` / `--rds`    | `#FF6259`/`#3A2020`                                  | `#C9302A`/`#FBE1DF`        | xóa, hết hàng, trễ               |
| `pink` / `pink.soft`               | `--pk` / `--pks`    | `#FF4D8D`/`#331222`                                  | `#B8245C`/`#FADDE8`        | chờ thanh toán, role manager     |
| `note`                             | —                   | `#8A6D00`                                            | `#8A6D00`                  | chip ghi chú bật                 |
| `overlay`                          | —                   | `rgba(0,0,0,.6)`                                     | giống                      | nền modal/sheet                  |
| `hero`                             | `--hero`            | radial `#232A5C → #000`                              | radial `#DCE1FA → #F2F2F7` | hero trang chủ                   |
| Màu trạng thái bàn (thanh tiến độ) | —                   | free `#34C759`, serving `#FF9F0A`, billing `#FF4D8D` | giống                      |                                  |

### Typography

Font hệ thống: `-apple-system, "SF Pro Text", "Helvetica Neue", Helvetica, Arial, sans-serif` (không dùng web font).
Scale (px/weight): display `clamp(38,5.6vw,64)/800 lh1.02 ls-.03em` · h1 40/800 ls-.03em · h2 32/800 · h2-band 28/800 · stat 28/800 · title 24/800 · sheet 22/700–800 · section 20/800 · body-lg 18 · 17/700 · 16/600–700 · 15/600 · 14 · label 13/600 uppercase ls .06em · caption 12 · micro 11.

### Khác

- Radius: pill 999, sheet/card lớn 28, card 22, 20, 18, input 16, tile 14, 12, 8, 6.
- Spacing: 2, 3, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 28, 32, 36, 40, 48, 56, 64.
- Shadow: `--sh` dark `0 24px 60px rgba(0,0,0,.6)`, light `0 20px 50px rgba(20,20,40,.14)`.
- Breakpoint: 900px (sidebar admin ↔ thanh nav ngang); layout còn lại dùng `auto-fit/auto-fill minmax`. Container tối đa 1200 (site), 880 (track), 440 (QR), 1320 (admin).
- Animation: `swIn` 280ms ease (opacity+translateY 10), `swSheet` 300ms cubic-bezier(.2,.8,.2,1), `swPop` 300ms (translateY 12 + scale .97), toast 320ms, pulse 1.8s, transition bar 0.4s.
- Icon: nav admin dùng path nét tự vẽ (viewBox 24, stroke 1.8) → dùng `lucide-react` cùng độ nét: LayoutGrid, BarChart3, CircleDot, Users, Table/Rows, ChefHat (bếp). Ký tự ＋ − ✓ ✕ giữ nguyên như thiết kế.
- Ảnh món: tỉ lệ 4:3 (card) / 1:1 (thumbnail) — placeholder "ẢNH/PHOTO" khi chưa có ảnh.

## 5. Component cần xây

Nền tảng (shadcn tuỳ biến): Button (variants: primary=inverse, secondary=s2, accent, outline, danger-soft, ghost-link; size sm/md/lg; pill), Segmented, Chip/ChoiceChips, Input, Textarea, FormField (label uppercase + lỗi), Card, Badge/StatusChip, Avatar (initials), Dialog/Modal, BottomSheet (Drawer), Toast (green border + tick), Skeleton, EmptyState, ErrorState, Pagination (cursor "Tải thêm"), DataTable (grid, sort, filter, cursor), FileUpload (presigned), QuantityStepper, ProgressBar, BarChart (CSS bars), StatCard, Stepper (track 4 bước), ImageSlot (ảnh hoặc placeholder), ThemeToggle, LocaleToggle, CartBar (nổi).
Layout: SiteHeader (logo + tagline, nav pill, theme, lang, nút giỏ có badge), SiteFooter, QrShell (440px), AdminShell (Sidebar 240 ≥900px / nav ngang <900px, header title + ngày), NotificationBell.

## 6. Mô hình dữ liệu

ID: UUID v7 (sinh ở ứng dụng, sắp xếp theo thời gian → cursor pagination ổn định). Tiền: `Int` VND.

```mermaid
erDiagram
  User ||--o{ Session : has
  User ||--o{ VerificationToken : has
  User ||--o{ Notification : receives
  User ||--o{ NotificationPreference : sets
  User ||--o{ PushSubscription : registers
  User ||--o{ Order : "waiter / customer"
  Category ||--o{ Dish : contains
  DiningTable ||--o{ Order : "dine-in"
  DiningTable ||--o{ Payment : settles
  Order ||--|{ OrderItem : contains
  Dish ||--o{ OrderItem : "snapshot of"
  Payment ||--o{ Order : covers
  Reservation }o--|| Zone : in
  User {
    uuid id PK
    string email UK
    string phone
    string name
    string passwordHash
    string pinHash
    enum role "CUSTOMER WAITER CHEF MANAGER ADMIN"
    enum shift "MORNING AFTERNOON EVENING FULL_TIME"
    datetime emailVerifiedAt
    string locale
    datetime deletedAt
  }
  Session {
    uuid id PK
    uuid userId FK
    uuid familyId
    string tokenHash UK
    datetime expiresAt
    datetime revokedAt
    string userAgent
    string ip
  }
  Dish {
    uuid id PK
    uuid categoryId FK
    string nameVi
    string nameEn
    int price
    bool inStock
    bool featured
    string imageKey
    datetime deletedAt
  }
  DiningTable {
    uuid id PK
    string name UK
    int seats
    enum zone "INDOOR OUTDOOR VIP"
    enum status "FREE SERVING BILLING"
    string qrToken UK
  }
  Order {
    uuid id PK
    int number UK
    enum source "POS QR WEB"
    enum fulfilment "DINE_IN DELIVERY PICKUP"
    enum status "PENDING COOKING READY SERVED CANCELLED"
    int subtotal
    int deliveryFee
    int vat
    int total
    string trackingToken
    enum paymentMethod
    uuid paymentId FK
  }
  Payment {
    uuid id PK
    int number UK
    enum method "CASH BANK_QR CARD EWALLET"
    int subtotal
    int vat
    int total
  }
  Reservation {
    uuid id PK
    string code UK
    date date
    string slot
    int partySize
    enum zone
    enum status "CONFIRMED CANCELLED SEATED NO_SHOW"
  }
```

Bảng phụ: `Setting(key, value json)` cho ngưỡng trễ bếp, VAT, phí giao, giờ mở cửa, địa chỉ, hotline, khung giờ đặt bàn.
Soft delete: `User`, `Dish`, `DiningTable`, `Category`. Đơn/thanh toán không xóa (dữ liệu kế toán).

## 7. API (`/api/v1`, Problem Details khi lỗi, cursor `?cursor=&limit=`)

| Module         | Method & path                                                                                                                                                      | Quyền                   | Ghi chú                                 |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------- | --------------------------------------- |
| auth           | POST `/auth/register` · `/auth/login` · `/auth/logout` · `/auth/refresh`                                                                                           | public                  | cookie httpOnly `sv_at`, `sv_rt`        |
|                | POST `/auth/pin-login`                                                                                                                                             | public                  | `{staffId? , role, pin}` cho app mobile |
|                | POST `/auth/verify-email` · `/auth/resend-verification` · `/auth/forgot-password` · `/auth/reset-password`                                                         | public                  |                                         |
|                | POST `/auth/change-password` · GET `/auth/me` · GET `/auth/sessions` · DELETE `/auth/sessions/:id`                                                                 | đăng nhập               |                                         |
|                | GET `/auth/csrf`                                                                                                                                                   | public                  | double-submit token                     |
| restaurant     | GET `/restaurant`                                                                                                                                                  | public                  | giờ, địa chỉ, hotline, VAT, phí giao    |
| menu           | GET `/categories` · GET `/dishes` (`category, q, featured, inStock, cursor`) · GET `/dishes/:id`                                                                   | public                  |                                         |
|                | POST `/dishes` · PATCH `/dishes/:id` · PATCH `/dishes/:id/stock` · DELETE `/dishes/:id` · POST `/dishes/:id/restore`                                               | MANAGER+                |                                         |
| orders (web)   | POST `/public/orders` · GET `/public/orders/:code?token=` · GET `/public/orders/:code/events?token=` (SSE)                                                         | public                  |                                         |
|                | GET `/me/orders`                                                                                                                                                   | đăng nhập               |                                         |
| qr             | GET `/qr/:token` · GET/POST `/qr/:token/orders` · POST `/qr/:token/call-staff` · POST `/qr/:token/request-bill` · GET `/qr/:token/events` (SSE)                    | public (token)          |                                         |
| orders (staff) | GET `/orders` (`status, source, tableId, cursor`) · POST `/orders` (POS) · POST `/orders/:id/accept·complete·serve·cancel`                                         | staff                   |                                         |
| tables         | GET `/tables` · POST · PATCH `/:id` · DELETE `/:id` · POST `/:id/restore` · GET `/:id/bill` · POST `/:id/request-bill` · GET `/:id/qr.svg` · POST `/:id/rotate-qr` | staff đọc; MANAGER+ ghi |                                         |
| payments       | POST `/payments` · GET `/payments/:id` · POST `/payments/:id/send`                                                                                                 | WAITER, MANAGER+        | gửi biên nhận qua email                 |
| reservations   | GET `/reservations/availability?date&partySize&zone` · POST `/reservations`                                                                                        | public                  |                                         |
|                | GET `/reservations` · PATCH `/reservations/:id/status`                                                                                                             | staff                   |                                         |
| staff          | GET `/staff` · POST · PATCH `/:id` · DELETE `/:id` · POST `/:id/restore`                                                                                           | MANAGER+                | tạo → email mời đặt mật khẩu            |
| dashboard      | GET `/dashboard/summary` · `/dashboard/revenue-by-hour` · `/dashboard/top-dishes` · `/dashboard/live-orders`                                                       | MANAGER+                |                                         |
| reports        | GET `/reports?range=today                                                                                                                                          | 7d                      | 30d`· GET`/reports/export.csv?range=`   | MANAGER+ |     |
| settings       | GET/PUT `/settings/kitchen` · GET/PUT `/settings/restaurant`                                                                                                       | staff đọc, MANAGER+ ghi |                                         |
| notifications  | GET `/notifications` · GET `/notifications/unread-count` · POST `/notifications/:id/read` · POST `/notifications/read-all` · GET `/notifications/events` (SSE)     | đăng nhập               |                                         |
|                | GET/PUT `/me/notification-prefs` · GET `/push/vapid-public-key` · POST/DELETE `/push/subscriptions`                                                                | đăng nhập               |                                         |
| uploads        | POST `/uploads/presign`                                                                                                                                            | MANAGER+                | ảnh món, ≤5MB, image/*                  |
| staff events   | GET `/events/staff` (SSE)                                                                                                                                          | staff                   | order/table changed → dashboard, bếp    |
| health         | GET `/health` · `/health/live` · `/health/ready`                                                                                                                   | public                  | ngoài `/api/v1`                         |

## 8. Giả định & chỗ thiếu

1. **Đăng nhập web** không có trong thiết kế web. Thêm trang đăng nhập/đăng ký/quên mật khẩu theo đúng ngôn ngữ thiết kế (nền `hero`, card `s1`, input `s2`). Khách **không bắt buộc** đăng nhập để đặt món/đặt bàn (đúng prototype); đăng nhập giúp xem lịch sử đơn.
2. **Vai trò**: `CUSTOMER`, `WAITER`, `CHEF`, `MANAGER`, `ADMIN`. Web quản trị cho MANAGER/ADMIN; trang Bếp cho CHEF trở lên. ADMIN = MANAGER + quản lý tài khoản MANAGER/ADMIN.
3. **Form nhân sự** trong thiết kế chỉ có Họ tên, SĐT, Phân quyền, Ca làm. Thêm **Email** (bắt buộc, để đăng nhập web và nhận email mời đặt mật khẩu) và **PIN 4 số** (đăng nhập app mobile).
4. **Xóa có hoàn tác 10 giây**: soft delete ngay + toast có nút "Hoàn tác" gọi `POST /:id/restore`.
5. **Thanh toán online** (QR/thẻ/ví) chưa tích hợp cổng thật: đơn web lưu `paymentMethod`, `paymentStatus=UNPAID`; chuyển `PAID` khi nhân viên xác nhận. Cổng thanh toán là port `PaymentGateway` để sẵn.
6. **Xác nhận đặt bàn "qua SMS"**: port `SmsSender`, bản dev ghi log; nếu khách nhập email thì gửi email.
7. **Khung giờ kín**: kín khi không còn bàn ở khu đã chọn có đủ chỗ chưa bị giữ trong khung đó (mỗi đặt bàn giữ 1 bàn trong 2 giờ).
8. **Đơn của tôi** cho khách vãng lai: lưu danh sách `{code, token}` trong cookie `sv_orders` (httpOnly, 30 ngày).
9. **Mã QR bàn**: token ngẫu nhiên, xoay được; URL `https://<domain>/t/<token>`. QR sinh SVG ở server.
10. **Doanh thu** tính từ `Payment` (tại bàn) + đơn web đã `PAID`. Biểu đồ "theo giờ" ở tổng quan hiển thị 11h–18h như thiết kế; báo cáo "Hôm nay" 10h–21h.
11. Thiết kế dùng số liệu cứng (`18.420.000đ`, `+12%`…) — production lấy số thật; seed sinh lịch sử 35 ngày để mọi biểu đồ có dữ liệu.
12. **Thông báo** (bell + trang `/notifications`) không có trong thiết kế web — dùng card/chip sẵn có.
13. Trình chuyển "surface" và "theme" trên đầu prototype là công cụ demo, không phải UI sản phẩm; theme toggle vẫn giữ trong header như thiết kế.

## 9. Tiến độ

| Phase                 | Trạng thái |
| --------------------- | ---------- |
| 0 Phân tích           | ✅         |
| 1 Monorepo & hạ tầng  | ⏳         |
| 2 Tokens & UI kit     | ⏳         |
| 3 Backend core        | ⏳         |
| 4 Auth                | ⏳         |
| 5 Thông báo           | ⏳         |
| 6 Tính năng           | ⏳         |
| 7 SEO / hiệu năng     | ⏳         |
| 8 Test, Docker, CI    | ⏳         |
| 9 Tài liệu & template | ⏳         |
