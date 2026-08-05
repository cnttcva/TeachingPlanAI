import type { CurrentContextRepository } from './current-context.repository-port';
import { CurrentContextNotFoundError, CurrentContextService } from './current-context.service';
import type { CurrentContext } from './current-context.types';

describe('CurrentContextService', () => {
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

  it('trả về Current Context do repository cung cấp', async () => {
    const repository: CurrentContextRepository = {
      findCurrentContext: jest.fn().mockResolvedValue(currentContext),
    };

    const service = new CurrentContextService(repository);

    await expect(service.getCurrentContext()).resolves.toBe(currentContext);

    expect(repository.findCurrentContext).toHaveBeenCalledTimes(1);
  });

  it('ném lỗi nghiệp vụ khi không tìm thấy Current Context', async () => {
    const repository: CurrentContextRepository = {
      findCurrentContext: jest.fn().mockResolvedValue(null),
    };

    const service = new CurrentContextService(repository);

    await expect(service.getCurrentContext()).rejects.toBeInstanceOf(CurrentContextNotFoundError);

    expect(repository.findCurrentContext).toHaveBeenCalledTimes(1);
  });
});
