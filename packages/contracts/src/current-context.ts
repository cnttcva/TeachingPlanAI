export interface CurrentContextSchoolUnit {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly status: 'ACTIVE';
}

export interface CurrentContextUser {
  readonly id: string;
  readonly email: string;
  readonly displayName: string;
  readonly status: 'ACTIVE';
}

export interface CurrentContextMembership {
  readonly id: string;
  readonly status: 'ACTIVE';
  readonly joinedAt: string;
}

export interface CurrentContextRole {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly status: 'ACTIVE';
}

export interface CurrentContext {
  readonly schoolUnit: CurrentContextSchoolUnit;
  readonly user: CurrentContextUser;
  readonly membership: CurrentContextMembership;
  readonly roles: readonly CurrentContextRole[];
}
