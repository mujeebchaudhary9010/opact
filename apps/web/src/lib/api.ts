export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public issues?: unknown[],
  ) {
    super(message);
  }
}

type RequestOptions = {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
};

export async function api<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const isFormData =
    typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(method !== 'GET' && method !== 'HEAD'
      ? { 'x-opact-client': 'web' }
      : {}),
    ...(!isFormData && options.body !== undefined
      ? { 'content-type': 'application/json' }
      : {}),
    ...options.headers,
  };

  const response = await fetch(
    `/api${path.startsWith('/') ? path : `/${path}`}`,
    {
      method,
      credentials: 'include',
      headers,
      body:
        options.body === undefined
          ? undefined
          : isFormData
            ? (options.body as FormData)
            : JSON.stringify(options.body),
    },
  );

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json()
    : null;

  if (!response.ok) {
    const err = payload?.error;
    throw new ApiError(
      response.status,
      err?.code || 'request_failed',
      err?.message || `Request failed (${response.status}).`,
      err?.issues,
    );
  }

  return (payload?.data ?? payload) as T;
}

export async function streamAiMessage(
  conversationId: string,
  body: Record<string, unknown>,
  callbacks: {
    onToken: (token: string) => void;
    onDone: (info: {
      messageId: string;
      provider: string;
      model: string;
    }) => void;
    onError: (message: string) => void;
  },
) {
  const response = await fetch(
    `/api/ai/conversations/${conversationId}/messages`,
    {
      method: 'POST',
      credentials: 'include',
      headers: {
        'content-type': 'application/json',
        accept: 'text/event-stream',
        'x-opact-client': 'web',
      },
      body: JSON.stringify(body),
    },
  );

  if (!response.ok || !response.body) {
    const json = await response.json().catch(() => null);
    throw new ApiError(
      response.status,
      json?.error?.code || 'ai_failed',
      json?.error?.message || `AI request failed (${response.status}).`,
    );
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let currentEvent = 'message';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;
      if (line.startsWith('event:')) {
        currentEvent = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        const data = JSON.parse(line.slice(5).trim());
        if (currentEvent === 'token') callbacks.onToken(data.token || '');
        else if (currentEvent === 'done') callbacks.onDone(data);
        else if (currentEvent === 'error')
          callbacks.onError(data.message || 'AI streaming error.');
      }
    }
  }
}
