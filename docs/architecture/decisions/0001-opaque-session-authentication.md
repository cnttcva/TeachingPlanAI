# ADR 0001 — Opaque PostgreSQL Session Authentication

- **Trạng thái:** Accepted
- **Ngày chốt:** 2026-08-07
- **Phạm vi:** G1.4 — Authentication Foundation và Session-based Current Context
- **Checkpoint nền:** `b562085`

## 1. Bối cảnh

Teaching Plan AI đã có các thực thể nền tảng:

- `users`: danh tính người dùng dùng chung toàn hệ thống;
- `school_unit_memberships`: quan hệ người dùng với đơn vị trường học;
- `roles`: danh mục vai trò;
- `membership_role_assignments`: vai trò của từng membership.

Hệ thống chưa có credential, password hash, login, logout, session hoặc cơ chế xác định
Current Context từ phiên đăng nhập.

Current Context Development hiện tại chỉ là cơ chế bootstrap tạm thời, không phải cơ chế
Authentication dùng cho Production.

## 2. Quyết định tổng thể

Teaching Plan AI sử dụng:

1. mật khẩu được băm bằng `scrypt`;
2. opaque session token ngẫu nhiên;
3. session được lưu và kiểm soát tại PostgreSQL;
4. trình duyệt chỉ giữ session token trong HttpOnly cookie;
5. Next.js Web đóng vai trò BFF;
6. NestJS API xác thực opaque token và tạo `AuthenticatedPrincipal`;
7. Current Context được truy vấn từ membership gắn với session.

Không sử dụng JWT access token hoặc refresh token trong MVP.

## 3. Bảng user_credentials

Tên đầy đủ: `identity_access.user_credentials`.

Các cột:

- `id`: UUID primary key, mặc định `gen_random_uuid()`;
- `user_id`: UUID, not null, unique, foreign key tới `users.id`, ON DELETE RESTRICT;
- `password_hash`: varchar(512), not null và không được để trống;
- `password_algorithm`: varchar(32), giá trị MVP duy nhất là `SCRYPT`;
- `status`: `ACTIVE`, `RESET_REQUIRED` hoặc `DISABLED`;
- `password_changed_at`: timestamptz(3), not null;
- `revision`: integer, mặc định 1 và phải lớn hơn hoặc bằng 1;
- `created_at`: timestamptz(3), mặc định `now()`;
- `updated_at`: timestamptz(3), mặc định `now()`.

### 3.1. Bất biến credential

- Mỗi user có tối đa một credential.
- Không lưu mật khẩu gốc.
- Salt và tham số thuật toán nằm trong chuỗi hash có phiên bản.
- Credential `DISABLED` không được dùng để đăng nhập.
- Credential `RESET_REQUIRED` dành cho luồng buộc đổi mật khẩu triển khai sau.

### 3.2. Định dạng password hash

Định dạng chuẩn:

    scrypt$v=1$N=131072$r=8$p=1$<salt-base64url>$<derived-key-base64url>

Thông số MVP:

- N = 131072, tương đương 2^17;
- r = 8;
- p = 1;
- salt ngẫu nhiên 16 byte;
- derived key 64 byte;
- maxmem = 268435456 byte, tương đương 256 MiB;
- so sánh derived key bằng phép so sánh constant-time.

## 4. Bảng user_sessions

Tên đầy đủ: `identity_access.user_sessions`.

Các cột:

- `id`: UUID primary key, mặc định `gen_random_uuid()`;
- `school_unit_membership_id`: UUID, not null, foreign key tới
  `school_unit_memberships.id`, ON DELETE RESTRICT;
- `token_hash`: varchar(64), not null, unique;
- `status`: `ACTIVE` hoặc `REVOKED`;
- `created_at`: timestamptz(3), mặc định `now()`;
- `last_seen_at`: timestamptz(3), mặc định `now()`;
- `expires_at`: timestamptz(3), not null;
- `revoked_at`: timestamptz(3), nullable;
- `revision`: integer, mặc định 1 và phải lớn hơn hoặc bằng 1;
- `updated_at`: timestamptz(3), mặc định `now()`.

### 4.1. Session token

- Sinh bằng bộ sinh số ngẫu nhiên mật mã với độ dài 32 byte.
- Token gốc được mã hóa Base64URL và chỉ trả một lần khi tạo session.
- PostgreSQL chỉ lưu SHA-256 lowercase hexadecimal của token.
- Token gốc không được ghi log.
- Token không được lưu trong React state, localStorage hoặc sessionStorage.

### 4.2. Bất biến session

- `token_hash` phải khớp biểu thức `^[0-9a-f]{64}$`.
- `expires_at` phải lớn hơn `created_at`.
- `last_seen_at` không được nhỏ hơn `created_at`.
- Session `ACTIVE` phải có `revoked_at IS NULL`.
- Session `REVOKED` phải có `revoked_at IS NOT NULL`.
- `revoked_at` không được nhỏ hơn `created_at`.
- Session hết hạn được xác định bằng `expires_at <= now()`.
- Không tạo trạng thái `EXPIRED`.
- MVP dùng thời hạn tuyệt đối `8 giờ`.
- MVP không gia hạn trượt thời gian hết hạn.

