import { NotFoundException } from '@nestjs/common';

import {
  CurrentContextNotFoundError,
  type CurrentContextService,
} from '../application/current-context.service';
import type { CurrentContext } from '../application/current-context.types';
import { CurrentContextController } from './current-context.controller';

describe('CurrentContextController', () => {
  const currentContext: CurrentContext = {
    schoolUnit: {
      id: '4cca59fe-47d3-4190-ad67-66a2de7df618',
      code: 'DEV_SCHOOL',
      name: 'Trường học Development',
      status: 'ACTIVE',
    },
    user: {
      id: '2773ee33-8bd7-40b2-914d-102ccd18d1c6',
      email: 'admin@teaching-plan-ai.local',
      displayName: 'Quản trị viên Development',
      status: 'ACTIVE',
    },
    membership: {
      id: 'd6bacf66-733f-428f-b2b1-aa8c9c3da706',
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

  it('trả về Current Context từ application service', async () => {
    const getCurrentContext = jest.fn().mockResolvedValue(currentContext);

    const service = {
      getCurrentContext,
    } as unknown as CurrentContextService;

    const controller = new CurrentContextController(service);

    await expect(controller.getCurrentContext()).resolves.toBe(currentContext);

    expect(getCurrentContext).toHaveBeenCalledTimes(1);
  });

  it('chuyển lỗi không tìm thấy thành HTTP 404', async () => {
    const getCurrentContext = jest.fn().mockRejectedValue(new CurrentContextNotFoundError());

    const service = {
      getCurrentContext,
    } as unknown as CurrentContextService;

    const controller = new CurrentContextController(service);

    let capturedError: unknown;

    try {
      await controller.getCurrentContext();
    } catch (error: unknown) {
      capturedError = error;
    }

    expect(capturedError).toBeInstanceOf(NotFoundException);

    const notFoundException = capturedError as NotFoundException;

    expect(notFoundException.getStatus()).toBe(404);

    expect(notFoundException.getResponse()).toEqual({
      code: 'CURRENT_CONTEXT_NOT_FOUND',
      message: 'Không tìm thấy Current Context đang hoạt động.',
    });

    expect(getCurrentContext).toHaveBeenCalledTimes(1);
  });

  it('không che giấu lỗi hạ tầng không xác định', async () => {
    const infrastructureError = new Error('Database unavailable.');

    const getCurrentContext = jest.fn().mockRejectedValue(infrastructureError);

    const service = {
      getCurrentContext,
    } as unknown as CurrentContextService;

    const controller = new CurrentContextController(service);

    await expect(controller.getCurrentContext()).rejects.toBe(infrastructureError);

    expect(getCurrentContext).toHaveBeenCalledTimes(1);
  });
});
