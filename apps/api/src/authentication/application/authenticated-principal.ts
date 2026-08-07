/**
 * Principal nội bộ được API suy ra hoàn toàn từ một session hợp lệ.
 *
 * Không nhận các giá trị này trực tiếp từ client.
 */
export interface AuthenticatedPrincipal {
  readonly sessionId: string;
  readonly userId: string;
  readonly schoolUnitMembershipId: string;
  readonly schoolUnitId: string;
}
