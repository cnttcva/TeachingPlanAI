import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import {
  LoginForbiddenError,
  LoginService,
  LoginUnauthorizedError,
} from '../application/login.service';
import { LogoutService } from '../application/logout.service';
import { AuthenticationController } from './authentication.controller';

describe('AuthenticationController', () => {
  let app: INestApplication;

  const login = jest.fn<ReturnType<LoginService['login']>, Parameters<LoginService['login']>>();
  const logout = jest.fn<
    ReturnType<LogoutService['logout']>,
    Parameters<LogoutService['logout']>
  >();

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      controllers: [AuthenticationController],
      providers: [
        {
          provide: LoginService,
          useValue: {
            login,
          },
        },
        {
          provide: LogoutService,
          useValue: {
            logout,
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

  it('returns the raw one-time session result for a valid login request', async () => {
    const loginResult = {
      sessionToken: 'A'.repeat(43),
      expiresAt: '2026-08-08T09:00:00.000Z',
    };

    login.mockResolvedValue(loginResult);

    const response = await request(app.getHttpServer())
      .post('/authentication/login')
      .send({
        email: ' Admin@example.com ',
        password: ' password with spaces ',
        schoolUnitCode: ' DEV-SCHOOL ',
      })
      .expect(200);

    expect(response.body).toEqual(loginResult);

    expect(login).toHaveBeenCalledWith({
      email: ' Admin@example.com ',
      password: ' password with spaces ',
      schoolUnitCode: ' DEV-SCHOOL ',
    });

    expect(login).toHaveBeenCalledTimes(1);
  });

  it('returns 400 when the login request body does not contain string fields', async () => {
    const response = await request(app.getHttpServer())
      .post('/authentication/login')
      .send({
        email: 'admin@example.com',
        password: 123,
        schoolUnitCode: 'DEV-SCHOOL',
      })
      .expect(400);

    expect(response.body).toEqual({
      code: 'AUTHENTICATION_LOGIN_REQUEST_INVALID',
      message: 'email, password, and schoolUnitCode must be strings.',
    });

    expect(login).not.toHaveBeenCalled();
  });

  it('maps LoginUnauthorizedError to the stable 401 authentication response', async () => {
    login.mockRejectedValue(new LoginUnauthorizedError());

    const response = await request(app.getHttpServer())
      .post('/authentication/login')
      .send({
        email: 'admin@example.com',
        password: 'wrong-password',
        schoolUnitCode: 'DEV-SCHOOL',
      })
      .expect(401);

    expect(response.body).toEqual({
      code: 'AUTHENTICATION_INVALID_CREDENTIALS',
      message: 'Invalid login credentials.',
    });
  });

  it('maps LoginForbiddenError to the stable 403 authentication response', async () => {
    login.mockRejectedValue(new LoginForbiddenError());

    const response = await request(app.getHttpServer())
      .post('/authentication/login')
      .send({
        email: 'admin@example.com',
        password: 'valid-password',
        schoolUnitCode: 'DEV-SCHOOL',
      })
      .expect(403);

    expect(response.body).toEqual({
      code: 'AUTHENTICATION_FORBIDDEN',
      message: 'Authenticated account is not allowed to access the selected school unit.',
    });
  });

  it('returns 204 and forwards a Bearer token to LogoutService', async () => {
    logout.mockResolvedValue(undefined);

    await request(app.getHttpServer())
      .post('/authentication/logout')
      .set('Authorization', `Bearer ${'A'.repeat(43)}`)
      .expect(204);

    expect(logout).toHaveBeenCalledWith('A'.repeat(43));
    expect(logout).toHaveBeenCalledTimes(1);
  });

  it('returns 401 when the Authorization header is missing', async () => {
    const response = await request(app.getHttpServer()).post('/authentication/logout').expect(401);

    expect(response.body).toEqual({
      code: 'AUTHENTICATION_REQUIRED',
      message: 'Authentication is required.',
    });

    expect(logout).not.toHaveBeenCalled();
  });

  it('returns 401 when Authorization does not use Bearer syntax', async () => {
    const response = await request(app.getHttpServer())
      .post('/authentication/logout')
      .set('Authorization', 'Basic abc')
      .expect(401);

    expect(response.body).toEqual({
      code: 'AUTHENTICATION_REQUIRED',
      message: 'Authentication is required.',
    });

    expect(logout).not.toHaveBeenCalled();
  });

  it('does not validate opaque-token existence or canonical format in the HTTP layer', async () => {
    logout.mockResolvedValue(undefined);

    await request(app.getHttpServer())
      .post('/authentication/logout')
      .set('Authorization', 'Bearer noncanonical-token')
      .expect(204);

    expect(logout).toHaveBeenCalledWith('noncanonical-token');
    expect(logout).toHaveBeenCalledTimes(1);
  });
});
