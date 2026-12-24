import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  FileEdit,
  Inbox,
  Mail,
  Plus,
  RefreshCw,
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
  Field,
  Input,
  LoadingState,
  Modal,
  PageHeader,
  Select,
  StatCard,
  Textarea,
} from '../../components/ui';
import { toast } from '../../components/ui/toast';
import { ApiError, api } from '../../lib/api';
import { formatDate } from '../../lib/auth';

function useInboxSubnav() {
  const { pathname } = useLocation();
  return [
    { label: 'Overview', to: '/app/inbox', active: pathname === '/app/inbox' },
    {
      label: 'All Messages',
      to: '/app/inbox/messages',
      active: pathname === '/app/inbox/messages',
    },
    {
      label: 'Drafts',
      to: '/app/inbox/drafts',
      active: pathname === '/app/inbox/drafts',
    },
    {
      label: 'AI Writing Assistant',
      to: '/app/inbox/compose',
      active: pathname === '/app/inbox/compose',
    },
  ];
}

export function InboxOverviewPage() {
  const subnav = useInboxSubnav();
  const qc = useQueryClient();
  const [syncing, setSyncing] = useState(false);
  const { data, isLoading } = useQuery<{
    threadsCount: number;
    draftsCount: number;
    googleOAuthConfigured: boolean;
    connectedMailboxes: { id: string; accountLabel: string }[];
    recentThreads: { id: string; subject: string; updatedAt: string }[];
  }>({
    queryKey: ['inbox', 'overview'],
    queryFn: () => api('/inbox/overview'),
  });

  const syncGmail = async () => {
    setSyncing(true);
    try {
      const res = await api<{ syncedMessages: number }>('/inbox/sync', {
        method: 'POST',
      });
      await qc.invalidateQueries({ queryKey: ['inbox'] });
      toast(
        'Gmail synced',
        `Imported or updated ${res.syncedMessages} recent Gmail messages.`,
      );
    } catch (err) {
      toast(
        'Gmail sync issue',
        err instanceof ApiError
          ? err.message
          : 'Connect Gmail in Settings first.',
        'error',
      );
    } finally {
      setSyncing(false);
    }
  };

  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Overview', to: '/app' }, { label: 'Inbox' }]}
        title="Inbox & Correspondence"
        subtitle="Organize professional threads, drafts, and connected Gmail outreach."
        subnav={subnav}
        actions={
          <>
            {data?.connectedMailboxes.length ? (
              <Button
                variant="secondary"
                size="sm"
                loading={syncing}
                onClick={syncGmail}
              >
                <RefreshCw className="h-3.5 w-3.5" /> Sync Gmail
              </Button>
            ) : null}
            <Link to="/app/inbox/compose">
              <Button size="sm">
                <Sparkles className="h-3.5 w-3.5" /> AI Writing Assistant
              </Button>
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Conversation Threads"
          value={data?.threadsCount ?? 0}
          accent="var(--forest)"
          to="/app/inbox/messages"
        />
        <StatCard
          label="Saved Drafts"
          value={data?.draftsCount ?? 0}
          accent="var(--emerald)"
          to="/app/inbox/drafts"
        />
        <StatCard
          label="Email Integration"
          value={data?.connectedMailboxes.length ? 'Connected' : 'Local Mode'}
          hint={
            data?.googleOAuthConfigured
              ? 'Google OAuth ready'
              : 'Configure Google OAuth in Settings'
          }
          accent="var(--amber)"
          to="/app/settings/connections"
        />
      </div>

      <Card className="space-y-3">
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
          <h2 className="font-display text-base font-semibold">
            Recent Threads
          </h2>
          <Link
            to="/app/inbox/messages"
            className="text-xs font-semibold text-[var(--emerald)] hover:underline"
          >
            All messages →
          </Link>
        </div>
        {!data?.recentThreads.length ? (
          <p className="text-sm text-[var(--ink-secondary)]">
            No correspondence logged yet. Log messages or create a draft.
          </p>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {data.recentThreads.map((t) => (
              <Link
                key={t.id}
                to={`/app/inbox/threads/${t.id}`}
                className="flex items-center justify-between py-2.5 hover:bg-[var(--bg-cream)]/40 px-2 -mx-2 rounded-lg"
              >
                <span className="text-sm font-medium">{t.subject}</span>
                <span className="text-xs text-[var(--ink-muted)]">
                  {formatDate(t.updatedAt)}
                </span>
              </Link>
            ))}
          </div>
        )}
      </Card>
      <Card className="space-y-3 border-[var(--sapphire)]/25 bg-[var(--sapphire-soft)]/35">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold">
              Connected Mailbox &amp; Correspondence
            </h2>
            <p className="text-xs text-[var(--ink-secondary)]">
              Connect your Google account in Connected Accounts to sync email
              threads and send outreach directly from OPACT.
            </p>
          </div>
          <Link to="/app/settings/connections">
            <Button variant="secondary" size="sm">
              Open Connected Accounts →
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}

export function InboxMessagesPage() {
  const subnav = useInboxSubnav();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [openLog, setOpenLog] = useState(false);
  const [form, setForm] = useState({
    subject: '',
    body: '',
    direction: 'outbound_logged' as 'outbound_logged' | 'inbound_logged',
    occurredAt: new Date().toISOString().slice(0, 10),
  });

  const { data = [], isLoading } = useQuery<
    {
      id: string;
      subject: string;
      messageCount: number;
      lastSnippet: string;
      lastDirection: string;
      updatedAt: string;
    }[]
  >({
    queryKey: ['inbox', 'threads', q],
    queryFn: () =>
      api(`/inbox/threads${q ? `?q=${encodeURIComponent(q)}` : ''}`),
  });

  const logMsg = useMutation({
    mutationFn: () =>
      api<{ threadId: string }>('/inbox/messages/log', {
        method: 'POST',
        body: form,
      }),
    onSuccess: (res) => {
      setOpenLog(false);
      qc.invalidateQueries({ queryKey: ['inbox'] });
      toast('Correspondence logged');
      navigate(`/app/inbox/threads/${res.threadId}`);
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Inbox', to: '/app/inbox' },
          { label: 'All Messages' },
        ]}
        title="All Messages"
        subtitle="Searchable threads across logged correspondence."
        subnav={subnav}
        actions={
          <Button size="sm" onClick={() => setOpenLog(true)}>
            <Plus className="h-3.5 w-3.5" /> Log correspondence
          </Button>
        }
      />
      <Card>
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search subject or message content..."
        />
      </Card>

      {isLoading ? (
        <LoadingState />
      ) : data.length === 0 ? (
        <EmptyState
          icon={<Inbox className="h-5 w-5" />}
          title="No message threads"
          description="Log incoming or outgoing correspondence to keep everything in context."
        />
      ) : (
        <div className="space-y-2.5">
          {data.map((t) => (
            <Link key={t.id} to={`/app/inbox/threads/${t.id}`}>
              <Card className="hover:border-[var(--emerald)] space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-base font-semibold">
                    {t.subject}
                  </span>
                  <div className="flex items-center gap-2">
                    <Badge tone="neutral">{t.messageCount} msgs</Badge>
                    <span className="text-xs text-[var(--ink-muted)]">
                      {formatDate(t.updatedAt)}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-[var(--ink-secondary)] line-clamp-1">
                  {t.lastSnippet}
                </p>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <Modal
        open={openLog}
        onClose={() => setOpenLog(false)}
        title="Log Correspondence"
      >
        <div className="space-y-3">
          <Field label="Subject">
            <Input
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Direction">
              <Select
                value={form.direction}
                onChange={(e) =>
                  setForm({
                    ...form,
                    direction: e.target.value as typeof form.direction,
                  })
                }
              >
                <option value="outbound_logged">Outbound (sent)</option>
                <option value="inbound_logged">Inbound (received)</option>
              </Select>
            </Field>
            <Field label="Date">
              <Input
                type="date"
                value={form.occurredAt}
                onChange={(e) =>
                  setForm({ ...form, occurredAt: e.target.value })
                }
              />
            </Field>
          </div>
          <Field label="Message content">
            <Textarea
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              rows={4}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpenLog(false)}>
              Cancel
            </Button>
            <Button
              disabled={!form.subject.trim() || !form.body.trim()}
              onClick={() => logMsg.mutate()}
              loading={logMsg.isPending}
            >
              Save log
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function InboxThreadPage() {
  const { threadId = '' } = useParams();
  const qc = useQueryClient();
  const [replyBody, setReplyBody] = useState('');
  const [direction, setDirection] = useState<
    'outbound_logged' | 'inbound_logged'
  >('outbound_logged');

  const { data: thread, isLoading } = useQuery<{
    id: string;
    subject: string;
    messages: {
      id: string;
      direction: string;
      body: string;
      occurredAt: string;
    }[];
  }>({
    queryKey: ['inbox', 'thread', threadId],
    queryFn: () => api(`/inbox/threads/${threadId}`),
    enabled: Boolean(threadId),
  });

  if (isLoading) return <LoadingState />;
  if (!thread)
    return (
      <EmptyState title="Thread not found" description="Return to inbox." />
    );

  const appendMessage = async () => {
    if (!replyBody.trim()) return;
    await api('/inbox/messages/log', {
      method: 'POST',
      body: {
        threadId: thread.id,
        subject: thread.subject,
        body: replyBody,
        direction,
        occurredAt: new Date().toISOString().slice(0, 10),
      },
    });
    setReplyBody('');
    qc.invalidateQueries({ queryKey: ['inbox'] });
    toast('Message added to thread');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Inbox', to: '/app/inbox' },
          { label: 'All Messages', to: '/app/inbox/messages' },
          { label: thread.subject },
        ]}
        title={thread.subject}
        subtitle="Focused conversation history."
      />

      <div className="space-y-3">
        {thread.messages.map((m) => (
          <Card
            key={m.id}
            className={
              m.direction.startsWith('outbound')
                ? 'bg-[var(--sage-soft)]/35'
                : ''
            }
          >
            <div className="mb-1.5 flex items-center justify-between text-xs text-[var(--ink-muted)]">
              <Badge
                tone={
                  m.direction.startsWith('outbound') ? 'emerald' : 'neutral'
                }
              >
                {m.direction.startsWith('outbound') ? 'Outbound' : 'Inbound'}
              </Badge>
              <span>{formatDate(m.occurredAt)}</span>
            </div>
            <p className="text-sm whitespace-pre-wrap">{m.body}</p>
          </Card>
        ))}
      </div>

      <Card className="space-y-3">
        <h2 className="font-display text-sm font-semibold">
          Log Follow-up Message in Thread
        </h2>
        <Select
          value={direction}
          onChange={(e) => setDirection(e.target.value as typeof direction)}
          className="w-48"
        >
          <option value="outbound_logged">Outbound (sent)</option>
          <option value="inbound_logged">Inbound (received)</option>
        </Select>
        <Textarea
          value={replyBody}
          onChange={(e) => setReplyBody(e.target.value)}
          placeholder="Paste sent or received reply..."
        />
        <Button size="sm" disabled={!replyBody.trim()} onClick={appendMessage}>
          Add to thread
        </Button>
      </Card>
    </div>
  );
}

export function InboxDraftsPage() {
  const subnav = useInboxSubnav();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ toLabel: '', subject: '', body: '' });

  const { data = [], isLoading } = useQuery<
    {
      id: string;
      toLabel: string;
      subject: string;
      body: string;
      updatedAt: string;
    }[]
  >({
    queryKey: ['inbox', 'drafts'],
    queryFn: () => api('/inbox/drafts'),
  });

  const create = async () => {
    await api('/inbox/drafts', { method: 'POST', body: form });
    setOpen(false);
    setForm({ toLabel: '', subject: '', body: '' });
    qc.invalidateQueries({ queryKey: ['inbox'] });
    toast('Draft saved');
  };

  const attemptSend = async (id: string) => {
    try {
      await api(`/inbox/drafts/${id}/send`, { method: 'POST' });
    } catch (err) {
      toast(
        'Email provider required',
        err instanceof ApiError ? err.message : 'OAuth mailbox not connected.',
        'info',
      );
    }
  };

  const remove = async (id: string) => {
    await api(`/inbox/drafts/${id}`, { method: 'DELETE' });
    qc.invalidateQueries({ queryKey: ['inbox'] });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Inbox', to: '/app/inbox' },
          { label: 'Drafts' },
        ]}
        title="Drafts"
        subtitle="Prepare outreach and follow-ups before sending."
        subnav={subnav}
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> New draft
          </Button>
        }
      />

      {isLoading ? (
        <LoadingState />
      ) : data.length === 0 ? (
        <EmptyState
          icon={<FileEdit className="h-5 w-5" />}
          title="No drafts"
          description="Create a draft or generate one in AI Writing Assistant."
        />
      ) : (
        <div className="space-y-3">
          {data.map((d) => (
            <Card key={d.id} className="space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-semibold">
                    {d.subject || 'Untitled draft'}
                  </h3>
                  <p className="text-xs text-[var(--ink-muted)]">
                    To: {d.toLabel || 'Unspecified'} · {formatDate(d.updatedAt)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => attemptSend(d.id)}
                  >
                    <Send className="h-3.5 w-3.5" /> Send via OAuth
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => remove(d.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-[#9F3620]" />
                  </Button>
                </div>
              </div>
              <p className="text-sm text-[var(--ink-secondary)] whitespace-pre-wrap">
                {d.body}
              </p>
            </Card>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Create Draft">
        <div className="space-y-3">
          <Field label="Recipient">
            <Input
              value={form.toLabel}
              onChange={(e) => setForm({ ...form, toLabel: e.target.value })}
              placeholder="name@company.com"
            />
          </Field>
          <Field label="Subject">
            <Input
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
            />
          </Field>
          <Field label="Body">
            <Textarea
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              rows={5}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={create}>Save draft</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function InboxComposePage() {
  const subnav = useInboxSubnav();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [instruction, setInstruction] = useState(
    'Write a concise, warm follow-up note after a technical conversation.',
  );
  const [context, setContext] = useState('');
  const [draftText, setDraftText] = useState('');
  const [toLabel, setToLabel] = useState('');
  const [subject, setSubject] = useState('');
  const [loading, setLoading] = useState(false);

  const generate = async () => {
    setLoading(true);
    try {
      const res = await api<{ draftText: string }>('/inbox/assist', {
        method: 'POST',
        body: { instruction, context },
      });
      setDraftText(res.draftText);
    } catch (err) {
      toast(
        'AI provider needed',
        err instanceof ApiError ? err.message : 'Configure an AI key first.',
        'info',
      );
    } finally {
      setLoading(false);
    }
  };

  const saveAsDraft = async () => {
    await api('/inbox/drafts', {
      method: 'POST',
      body: {
        toLabel,
        subject: subject || 'AI Assisted Draft',
        body: draftText,
      },
    });
    qc.invalidateQueries({ queryKey: ['inbox'] });
    toast('Saved to Drafts');
    navigate('/app/inbox/drafts');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Inbox', to: '/app/inbox' },
          { label: 'AI Writing Assistant' },
        ]}
        title="AI Writing Assistant"
        subtitle="Draft professional outreach, thank-you notes, and follow-ups using your configured AI assistant."
        subnav={subnav}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4">
          <Field label="What should the message accomplish?">
            <Textarea
              value={instruction}
              onChange={(e) => setInstruction(e.target.value)}
              rows={3}
            />
          </Field>
          <Field label="Relevant context (recipient role, meeting notes, company)">
            <Textarea
              value={context}
              onChange={(e) => setContext(e.target.value)}
              rows={4}
            />
          </Field>
          <Button onClick={generate} loading={loading}>
            <Sparkles className="h-4 w-4" /> Generate Draft
          </Button>
        </Card>

        <Card className="space-y-4">
          <Field label="To">
            <Input
              value={toLabel}
              onChange={(e) => setToLabel(e.target.value)}
              placeholder="recipient@company.com"
            />
          </Field>
          <Field label="Subject">
            <Input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Following up on..."
            />
          </Field>
          <Field label="Draft output (editable)">
            <Textarea
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              rows={7}
              placeholder="Generated draft appears here..."
            />
          </Field>
          <Button
            variant="secondary"
            disabled={!draftText.trim()}
            onClick={saveAsDraft}
          >
            <Mail className="h-4 w-4" /> Save to Drafts
          </Button>
        </Card>
      </div>
    </div>
  );
}
