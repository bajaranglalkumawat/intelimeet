import { describe, expect, it } from 'vitest';
import { signAccessToken, verifyAccessToken } from '../services/tokenService.js';
import { hasMinRole, ROLES } from '@intellmeet/shared';

describe('Token Service & RBAC', () => {
  it('should sign and verify access tokens correctly', () => {
    const payload = { sub: 'user_123', email: 'test@intellmeet.com', role: ROLES.ORG_ADMIN };
    const token = signAccessToken(payload);
    expect(token).toBeDefined();

    const decoded = verifyAccessToken(token);
    expect(decoded.sub).toBe('user_123');
    expect(decoded.email).toBe('test@intellmeet.com');
    expect(decoded.role).toBe(ROLES.ORG_ADMIN);
  });

  it('should validate RBAC role hierarchy', () => {
    expect(hasMinRole(ROLES.SUPER_ADMIN, ROLES.MEMBER)).toBe(true);
    expect(hasMinRole(ROLES.ORG_ADMIN, ROLES.MANAGER)).toBe(true);
    expect(hasMinRole(ROLES.MEMBER, ROLES.ORG_ADMIN)).toBe(false);
  });
});
