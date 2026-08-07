import { SecuritySessionTokenHasher } from './security-session-token-hasher';

describe('SecuritySessionTokenHasher', () => {
  const canonicalToken = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';

  it('hashes a valid canonical opaque session token', () => {
    const hasher = new SecuritySessionTokenHasher();

    expect(hasher.hash(canonicalToken)).toBe(
      '0f007385b6f9d4b7eeb2748605afe1a984a0a3bfa3f014d09e2a784ce9e5cd1a',
    );
  });

  it('returns null for an invalid opaque session token', () => {
    const hasher = new SecuritySessionTokenHasher();

    expect(hasher.hash('invalid-token')).toBeNull();
  });
});
