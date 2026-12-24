import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bookmark,
  BookmarkCheck,
  KeyRound,
  MessageSquarePlus,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  LoadingState,
  PageHeader,
  StatCard,
  Textarea,
} from '../../components/ui';
import { AiCompanionCharacter } from '../../components/ui/Characters';
import { toast } from '../../components/ui/toast';
import { ApiError, api, streamAiMessage } from '../../lib/api';
import { formatDate } from '../../lib/auth';

type Conversation = {
  id: string;
  title: string;
  saved: boolean;
  createdAt: string;
  updatedAt: string;
};

const SUGGESTED_PROMPTS = [
  {
    purpose: 'career_advice',
    title: 'Clarify next career move',
    prompt:
      'Based on my profile and goals, what are the highest-leverage next steps I should take this month?',
  },
  {
    purpose: 'cv_review',
    title: 'Critique CV positioning',
    prompt:
      'Review my attached CV or profile summary and suggest concrete improvements for clarity and measurable impact.',
  },
  {
    purpose: 'job_fit',
    title: 'Evaluate role compatibility',
    prompt:
      'Evaluate how my strengths and gaps align with the selected opportunity and suggest how to bridge missing areas.',
  },
  {
    purpose: 'interview_prep',
    title: 'Prepare targeted interview stories',
    prompt:
      'Give me 5 tailored behavioral and technical questions to prepare for, with brief coaching notes.',
  },
];

function useAiSubnav() {
  const { pathname } = useLocation();
  return [
    { label: 'Assistant Home', to: '/app/ai', active: pathname === '/app/ai' },
    {
      label: 'Saved Conversations',
      to: '/app/ai/saved',
      active: pathname === '/app/ai/saved',
    },
    {
      label: 'Usage Info',
      to: '/app/ai/usage',
      active: pathname === '/app/ai/usage',
    },
    { label: 'AI Preferences & Keys', to: '/app/settings/ai', active: false },
  ];
}

export function AiHomePage() {
  const subnav = useAiSubnav();
  const navigate = useNavigate();
  const [prompt, setPrompt] = useState('');
  const [creating, setCreating] = useState(false);

  const { data: providersData } = useQuery<{
    providers: { id: string; configured: boolean; name: string }[];
  }>({
    queryKey: ['ai', 'providers'],
    queryFn: () => api('/ai/providers'),
  });
  const { data: conversations = [] } = useQuery<Conversation[]>({
    queryKey: ['ai', 'conversations'],
    queryFn: () => api('/ai/conversations'),
  });

  const configuredProviders =
    providersData?.providers.filter((p) => p.configured) || [];

  const startConversation = async (
    initialPrompt?: string,
    initialPurpose?: string,
  ) => {
    setCreating(true);
    try {
      const conv = await api<Conversation>('/ai/conversations', {
        method: 'POST',
        body: {
          title: (initialPrompt || prompt || 'New career conversation').slice(
            0,
            72,
          ),
        },
      });
      const text = initialPrompt ?? prompt;
      navigate(`/app/ai/chat/${conv.id}`, {
        state: text.trim()
          ? { initialPrompt: text.trim(), purpose: initialPurpose || 'general' }
          : undefined,
      });
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Overview', to: '/app' },
          { label: 'AI Assistant' },
        ]}
        title="OPACT AI Assistant"
        subtitle="Context-aware career reasoning connected to your preferred AI provider."
        subnav={subnav}
        actions={
          <Link to="/app/settings/ai">
            <Button variant="secondary" size="sm">
              <KeyRound className="h-3.5 w-3.5" /> AI Keys (
              {configuredProviders.length} active)
            </Button>
          </Link>
        }
      />

      {configuredProviders.length === 0 ? (
        <Card className="border-[var(--amber)]/50 bg-[var(--amber-soft)]/50 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#7A4E0B]">
              No AI provider connected yet
            </p>
            <p className="text-xs text-[var(--ink-secondary)]">
              Add a Gemini, Groq, or OpenRouter key in AI Settings to run live
              prompts. All other OPACT modules work without an AI key.
            </p>
          </div>
          <Link to="/app/settings/ai">
            <Button size="sm">Add AI Key</Button>
          </Link>
        </Card>
      ) : null}

      <Card className="bg-gradient-to-br from-[var(--bg-surface)] via-[var(--bg-surface)] to-[var(--lavender-soft)]/55 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[var(--indigo)]" />
              <h2 className="font-display text-base font-semibold">
                Ask Anything Across Your Career OS
              </h2>
              <Badge tone="indigo">Full Workspace Access</Badge>
            </div>
            <p className="text-xs text-[var(--ink-secondary)]">
              No topic or company restrictions — AI automatically reasons over
              your profile, CV, jobs, companies, applications, interviews, and
              network.
            </p>
          </div>
          <AiCompanionCharacter className="h-32 w-32 shrink-0 animate-float" />
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ask anything: compare opportunities, critique your CV, plan interviews, draft outreach, or analyze any company..."
              rows={3}
            />
          </div>
          <Button onClick={() => startConversation()} loading={creating}>
            <MessageSquarePlus className="h-4 w-4" /> Start Chat
          </Button>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        {SUGGESTED_PROMPTS.map((item) => (
          <Card
            key={item.title}
            className="flex flex-col justify-between space-y-3"
          >
            <div>
              <Badge tone="lavender">{item.purpose.replace('_', ' ')}</Badge>
              <h3 className="mt-2 font-display text-sm font-semibold">
                {item.title}
              </h3>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                {item.prompt}
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => startConversation(item.prompt, item.purpose)}
            >
              Use prompt
            </Button>
          </Card>
        ))}
      </div>

      {conversations.length > 0 ? (
        <Card className="space-y-3">
          <h2 className="font-display text-base font-semibold">
            Recent Conversations
          </h2>
          <div className="divide-y divide-[var(--border)]">
            {conversations.slice(0, 6).map((c) => (
              <Link
                key={c.id}
                to={`/app/ai/chat/${c.id}`}
                className="flex items-center justify-between py-2.5 hover:bg-[var(--bg-cream)]/40 px-2 -mx-2 rounded-lg"
              >
                <span className="text-sm font-medium">{c.title}</span>
                <span className="text-xs text-[var(--ink-muted)]">
                  {formatDate(c.updatedAt)}
                </span>
              </Link>
            ))}
          </div>
        </Card>
      ) : null}
    </div>
  );
}

