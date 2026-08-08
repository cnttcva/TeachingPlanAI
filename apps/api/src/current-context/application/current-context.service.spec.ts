import type {
  CurrentContextIdentity,
  CurrentContextRepository,
} from './current-context.repository-port';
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

  const identity: CurrentContextIdentity = {
    schoolUnitMembershipId: 'd6bacf66-733f-428f-b2b1-aa8c9c3da706',
    userId: '2773ee33-8bd7-40b2-914d-102ccd18d1c6',
    schoolUnitId: '4cca59fe-47d3-4190-ad67-66a2de7df618',
  };

  it('trả về Current Context từ transitional Development repository path', async () => {
    const findCurrentContext = jest.fn().mockResolvedValue(currentContext);
    const findCurrentContextForIdentity = jest.fn();

    const repository: CurrentContextRepository = {
      findCurrentContext,
      findCurrentContextForIdentity,
    };

    const service = new CurrentContextService(repository);

    await expect(service.getCurrentContext()).resolves.toBe(currentContext);

    expect(findCurrentContext).toHaveBeenCalledTimes(1);
    expect(findCurrentContextForIdentity).not.toHaveBeenCalled();
  });

  it('ném lỗi nghiệp vụ khi transitional Development path không tìm thấy Current Context', async () => {
    const findCurrentContext = jest.fn().mockResolvedValue(null);
    const findCurrentContextForIdentity = jest.fn();

    const repository: CurrentContextRepository = {
      findCurrentContext,
      findCurrentContextForIdentity,
    };

    const service = new CurrentContextService(repository);

    await expect(service.getCurrentContext()).rejects.toBeInstanceOf(CurrentContextNotFoundError);

    expect(findCurrentContext).toHaveBeenCalledTimes(1);
    expect(findCurrentContextForIdentity).not.toHaveBeenCalled();
  });

  it('trả về Current Context được scope bởi authenticated identity', async () => {
    const findCurrentContext = jest.fn();
    const findCurrentContextForIdentity = jest.fn().mockResolvedValue(currentContext);

    const repository: CurrentContextRepository = {
      findCurrentContext,
      findCurrentContextForIdentity,
    };

    const service = new CurrentContextService(repository);

    await expect(service.getCurrentContextForIdentity(identity)).resolves.toBe(currentContext);

    expect(findCurrentContextForIdentity).toHaveBeenCalledWith(identity);
    expect(findCurrentContextForIdentity).toHaveBeenCalledTimes(1);
    expect(findCurrentContext).not.toHaveBeenCalled();
  });

  it('ném lỗi nghiệp vụ khi authenticated identity không có Current Context tương ứng', async () => {
    const findCurrentContext = jest.fn();
    const findCurrentContextForIdentity = jest.fn().mockResolvedValue(null);

    const repository: CurrentContextRepository = {
      findCurrentContext,
      findCurrentContextForIdentity,
    };

    const service = new CurrentContextService(repository);

    await expect(service.getCurrentContextForIdentity(identity)).rejects.toBeInstanceOf(
      CurrentContextNotFoundError,
    );

    expect(findCurrentContextForIdentity).toHaveBeenCalledWith(identity);
    expect(findCurrentContextForIdentity).toHaveBeenCalledTimes(1);
    expect(findCurrentContext).not.toHaveBeenCalled();
  });
});
