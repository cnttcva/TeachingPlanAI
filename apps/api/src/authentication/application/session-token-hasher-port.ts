/**
 * Application port dùng để kiểm tra và băm opaque session token.
 *
 * Trả null nếu bearer token không có định dạng hợp lệ.
 */
export interface SessionTokenHasher {
  hash(token: string): string | null;
}