export function AiConversationPage() {
  const { conversationId = '' } = useParams();
  const location = useLocation();
  const qc = useQueryClient();
  const initialState = location.state as {
    initialPrompt?: string;
    purpose?: string;
  } | null;

  const { data: conv, isLoading } = useQuery<
    Conversation & {
      messages: {
        id: string;
        role: 'user' | 'assistant';
        content: string;
        purpose: string;
        createdAt: string;
      }[];
    }
  >({
    queryKey: ['ai', 'conversation', conversationId],
    queryFn: () => api(`/ai/conversations/${conversationId}`),
    enabled: Boolean(conversationId),
  });

  const [input, setInput] = useState(initialState?.initialPrompt || '');
  const [streamingText, setStreamingText] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [streamError, setStreamError] = useState('');

  const sendMessage = async () => {
    if (!input.trim() || streaming) return;
    setStreamError('');
    setStreaming(true);
    setStreamingText('');
    const content = input.trim();
    setInput('');
    try {
      await streamAiMessage(
        conversationId,
        {
          content,
          purpose: initialState?.purpose || 'general',
          jobId: null,
          companyId: null,
          fileId: null,
        },
        {
          onToken: (tok) => setStreamingText((prev) => prev + tok),
          onDone: () => {
            setStreamingText('');
            setStreaming(false);
            qc.invalidateQueries({
              queryKey: ['ai', 'conversation', conversationId],
            });
            qc.invalidateQueries({ queryKey: ['ai', 'usage'] });
          },
          onError: (msg) => {
            setStreamError(msg);
            setStreaming(false);
          },
        },
      );
    } catch (err) {
      setStreamError(
        err instanceof ApiError ? err.message : 'Unable to complete AI prompt.',
      );
      setStreaming(false);
    }
  };

  const toggleSave = async () => {
    if (!conv) return;
    await api(`/ai/conversations/${conv.id}`, {
      method: 'PATCH',
      body: { saved: !conv.saved },
    });
    qc.invalidateQueries({ queryKey: ['ai'] });
    toast(conv.saved ? 'Removed from saved' : 'Conversation saved');
  };

  if (isLoading) return <LoadingState />;
  if (!conv)
    return (
      <EmptyState
        title="Conversation not found"
        description="Return to AI Assistant home."
      />
    );

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: 'AI Assistant', to: '/app/ai' },
          { label: conv.title },
        ]}
        title={conv.title}
        subtitle="Full OPACT workspace access enabled (profile, CV, jobs, companies, applications, interviews, contacts & relationships)."
        actions={
          <Button variant="secondary" size="sm" onClick={toggleSave}>
            {conv.saved ? (
              <BookmarkCheck className="h-4 w-4 text-[var(--emerald)]" />
            ) : (
              <Bookmark className="h-4 w-4" />
            )}
            {conv.saved ? 'Saved' : 'Save conversation'}
          </Button>
        }
      />

      {streamError ? <ErrorBanner message={streamError} /> : null}

      <div className="space-y-3">
        {conv.messages.map((m) => (
          <Card
            key={m.id}
            className={
              m.role === 'user'
                ? 'bg-[var(--bg-cream)]/70 border-[var(--border)]'
                : 'bg-[var(--bg-surface)]'
            }
          >
            <div className="mb-1.5 flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
              <span className="font-semibold uppercase tracking-wider">
                {m.role === 'user' ? 'You' : 'OPACT Assistant'}
              </span>
              <span>{formatDate(m.createdAt)}</span>
            </div>
            <div className="text-sm leading-relaxed whitespace-pre-wrap text-[var(--ink-primary)]">
              {m.content}
            </div>
          </Card>
        ))}

        {streaming ? (
          <Card className="border-[var(--lavender)] bg-[var(--bg-surface)]">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#5D4984]">
              <span className="h-2 w-2 rounded-full bg-[#5D4984] animate-ai-dot" />
              Thinking &amp; streaming response...
            </div>
            <div className="text-sm leading-relaxed whitespace-pre-wrap">
              {streamingText}
            </div>
          </Card>
        ) : null}
      </div>

      <Card className="space-y-3">
        <div className="flex items-center justify-between text-xs text-[var(--ink-secondary)]">
          <span className="inline-flex items-center gap-1.5 font-medium text-[var(--indigo)]">
            <Sparkles className="h-3.5 w-3.5" />
            Full workspace context active — ask about any topic, role, company,
            or CV detail
          </span>
        </div>
        <div className="flex gap-2 items-end">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Write your prompt..."
            rows={2}
            className="flex-1"
          />
          <Button disabled={!input.trim() || streaming} onClick={sendMessage}>
            <Send className="h-4 w-4" /> Send
          </Button>
        </div>
      </Card>
    </div>
  );
}

