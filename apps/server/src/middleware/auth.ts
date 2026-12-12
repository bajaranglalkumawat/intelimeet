import type { NextFunction, Request, Response } from 'express';
import type { Role } from '@intellmeet/shared';
import { hasMinRole } from '@intellmeet/shared';
import { AuthError, ForbiddenError } from '../utils/errors.js';
import { verifyAccessToken } from '../services/tokenService.js';

export function auth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const bearer = header?.startsWith('Bearer ') ? header.slice(7) : undefined;
  const cookieToken = req.cookies?.accessToken as string | undefined;
  const token = bearer ?? cookieToken;
  if (!token) {
    throw new AuthError();
  }
  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub, email: payload.email, role: payload.role };
    next();
  } catch {
    throw new AuthError('Invalid or expired token', 'INVALID_TOKEN');
  }
}

export function requireRole(min: Role) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw new AuthError();
    if (!hasMinRole(req.user.role, min)) throw new ForbiddenError();
    next();
  };
}
