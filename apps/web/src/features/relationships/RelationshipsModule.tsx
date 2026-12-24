import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Calendar,
  CheckCircle2,
  MessageSquare,
  Plus,
  StickyNote,
  Tag,
  Trash2,
  Users,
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
  Monogram,
  PageHeader,
  Select,
  StatCard,
  Textarea,
} from '../../components/ui';
import { toast } from '../../components/ui/toast';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/auth';

type Contact = {
  id: string;
  fullName: string;
  headline: string;
  email: string;
  phone: string;
  companyName: string;
  title: string;
  location: string;
  warmth: 'new' | 'warm' | 'close';
  categories: { id: string; name: string; color: string }[];
  updatedAt: string;
};

type Category = {
  id: string;
  name: string;
  color: string;
  contactCount?: number;
};

function useRelSubnav() {
  const { pathname } = useLocation();
  return [
    {
      label: 'Overview',
      to: '/app/relationships',
      active: pathname === '/app/relationships',
    },
    {
      label: 'All Contacts',
      to: '/app/relationships/contacts',
      active: pathname.startsWith('/app/relationships/contacts'),
    },
    {
      label: 'Interactions',
      to: '/app/relationships/interactions',
      active: pathname === '/app/relationships/interactions',
    },
    {
      label: 'Follow-ups',
      to: '/app/relationships/follow-ups',
      active: pathname === '/app/relationships/follow-ups',
    },
    {
      label: 'Categories',
      to: '/app/relationships/categories',
      active: pathname === '/app/relationships/categories',
    },
    {
      label: 'Notes',
      to: '/app/relationships/notes',
      active: pathname === '/app/relationships/notes',
    },
  ];
}