export function AiSavedConversationsPage() {
  const subnav = useAiSubnav();
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery<Conversation[]>({
    queryKey: ['ai', 'conversations', 'saved'],
    queryFn: () => api('/ai/conversations?saved=1'),
  });

  const remove = async (id: string) => {
    await api(`/ai/conversations/${id}`, { method: 'DELETE' });
    qc.invalidateQueries({ queryKey: ['ai'] });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'AI Assistant', to: '/app/ai' },
          { label: 'Saved Conversations' },
        ]}
        title="Saved Conversations"
        subtitle="Bookmarked career analyses and guidance threads."
        subnav={subnav}
      />
      {isLoading ? (
        <LoadingState />
      ) : data.length === 0 ? (
        <EmptyState
          icon={<Bookmark className="h-5 w-5" />}
          title="No saved conversations"
          description="Bookmark any conversation inside the chat view."
        />
      ) : (
        <div className="space-y-2.5">
          {data.map((c) => (
            <Card
              key={c.id}
              className="flex items-center justify-between gap-4"
            >
              <div>
                <Link
                  to={`/app/ai/chat/${c.id}`}
                  className="font-display text-base font-semibold hover:text-[var(--emerald)]"
                >
                  {c.title}
                </Link>
                <p className="text-xs text-[var(--ink-muted)]">
                  Updated {formatDate(c.updatedAt)}
                </p>
              </div>
              <div className="flex gap-2">
                <Link to={`/app/ai/chat/${c.id}`}>
                  <Button variant="secondary" size="sm">
                    Open
                  </Button>
                </Link>
                <Button variant="ghost" size="sm" onClick={() => remove(c.id)}>
                  <Trash2 className="h-3.5 w-3.5 text-[#9F3620]" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function AiUsagePage() {
  const subnav = useAiSubnav();
  const { data, isLoading } = useQuery<{
    totals: { promptChars: number; completionChars: number; requests: number };
    records: {
      id: string;
      provider: string;
      model: string;
      promptChars: number;
      completionChars: number;
      createdAt: string;
    }[];
  }>({
    queryKey: ['ai', 'usage'],
    queryFn: () => api('/ai/usage'),
  });

  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'AI Assistant', to: '/app/ai' },
          { label: 'Usage Info' },
        ]}
        title="AI Usage Information"
        subtitle="Transparent request log across your connected AI providers."
        subnav={subnav}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Requests"
          value={data?.totals.requests ?? 0}
          accent="var(--forest)"
        />
        <StatCard
          label="Prompt Characters"
          value={(data?.totals.promptChars ?? 0).toLocaleString()}
          accent="var(--emerald)"
        />
        <StatCard
          label="Response Characters"
          value={(data?.totals.completionChars ?? 0).toLocaleString()}
          accent="var(--lavender)"
        />
      </div>

      <Card>
        <h2 className="font-display text-base font-semibold pb-3 border-b border-[var(--border)]">
          Recent Requests
        </h2>
        {!data?.records.length ? (
          <p className="pt-3 text-sm text-[var(--ink-secondary)]">
            No AI requests executed yet.
          </p>
        ) : (
          <div className="divide-y divide-[var(--border)] text-xs">
            {data.records.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between py-2.5"
              >
                <div>
                  <span className="font-semibold uppercase">{r.provider}</span>{' '}
                  · {r.model}
                </div>
                <div className="text-[var(--ink-secondary)] tabular-nums">
                  {r.promptChars} in / {r.completionChars} out ·{' '}
                  {formatDate(r.createdAt)}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
