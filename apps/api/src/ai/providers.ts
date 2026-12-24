export type ProviderId = 'gemini' | 'groq' | 'openrouter';

export type ChatMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

export type ProviderResult = {
  text: string;
  model: string;
};

const DEFAULT_MODELS: Record<ProviderId, string> = {
  gemini: 'gemini-3.8-flash',
  groq: 'llama-3.3-70b-versatile',
  openrouter: 'openai/gpt-4o-mini',
};

export function defaultModel(provider: ProviderId): string {
  return DEFAULT_MODELS[provider];
}

export async function listProviderModels(
  provider: ProviderId,
  apiKey: string,
): Promise<string[]> {
  if (provider === 'gemini') {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`,
    );
    if (!response.ok) return [];
    const json = (await response.json()) as {
      models?: { name?: string; supportedGenerationMethods?: string[] }[];
    };
    return (json.models || [])
      .filter((m) =>
        (m.supportedGenerationMethods || []).includes('generateContent'),
      )
      .map((m) => (m.name || '').replace(/^models\//, ''))
      .filter(Boolean);
  }
  const url =
    provider === 'groq'
      ? 'https://api.groq.com/openai/v1/models'
      : 'https://openrouter.ai/api/v1/models';
  const response = await fetch(url, {
    headers: { authorization: `Bearer ${apiKey}` },
  });
  if (!response.ok) return [];
  const json = (await response.json()) as { data?: { id?: string }[] };
  return (json.data || [])
    .map((m) => m.id || '')
    .filter(Boolean)
    .slice(0, 60);
}

export async function validateProviderKey(
  provider: ProviderId,
  apiKey: string,
): Promise<{ ok: boolean; detail: string }> {
  try {
    if (provider === 'gemini') {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`,
      );
      if (!response.ok)
        return {
          ok: false,
          detail: `Gemini declined the key (${response.status}).`,
        };
      return { ok: true, detail: 'Gemini accepted the key.' };
    }
    const url =
      provider === 'groq'
        ? 'https://api.groq.com/openai/v1/models'
        : 'https://openrouter.ai/api/v1/models';
    const response = await fetch(url, {
      headers: { authorization: `Bearer ${apiKey}` },
    });
    if (!response.ok)
      return {
        ok: false,
        detail: `${provider} declined the key (${response.status}).`,
      };
    return { ok: true, detail: `${provider} accepted the key.` };
  } catch {
    return { ok: false, detail: 'The provider could not be reached.' };
  }
}

export async function completeChat(options: {
  provider: ProviderId;
  apiKey: string;
  model: string;
  messages: ChatMessage[];
  temperature: number;
  onToken?: (token: string) => void;
}): Promise<ProviderResult> {
  if (options.provider === 'gemini') return gemini(options);
  return openAiCompatible(options);
}

async function gemini(options: {
  apiKey: string;
  model: string;
  messages: ChatMessage[];
  temperature: number;
  onToken?: (token: string) => void;
}): Promise<ProviderResult> {
  const system = options.messages
    .filter((message) => message.role === 'system')
    .map((message) => message.content)
    .join('\n');
  const contents = options.messages
    .filter((message) => message.role !== 'system')
    .map((message) => ({
      role: message.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: message.content }],
    }));
  const modelId = options.model.replace(/^models\//, '');
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(options.apiKey)}`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: system ? { parts: [{ text: system }] } : undefined,
        contents,
        generationConfig: { temperature: options.temperature },
      }),
    },
  );
  if (!response.ok || !response.body) {
    const detail = await safeText(response);
    throw new Error(detail || `Gemini request failed (${response.status}).`);
  }
  let text = '';
  for await (const chunk of sse(response.body)) {
    const piece = geminiText(chunk);
    if (!piece) continue;
    text += piece;
    options.onToken?.(piece);
  }
  return { text, model: options.model };
}

function geminiText(raw: string): string {
  try {
    const json = JSON.parse(raw) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    return (
      json.candidates?.[0]?.content?.parts
        ?.map((part) => part.text || '')
        .join('') || ''
    );
  } catch {
    return '';
  }
}

async function openAiCompatible(options: {
  provider: ProviderId;
  apiKey: string;
  model: string;
  messages: ChatMessage[];
  temperature: number;
  onToken?: (token: string) => void;
}): Promise<ProviderResult> {
  const endpoint =
    options.provider === 'groq'
      ? 'https://api.groq.com/openai/v1/chat/completions'
      : 'https://openrouter.ai/api/v1/chat/completions';
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${options.apiKey}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: options.model,
      temperature: options.temperature,
      stream: true,
      messages: options.messages,
    }),
  });
  if (!response.ok || !response.body) {
    const detail = await safeText(response);
    throw new Error(
      detail || `${options.provider} request failed (${response.status}).`,
    );
  }
  let text = '';
  for await (const chunk of sse(response.body)) {
    if (chunk === '[DONE]') break;
    try {
      const json = JSON.parse(chunk) as {
        choices?: { delta?: { content?: string } }[];
      };
      const piece = json.choices?.[0]?.delta?.content || '';
      if (!piece) continue;
      text += piece;
      options.onToken?.(piece);
    } catch {
      // Ignore keepalives that are not JSON.
    }
  }
  return { text, model: options.model };
}

async function* sse(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split('\n');
    buffer = parts.pop() || '';
    for (const part of parts) {
      const line = part.trim();
      if (!line.startsWith('data:')) continue;
      yield line.slice(5).trim();
    }
  }
}

async function safeText(response: Response): Promise<string> {
  try {
    const text = await response.text();
    return text.slice(0, 240);
  } catch {
    return '';
  }
}
