import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { AuthService } from './auth.service.js';
import { AUTH_COOKIE_NAME } from './auth.constants.js';
import { JwtAuthGuard } from './auth.guard.js';
import type { AuthenticatedUser } from './auth.types.js';

interface GuardTestRequest {
  cookies: Record<string, string>;
  user?: AuthenticatedUser;
}

describe('JwtAuthGuard', () => {
  const authService = { getSessionUser: vi.fn() };
  const jwtService = { verifyAsync: vi.fn() };
  let guard: JwtAuthGuard;

  beforeEach(async () => {
    vi.clearAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        JwtAuthGuard,
        { provide: AuthService, useValue: authService },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();
    guard = module.get(JwtAuthGuard);
  });

  function contextFor(request: GuardTestRequest) {
    return {
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;
  }

  it('loads the user from the JWT session and attaches it to the request', async () => {
    const user: AuthenticatedUser = {
      id: 'user-1',
      businessId: 'business-1',
      name: 'Owner',
      email: 'owner@test.local',
      role: 'OWNER',
      active: true,
      business: { id: 'business-1', name: 'Shop', businessType: 'Retail' },
    };
    const request: GuardTestRequest = {
      cookies: { [AUTH_COOKIE_NAME]: 'signed-token' },
    };
    jwtService.verifyAsync.mockResolvedValue({ sid: 'session-1', sub: user.id });
    authService.getSessionUser.mockResolvedValue(user);

    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true);
    expect(authService.getSessionUser).toHaveBeenCalledWith('session-1');
    expect(request.user).toEqual(user);
  });

  it('rejects invalid JWTs without looking up a session', async () => {
    const request: GuardTestRequest = {
      cookies: { [AUTH_COOKIE_NAME]: 'tampered-token' },
    };
    const error = new Error('invalid signature');
    error.name = 'JsonWebTokenError';
    jwtService.verifyAsync.mockRejectedValue(error);

    await expect(guard.canActivate(contextFor(request))).rejects.toThrow(UnauthorizedException);
    expect(authService.getSessionUser).not.toHaveBeenCalled();
  });

  it('rejects expired JWTs without looking up a session', async () => {
    const request: GuardTestRequest = {
      cookies: { [AUTH_COOKIE_NAME]: 'expired-token' },
    };
    const error = new Error('jwt expired');
    error.name = 'TokenExpiredError';
    jwtService.verifyAsync.mockRejectedValue(error);

    await expect(guard.canActivate(contextFor(request))).rejects.toThrow(UnauthorizedException);
    expect(authService.getSessionUser).not.toHaveBeenCalled();
  });

  it('rejects a JWT whose subject does not match its stored session', async () => {
    const request: GuardTestRequest = {
      cookies: { [AUTH_COOKIE_NAME]: 'signed-token' },
    };
    jwtService.verifyAsync.mockResolvedValue({ sid: 'session-1', sub: 'different-user' });
    authService.getSessionUser.mockResolvedValue({
      id: 'user-1',
      businessId: 'business-1',
      name: 'Owner',
      email: 'owner@test.local',
      role: 'OWNER',
      active: true,
      business: { id: 'business-1', name: 'Shop', businessType: 'Retail' },
    });

    await expect(guard.canActivate(contextFor(request))).rejects.toThrow(UnauthorizedException);
  });
});
