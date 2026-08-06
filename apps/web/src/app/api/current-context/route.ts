import { isCurrentContext } from '@/features/current-context/current-context-contract';

const noStoreHeaders = {
  'Cache-Control': 'no-store',
} as const;

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function getUpstreamCurrentContextUrl(): URL {
  const configuredBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();

  if (!configuredBaseUrl) {
    throw new Error('NEXT_PUBLIC_API_BASE_URL is not configured.');
  }

  const normalizedBaseUrl = configuredBaseUrl.endsWith('/')
    ? configuredBaseUrl
    : `${configuredBaseUrl}/`;

  return new URL('current-context', normalizedBaseUrl);
}

export async function GET(): Promise<Response> {
  try {
    const upstreamResponse = await fetch(getUpstreamCurrentContextUrl(), {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    if (upstreamResponse.status === 404) {
      return Response.json(
        {
          code: 'CURRENT_CONTEXT_NOT_FOUND',
          message: 'Không tìm thấy Current Context đang hoạt động.',
        },
        {
          status: 404,
          headers: noStoreHeaders,
        },
      );
    }

    if (!upstreamResponse.ok) {
      return Response.json(
        {
          code: 'CURRENT_CONTEXT_UPSTREAM_ERROR',
          message: 'Không thể tải Current Context từ dịch vụ API.',
        },
        {
          status: 502,
          headers: noStoreHeaders,
        },
      );
    }

    const payload = await readJson(upstreamResponse);

    if (!isCurrentContext(payload)) {
      return Response.json(
        {
          code: 'CURRENT_CONTEXT_INVALID_RESPONSE',
          message: 'Dịch vụ API trả về Current Context không hợp lệ.',
        },
        {
          status: 502,
          headers: noStoreHeaders,
        },
      );
    }

    return Response.json(payload, {
      status: 200,
      headers: noStoreHeaders,
    });
  } catch {
    return Response.json(
      {
        code: 'CURRENT_CONTEXT_UPSTREAM_UNAVAILABLE',
        message: 'Dịch vụ API hiện không khả dụng.',
      },
      {
        status: 503,
        headers: noStoreHeaders,
      },
    );
  }
}