export function RelationshipOverviewPage() {
  const subnav = useRelSubnav();
  const { data, isLoading } = useQuery<{
    totalContacts: number;
    byWarmth: { new: number; warm: number; close: number };
    openFollowUps: {
      id: string;
      contactId: string;
      contactName: string;
      dueOn: string;
      note: string;
    }[];
    recentInteractions: {
      id: string;
      contactId: string;
      contactName: string;
      channel: string;
      summary: string;
      occurredAt: string;
    }[];
    categories: Category[];
  }>({
    queryKey: ['relationships', 'overview'],
    queryFn: () => api('/relationships/overview'),
  });

  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Overview', to: '/app' },
          { label: 'Relationships' },
        ]}
        title="Relationship Manager"
        subtitle="Nurture meaningful professional relationships with interaction logs, categories, notes, and follow-up reminders."
        subnav={subnav}
        actions={
          <Link to="/app/relationships/contacts">
            <Button size="sm">Manage Contacts</Button>
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard
          label="Total Contacts"
          value={data?.totalContacts ?? 0}
          accent="var(--forest)"
          to="/app/relationships/contacts"
        />
        <StatCard
          label="Close & Warm"
          value={(data?.byWarmth.close ?? 0) + (data?.byWarmth.warm ?? 0)}
          accent="var(--emerald)"
        />
        <StatCard
          label="Open Follow-ups"
          value={data?.openFollowUps.length ?? 0}
          accent="var(--amber)"
          to="/app/relationships/follow-ups"
        />
        <StatCard
          label="Categories"
          value={data?.categories.length ?? 0}
          accent="var(--lavender)"
          to="/app/relationships/categories"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-3">
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
            <h2 className="font-display text-base font-semibold">
              Upcoming Follow-ups
            </h2>
            <Link
              to="/app/relationships/follow-ups"
              className="text-xs font-semibold text-[var(--emerald)] hover:underline"
            >
              Manage all →
            </Link>
          </div>
          {!data?.openFollowUps.length ? (
            <p className="text-sm text-[var(--ink-secondary)]">
              No open follow-ups scheduled.
            </p>
          ) : (
            <div className="space-y-2">
              {data.openFollowUps.map((fu) => (
                <Link
                  key={fu.id}
                  to={`/app/relationships/contacts/${fu.contactId}`}
                  className="flex items-center justify-between rounded-lg bg-[var(--bg-cream)]/50 p-2.5 hover:bg-[var(--bg-cream)]"
                >
                  <div>
                    <p className="text-sm font-semibold">{fu.contactName}</p>
                    <p className="text-xs text-[var(--ink-secondary)]">
                      {fu.note || 'Check-in'}
                    </p>
                  </div>
                  <Badge tone="amber">Due {formatDate(fu.dueOn)}</Badge>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
            <h2 className="font-display text-base font-semibold">
              Recent Interactions
            </h2>
            <Link
              to="/app/relationships/interactions"
              className="text-xs font-semibold text-[var(--emerald)] hover:underline"
            >
              Timeline →
            </Link>
          </div>
          {!data?.recentInteractions.length ? (
            <p className="text-sm text-[var(--ink-secondary)]">
              Log meetings, calls, or emails inside any contact profile.
            </p>
          ) : (
            <div className="space-y-2">
              {data.recentInteractions.map((item) => (
                <Link
                  key={item.id}
                  to={`/app/relationships/contacts/${item.contactId}`}
                  className="block rounded-lg border border-[var(--border)] p-2.5 hover:border-[var(--emerald)]"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--ink-primary)]">
                      {item.contactName}
                    </span>
                    <span className="text-[var(--ink-muted)]">
                      {item.channel} · {formatDate(item.occurredAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                    {item.summary}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

export function ContactsListPage() {
  const subnav = useRelSubnav();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [warmth, setWarmth] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    title: '',
    companyName: '',
    email: '',
    phone: '',
    location: '',
    headline: '',
    warmth: 'new' as 'new' | 'warm' | 'close',
    categoryIds: [] as string[],
  });

  const qs = new URLSearchParams({
    ...(q ? { q } : {}),
    ...(warmth ? { warmth } : {}),
    ...(categoryId ? { categoryId } : {}),
  }).toString();

  const { data: contacts = [], isLoading } = useQuery<Contact[]>({
    queryKey: ['relationships', 'contacts', qs],
    queryFn: () => api(`/relationships/contacts?${qs}`),
  });
  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['relationships', 'categories'],
    queryFn: () => api('/relationships/categories'),
  });

  const create = useMutation({
    mutationFn: () =>
      api<{ id: string }>('/relationships/contacts', {
        method: 'POST',
        body: form,
      }),
    onSuccess: (res) => {
      setOpen(false);
      qc.invalidateQueries({ queryKey: ['relationships'] });
      toast('Contact created');
      navigate(`/app/relationships/contacts/${res.id}`);
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Relationships', to: '/app/relationships' },
          { label: 'All Contacts' },
        ]}
        title="Contacts"
        subtitle="Your private professional address book."
        subnav={subnav}
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> New contact
          </Button>
        }
      />

      <Card>
        <div className="grid gap-3 sm:grid-cols-3">
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search contact, company, role..."
          />
          <Select value={warmth} onChange={(e) => setWarmth(e.target.value)}>
            <option value="">All relationship warmth</option>
            <option value="new">New</option>
            <option value="warm">Warm</option>
            <option value="close">Close</option>
          </Select>
          <Select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {isLoading ? (
        <LoadingState />
      ) : contacts.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="No contacts yet"
          description="Add a contact manually or save any professional from Company Explorer."
          action={
            <Button onClick={() => setOpen(true)}>Add first contact</Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {contacts.map((c) => (
            <Card key={c.id} className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <Monogram name={c.fullName} />
                  <div>
                    <Link
                      to={`/app/relationships/contacts/${c.id}`}
                      className="font-display text-base font-semibold hover:text-[var(--emerald)]"
                    >
                      {c.fullName}
                    </Link>
                    <p className="text-xs text-[var(--ink-secondary)]">
                      {c.title || 'Role unset'}{' '}
                      {c.companyName ? `· ${c.companyName}` : ''}
                    </p>
                  </div>
                </div>
                <Badge
                  tone={
                    c.warmth === 'close'
                      ? 'emerald'
                      : c.warmth === 'warm'
                        ? 'amber'
                        : 'neutral'
                  }
                >
                  {c.warmth}
                </Badge>
              </div>
              <div className="flex flex-wrap gap-1">
                {c.categories.map((cat) => (
                  <Badge key={cat.id} tone="sage">
                    {cat.name}
                  </Badge>
                ))}
              </div>
              <Link
                to={`/app/relationships/contacts/${c.id}`}
                className="block text-xs font-semibold text-[var(--emerald)] hover:underline"
              >
                Open contact workspace →
              </Link>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add Professional Contact"
      >
        <div className="space-y-3">
          <Field label="Full name">
            <Input
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Title">
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </Field>
            <Field label="Company">
              <Input
                value={form.companyName}
                onChange={(e) =>
                  setForm({ ...form, companyName: e.target.value })
                }
              />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Email">
              <Input
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </Field>
            <Field label="Warmth">
              <Select
                value={form.warmth}
                onChange={(e) =>
                  setForm({
                    ...form,
                    warmth: e.target.value as typeof form.warmth,
                  })
                }
              >
                <option value="new">New</option>
                <option value="warm">Warm</option>
                <option value="close">Close</option>
              </Select>
            </Field>
          </div>
          <Field label="Location">
            <Input
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!form.fullName.trim()}
              onClick={() => create.mutate()}
              loading={create.isPending}
            >
              Create contact
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function ContactProfilePage() {
  const { contactId = '' } = useParams();
  const qc = useQueryClient();
  const navigate = useNavigate();

  const { data: contact, isLoading } = useQuery<
    Contact & {
      notes: { id: string; body: string; createdAt: string }[];
      interactions: {
        id: string;
        channel: string;
        summary: string;
        occurredAt: string;
      }[];
      followUps: { id: string; dueOn: string; note: string; status: string }[];
    }
  >({
    queryKey: ['relationships', 'contact', contactId],
    queryFn: () => api(`/relationships/contacts/${contactId}`),
    enabled: Boolean(contactId),
  });

  const [noteBody, setNoteBody] = useState('');
  const [channel, setChannel] = useState<
    'meeting' | 'email' | 'call' | 'event' | 'note'
  >('meeting');
  const [summary, setSummary] = useState('');
  const [occurredAt, setOccurredAt] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [dueOn, setDueOn] = useState('');
  const [fuNote, setFuNote] = useState('');

  if (isLoading) return <LoadingState />;
  if (!contact)
    return (
      <EmptyState title="Contact not found" description="Return to contacts." />
    );

  const addNote = async () => {
    if (!noteBody.trim()) return;
    await api(`/relationships/contacts/${contactId}/notes`, {
      method: 'POST',
      body: { body: noteBody },
    });
    setNoteBody('');
    qc.invalidateQueries({ queryKey: ['relationships'] });
    toast('Note saved');
  };

  const logInteraction = async () => {
    if (!summary.trim()) return;
    await api(`/relationships/contacts/${contactId}/interactions`, {
      method: 'POST',
      body: { channel, summary, occurredAt },
    });
    setSummary('');
    qc.invalidateQueries({ queryKey: ['relationships'] });
    toast('Interaction logged');
  };

  const addFollowUp = async () => {
    if (!dueOn) return;
    await api('/relationships/follow-ups', {
      method: 'POST',
      body: { contactId, dueOn, note: fuNote },
    });
    setDueOn('');
    setFuNote('');
    qc.invalidateQueries({ queryKey: ['relationships'] });
    toast('Follow-up scheduled');
  };

  const toggleFollowUp = async (id: string, nextStatus: 'open' | 'done') => {
    await api(`/relationships/follow-ups/${id}`, {
      method: 'PATCH',
      body: { status: nextStatus },
    });
    qc.invalidateQueries({ queryKey: ['relationships'] });
  };

  const updateWarmth = async (warmth: 'new' | 'warm' | 'close') => {
    await api(`/relationships/contacts/${contactId}`, {
      method: 'PATCH',
      body: {
        ...contact,
        warmth,
        categoryIds: contact.categories.map((c) => c.id),
      },
    });
    qc.invalidateQueries({ queryKey: ['relationships'] });
    toast('Relationship warmth updated');
  };

  const removeContact = async () => {
    await api(`/relationships/contacts/${contactId}`, { method: 'DELETE' });
    qc.invalidateQueries({ queryKey: ['relationships'] });
    navigate('/app/relationships/contacts');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Relationships', to: '/app/relationships' },
          { label: 'Contacts', to: '/app/relationships/contacts' },
          { label: contact.fullName },
        ]}
        title={contact.fullName}
        subtitle={`${contact.title || 'Contact'} ${contact.companyName ? `at ${contact.companyName}` : ''} · ${contact.location || 'Location unset'}`}
        actions={
          <>
            <Select
              value={contact.warmth}
              onChange={(e) =>
                updateWarmth(e.target.value as Contact['warmth'])
              }
              className="w-28"
            >
              <option value="new">New</option>
              <option value="warm">Warm</option>
              <option value="close">Close</option>
            </Select>
            <Button variant="danger" size="sm" onClick={removeContact}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          <Card className="space-y-4">
            <h2 className="font-display text-base font-semibold">
              Log Interaction
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Channel">
                <Select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as typeof channel)}
                >
                  <option value="meeting">Meeting / Coffee</option>
                  <option value="email">Email</option>
                  <option value="call">Call</option>
                  <option value="event">Event</option>
                  <option value="note">General note</option>
                </Select>
              </Field>
              <Field label="Date">
                <Input
                  type="date"
                  value={occurredAt}
                  onChange={(e) => setOccurredAt(e.target.value)}
                />
              </Field>
            </div>
            <Field label="Summary">
              <Textarea
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Key takeaways, topics discussed, commitments..."
              />
            </Field>
            <Button
              size="sm"
              disabled={!summary.trim()}
              onClick={logInteraction}
            >
              Record Interaction
            </Button>
          </Card>

          <Card className="space-y-3">
            <h2 className="font-display text-base font-semibold">
              Chronological Interaction History
            </h2>
            {contact.interactions.length === 0 ? (
              <p className="text-sm text-[var(--ink-secondary)]">
                No interactions recorded yet.
              </p>
            ) : (
              <div className="space-y-3 border-l-2 border-[var(--sage)] pl-4">
                {contact.interactions.map((i) => (
                  <div key={i.id} className="space-y-0.5">
                    <div className="flex items-center gap-2 text-xs">
                      <Badge tone="sage">{i.channel}</Badge>
                      <span className="text-[var(--ink-muted)]">
                        {formatDate(i.occurredAt)}
                      </span>
                    </div>
                    <p className="text-sm text-[var(--ink-primary)]">
                      {i.summary}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <Card className="space-y-3">
            <h2 className="font-display text-base font-semibold">
              Follow-up Schedule
            </h2>
            <div className="grid gap-2 sm:grid-cols-2">
              <Input
                type="date"
                value={dueOn}
                onChange={(e) => setDueOn(e.target.value)}
              />
              <Input
                value={fuNote}
                onChange={(e) => setFuNote(e.target.value)}
                placeholder="Reminder note..."
              />
            </div>
            <Button size="sm" disabled={!dueOn} onClick={addFollowUp}>
              Schedule Follow-up
            </Button>
            <div className="space-y-2 border-t border-[var(--border)] pt-3">
              {contact.followUps.map((f) => (
                <div
                  key={f.id}
                  className="flex items-center justify-between rounded-lg bg-[var(--bg-cream)]/60 p-2.5 text-xs"
                >
                  <div>
                    <p
                      className={
                        f.status === 'done'
                          ? 'line-through text-[var(--ink-muted)]'
                          : 'font-medium'
                      }
                    >
                      {f.note || 'Follow-up'} ({formatDate(f.dueOn)})
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      toggleFollowUp(
                        f.id,
                        f.status === 'done' ? 'open' : 'done',
                      )
                    }
                  >
                    <CheckCircle2
                      className={`h-4 w-4 ${f.status === 'done' ? 'text-[var(--emerald)]' : 'text-[var(--ink-muted)]'}`}
                    />
                  </Button>
                </div>
              ))}
            </div>
          </Card>

          <Card className="space-y-3">
            <h2 className="font-display text-base font-semibold">
              Private Notes
            </h2>
            <Textarea
              value={noteBody}
              onChange={(e) => setNoteBody(e.target.value)}
              placeholder="Personal context..."
            />
            <Button
              variant="secondary"
              size="sm"
              disabled={!noteBody.trim()}
              onClick={addNote}
            >
              Add Note
            </Button>
            <div className="space-y-2 border-t border-[var(--border)] pt-2">
              {contact.notes.map((n) => (
                <div
                  key={n.id}
                  className="rounded-lg bg-[var(--bg-cream)]/50 p-2.5 text-xs"
                >
                  <p>{n.body}</p>
                  <p className="mt-1 text-[10px] text-[var(--ink-muted)]">
                    {formatDate(n.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

export function InteractionsPage() {
  const subnav = useRelSubnav();
  const { data = [], isLoading } = useQuery<
    {
      id: string;
      contactId: string;
      contactName: string;
      companyName: string;
      channel: string;
      summary: string;
      occurredAt: string;
    }[]
  >({
    queryKey: ['relationships', 'interactions'],
    queryFn: () => api('/relationships/interactions'),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Relationships', to: '/app/relationships' },
          { label: 'Interaction History' },
        ]}
        title="Interaction History"
        subtitle="Chronological log of all conversations, meetings, and touchpoints."
        subnav={subnav}
      />
      {isLoading ? (
        <LoadingState />
      ) : data.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="h-5 w-5" />}
          title="No interactions logged"
          description="Open a contact to log your first meeting or email."
        />
      ) : (
        <div className="space-y-3">
          {data.map((i) => (
            <Card key={i.id} className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-xs">
                <Link
                  to={`/app/relationships/contacts/${i.contactId}`}
                  className="font-semibold text-[var(--forest)] hover:underline"
                >
                  {i.contactName} {i.companyName ? `· ${i.companyName}` : ''}
                </Link>
                <div className="flex items-center gap-2">
                  <Badge tone="sage">{i.channel}</Badge>
                  <span className="text-[var(--ink-muted)]">
                    {formatDate(i.occurredAt)}
                  </span>
                </div>
              </div>
              <p className="text-sm text-[var(--ink-primary)]">{i.summary}</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function FollowUpsPage() {
  const subnav = useRelSubnav();
  const qc = useQueryClient();
  const [filter, setFilter] = useState<'open' | 'done' | ''>('open');
  const { data = [], isLoading } = useQuery<
    {
      id: string;
      contactId: string;
      contactName: string;
      companyName: string;
      dueOn: string;
      note: string;
      status: string;
    }[]
  >({
    queryKey: ['relationships', 'follow-ups', filter],
    queryFn: () =>
      api(`/relationships/follow-ups${filter ? `?status=${filter}` : ''}`),
  });

  const toggle = async (id: string, nextStatus: 'open' | 'done') => {
    await api(`/relationships/follow-ups/${id}`, {
      method: 'PATCH',
      body: { status: nextStatus },
    });
    qc.invalidateQueries({ queryKey: ['relationships'] });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Relationships', to: '/app/relationships' },
          { label: 'Follow-ups' },
        ]}
        title="Follow-up Management"
        subtitle="Stay dependable by completing scheduled follow-ups on time."
        subnav={subnav}
        actions={
          <Select
            value={filter}
            onChange={(e) => setFilter(e.target.value as typeof filter)}
            className="w-36"
          >
            <option value="open">Open only</option>
            <option value="done">Completed</option>
            <option value="">All</option>
          </Select>
        }
      />
      {isLoading ? (
        <LoadingState />
      ) : data.length === 0 ? (
        <EmptyState
          icon={<Calendar className="h-5 w-5" />}
          title="No follow-ups in this view"
          description="Schedule reminders from any contact card."
        />
      ) : (
        <div className="space-y-3">
          {data.map((fu) => (
            <Card
              key={fu.id}
              className="flex items-center justify-between gap-4"
            >
              <div>
                <Link
                  to={`/app/relationships/contacts/${fu.contactId}`}
                  className="font-display text-base font-semibold hover:text-[var(--emerald)]"
                >
                  {fu.contactName}
                </Link>
                <p className="text-xs text-[var(--ink-secondary)]">
                  Due {formatDate(fu.dueOn)} · {fu.note || 'Check-in'}
                </p>
              </div>
              <Button
                variant={fu.status === 'done' ? 'secondary' : 'primary'}
                size="sm"
                onClick={() =>
                  toggle(fu.id, fu.status === 'done' ? 'open' : 'done')
                }
              >
                {fu.status === 'done' ? 'Reopen' : 'Mark done'}
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function ContactCategoriesPage() {
  const subnav = useRelSubnav();
  const qc = useQueryClient();
  const [name, setName] = useState('');
  const [color, setColor] = useState('#26745C');
  const { data = [], isLoading } = useQuery<Category[]>({
    queryKey: ['relationships', 'categories'],
    queryFn: () => api('/relationships/categories'),
  });

  const create = async () => {
    if (!name.trim()) return;
    await api('/relationships/categories', {
      method: 'POST',
      body: { name, color },
    });
    setName('');
    qc.invalidateQueries({ queryKey: ['relationships'] });
    toast('Category created');
  };

  const remove = async (id: string) => {
    await api(`/relationships/categories/${id}`, { method: 'DELETE' });
    qc.invalidateQueries({ queryKey: ['relationships'] });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Relationships', to: '/app/relationships' },
          { label: 'Categories' },
        ]}
        title="Contact Categories"
        subtitle="Group contacts into Mentors, Peers, Hiring Teams, Advisors, or Alumni."
        subnav={subnav}
      />
      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-64">
            <Field label="Category name">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Mentors"
              />
            </Field>
          </div>
          <Field label="Color">
            <Select value={color} onChange={(e) => setColor(e.target.value)}>
              <option value="#26745C">Emerald</option>
              <option value="#183F35">Forest</option>
              <option value="#E9A94B">Amber</option>
              <option value="#B9A9D5">Lavender</option>
            </Select>
          </Field>
          <Button disabled={!name.trim()} onClick={create}>
            Add category
          </Button>
        </div>
      </Card>

      {isLoading ? (
        <LoadingState />
      ) : data.length === 0 ? (
        <EmptyState
          icon={<Tag className="h-5 w-5" />}
          title="No categories yet"
          description="Create groups to organize your relationships."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-3">
          {data.map((cat) => (
            <Card key={cat.id} className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: cat.color }}
                />
                <div>
                  <p className="font-medium text-sm">{cat.name}</p>
                  <p className="text-xs text-[var(--ink-muted)]">
                    {cat.contactCount ?? 0} contacts
                  </p>
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => remove(cat.id)}>
                <Trash2 className="h-3.5 w-3.5 text-[#9F3620]" />
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function RelationshipNotesPage() {
  const subnav = useRelSubnav();
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery<
    {
      id: string;
      contactId: string | null;
      personId: string | null;
      targetName: string;
      body: string;
      createdAt: string;
    }[]
  >({
    queryKey: ['relationships', 'notes'],
    queryFn: () => api('/relationships/notes'),
  });

  const remove = async (id: string) => {
    await api(`/relationships/notes/${id}`, { method: 'DELETE' });
    qc.invalidateQueries({ queryKey: ['relationships', 'notes'] });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Relationships', to: '/app/relationships' },
          { label: 'Notes' },
        ]}
        title="Relationship Notes"
        subtitle="All private notes across contacts and professional profiles."
        subnav={subnav}
      />
      {isLoading ? (
        <LoadingState />
      ) : data.length === 0 ? (
        <EmptyState
          icon={<StickyNote className="h-5 w-5" />}
          title="No notes saved"
          description="Add notes on any person or contact profile."
        />
      ) : (
        <div className="space-y-3">
          {data.map((n) => (
            <Card key={n.id} className="flex items-start justify-between gap-4">
              <div>
                <Link
                  to={
                    n.contactId
                      ? `/app/relationships/contacts/${n.contactId}`
                      : n.personId
                        ? `/app/people/${n.personId}`
                        : '/app/relationships'
                  }
                  className="text-xs font-semibold text-[var(--forest)] hover:underline"
                >
                  {n.targetName}
                </Link>
                <p className="mt-1 text-sm text-[var(--ink-primary)]">
                  {n.body}
                </p>
                <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
                  {formatDate(n.createdAt)}
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => remove(n.id)}>
                <Trash2 className="h-3.5 w-3.5 text-[#9F3620]" />
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