### 4.3. Index session

Migration phải tạo:

- unique index trên `token_hash`;
- index trên `school_unit_membership_id`;
- index trên `expires_at`;
- partial index cho session `ACTIVE` theo `school_unit_membership_id` và `expires_at`.

## 5. AuthenticatedPrincipal

API tạo principal nội bộ sau khi xác thực session:

    export interface AuthenticatedPrincipal {
      readonly sessionId: string;
      readonly userId: string;
      readonly schoolUnitMembershipId: string;
      readonly schoolUnitId: string;
    }

Principal không lấy dữ liệu danh tính trực tiếp từ client.

Principal được suy ra theo quan hệ:

    user_sessions
      -> school_unit_memberships
      -> users
      -> school_units

## 6. Điều kiện session hợp lệ

Session chỉ hợp lệ khi đồng thời thỏa mãn:

1. `user_sessions.status = ACTIVE`;
2. `revoked_at IS NULL`;
3. `expires_at > now()`;
4. user có trạng thái `ACTIVE`;
5. membership có trạng thái `ACTIVE`;
6. membership có `ended_at IS NULL`;
7. school unit có trạng thái `ACTIVE`.

Vai trò Current Context chỉ lấy từ role assignment và role đang `ACTIVE`, chưa bị thu hồi.

## 7. Web BFF và cookie

Tên cookie: `tpai_session`.

Thuộc tính bắt buộc:

- `HttpOnly=true`;
- `SameSite=Lax`;
- `Path=/`;
- không đặt `Domain`;
- `Secure=true` trong Production HTTPS;
- `Secure=false` chỉ trong Development HTTP tại `127.0.0.1`.

Luồng xử lý:

    Browser
      -> HttpOnly cookie
      -> Next.js Route Handler
      -> Authorization: Bearer <opaque-token>
      -> NestJS API
      -> PostgreSQL session validation

React Client Component không được đọc hoặc giữ session token.

## 8. HTTP semantics

- Không có cookie: `401 Unauthorized`.
- Token sai định dạng hoặc không tồn tại: `401 Unauthorized`.
- Session hết hạn hoặc đã thu hồi: `401 Unauthorized`.
- Session hợp lệ nhưng user, membership hoặc school unit bị đình chỉ: `403 Forbidden`.
- Current Context hợp lệ: `200 OK`.
- Lỗi hạ tầng: `500` hoặc `503`.

## 9. Login

1. Chuẩn hóa email bằng trim và lowercase.
2. Tìm user và credential.
3. Kiểm tra trạng thái user và credential.
4. Xác minh mật khẩu bằng scrypt.
5. Xác định membership được chọn.
6. Tạo opaque token.
7. Chỉ lưu SHA-256 của token.
8. Trả token cho Web BFF đúng một lần.
9. Web BFF ghi HttpOnly cookie.

## 10. Logout

1. Web BFF đọc session cookie.
2. API thu hồi session tương ứng.
3. Cập nhật `status=REVOKED` và `revoked_at`.
4. Web BFF xóa cookie.
5. Logout phải có tính idempotent.

## 11. Development bootstrap

- Giữ nguyên tài khoản Development hiện có.
- Không hardcode hoặc commit mật khẩu Development.
- Mật khẩu được cung cấp qua biến môi trường Development.
- Seeder chỉ ghi password hash.
- Seeder phải idempotent.
- Seeder không ghi mật khẩu hoặc hash vào log.

## 12. Ngoài phạm vi G1.4 MVP

Chưa triển khai trong G1.4:

- JWT;
- đăng nhập Google hoặc Microsoft;
- MFA;
- quên mật khẩu;
- password history;
- trusted device;
- refresh token;
- Redis session;
- PostgreSQL Row-Level Security.

## 13. Hệ quả

### Tích cực

- Thu hồi session có hiệu lực ngay.
- Thay đổi trạng thái user hoặc membership có hiệu lực ngay.
- Session gắn trực tiếp với tenant membership.
- Không lộ role hoặc tenant context trong client token.
- Current Context có nguồn xác thực rõ ràng.

### Đánh đổi

- Request được bảo vệ cần kiểm tra session phía server.
- PostgreSQL là thành phần bắt buộc của Authentication.
- Cần cơ chế dọn session hết hạn ở giai đoạn vận hành.

## 14. Trình tự triển khai

1. G1.4.2B — Tạo Drizzle schema cho `user_credentials` và `user_sessions`.
2. G1.4.2C — Sinh và kiểm chứng migration `0004_create_credentials_and_sessions`.
3. G1.4.3 — Xây dựng password hashing và Development credential.
4. G1.4.4 — Xây dựng login, logout và session resolver.
5. G1.4.5 — Bảo vệ Current Context bằng authenticated principal.
6. G1.4.6 — Xây dựng Web login/logout và HttpOnly cookie.
7. G1.4.7 — Kiểm thử tích hợp, bảo mật và tạo checkpoint.
