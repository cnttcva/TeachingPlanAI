import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import {
  AuthenticationForbiddenError,
  AuthenticationUnauthorizedError,
  SessionResolverService,
} from '../../authentication/application/session-resolver.service';
import { SessionAuthenticationGuard } from '../../authentication/presentation/session-authentication.guard';
import {
  CurrentContextNotFoundError,
  CurrentContextService,
} from '../application/current-context.service';
import type { CurrentContext } from '../application/current-context.types';
import { CurrentContextController } from './current-context.controller';

describe('CurrentContextController', () => {
  let app: INestApplication;

  const resolve = jest.fn<
    ReturnType<SessionResolverService['resolve']>,
    Parameters<SessionResolverService['resolve']>
  >();

  const getCurrentContextForIdentity = jest.fn<
    ReturnType<CurrentContextService['getCurrentContextForIdentity']>,
    Parameters<CurrentContextService['getCurrentContextForIdentity']>
  >();

  const principal: AuthenticatedPrincipal = {
    sessionId: '55555555-5555-4555-8555-555555555555',
    userId: '2773ee33-8bd7-40b2-914d-102ccd18d1c6',
    schoolUnitMembershipId: 'd6bacf66-733f-428f-b2b1-aa8c9c3da706',
    schoolUnitId: '4cca59fe-47d3-4190-ad67-66a2de7df618',
  };

  const currentContext: CurrentContext = {
    schoolUnit: {
      id: principal.schoolUnitId,
      code: 'DEV_SCHOOL',
      name: 'Trường học Development',
      status: 'ACTIVE',
    },
    user: {
      id: principal.userId,
      email: 'admin@teaching-plan-ai.local',
      displayName: 'Quản trị viên Development',
      status: 'ACTIVE',
    },
    membership: {
      id: principal.schoolUnitMembershipId,
      status: 'ACTIVE',
      joinedAt: '2026-08-03T06:32:47.368Z',
    },
    roles: [
      {
        id: '00000000-0000-0000-0000-000000000001',
        code: 'SCHOOL_SYSTEM_ADMIN',
        name: 'Quản trị hệ thống nhà trường',
        status: 'ACTIVE',
      },
    ],
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      controllers: [CurrentContextController],
      providers: [
        SessionAuthenticationGuard,
        {
          provide: SessionResolverService,
          useValue: {
            resolve,
          },
        },
        {
          provide: CurrentContextService,
          useValue: {
            getCurrentContextForIdentity,
          },
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();

    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('returns Current Context for the authenticated principal identity', async () => {
    resolve.mockResolvedValue(principal);

    getCurrentContextForIdentity.mockResolvedValue(currentContext);

    const response = await request(app.getHttpServer())
      .get('/current-context')
      .set('Authorization', `Bearer ${'A'.repeat(43)}`)
      .expect(200);

    expect(response.body).toEqual(currentContext);

    expect(resolve).toHaveBeenCalledWith('A'.repeat(43));

    expect(resolve).toHaveBeenCalledTimes(1);

    expect(getCurrentContextForIdentity).toHaveBeenCalledWith({
      schoolUnitMembershipId: principal.schoolUnitMembershipId,
      userId: principal.userId,
      schoolUnitId: principal.schoolUnitId,
    });

    expect(getCurrentContextForIdentity).toHaveBeenCalledTimes(1);
  });

  it('returns 401 when Authorization is missing', async () => {
    const response = await request(app.getHttpServer()).get('/current-context').expect(401);

    expect(response.body).toEqual({
      code: 'AUTHENTICATION_REQUIRED',
      message: 'Authentication is required.',
    });

    expect(resolve).not.toHaveBeenCalled();

    expect(getCurrentContextForIdentity).not.toHaveBeenCalled();
  });

  it('returns 401 when SessionResolverService rejects the session', async () => {
    resolve.mockRejectedValue(new AuthenticationUnauthorizedError());

    const response = await request(app.getHttpServer())
      .get('/current-context')
      .set('Authorization', `Bearer ${'A'.repeat(43)}`)
      .expect(401);

    expect(response.body).toEqual({
      code: 'AUTHENTICATION_REQUIRED',
      message: 'Authentication is required.',
    });

    expect(getCurrentContextForIdentity).not.toHaveBeenCalled();
  });

  it('returns 403 when the authenticated principal is forbidden', async () => {
    resolve.mockRejectedValue(new AuthenticationForbiddenError());

    const response = await request(app.getHttpServer())
      .get('/current-context')
      .set('Authorization', `Bearer ${'A'.repeat(43)}`)
      .expect(403);

    expect(response.body).toEqual({
      code: 'AUTHENTICATION_FORBIDDEN',
      message: 'Authenticated principal is not allowed to access the application.',
    });

    expect(getCurrentContextForIdentity).not.toHaveBeenCalled();
  });

  it('returns 404 when the authenticated identity has no Current Context', async () => {
    resolve.mockResolvedValue(principal);

    getCurrentContextForIdentity.mockRejectedValue(new CurrentContextNotFoundError());

    const response = await request(app.getHttpServer())
      .get('/current-context')
      .set('Authorization', `Bearer ${'A'.repeat(43)}`)
      .expect(404);

    expect(response.body).toEqual({
      code: 'CURRENT_CONTEXT_NOT_FOUND',
      message: 'Không tìm thấy Current Context đang hoạt động.',
    });

    expect(getCurrentContextForIdentity).toHaveBeenCalledWith({
      schoolUnitMembershipId: principal.schoolUnitMembershipId,
      userId: principal.userId,
      schoolUnitId: principal.schoolUnitId,
    });
  });
});
