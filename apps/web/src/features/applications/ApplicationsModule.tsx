import { applicationStatuses } from '@opact/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BarChart3,
  Calendar,
  FileCheck2,
  FileUp,
  Kanban,
  Plus,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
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
import { api } from '../../lib/api';
import { formatDate } from '../../lib/auth';

type Application = {
  id: string;
  jobId: string | null;
  companyName: string;
  roleTitle: string;
  location: string;
  status: (typeof applicationStatuses)[number];
  notes: string;
  deadline: string;
  nextAction: string;
  createdAt: string;
  updatedAt: string;
};

function useAppSubnav() {
  const { pathname } = useLocation();
  return [
    {
      label: 'Overview',
      to: '/app/applications',
      active: pathname === '/app/applications',
    },
    {
      label: 'All Applications',
      to: '/app/applications/list',
      active: pathname === '/app/applications/list',
    },
    {
      label: 'Kanban Board',
      to: '/app/applications/board',
      active: pathname === '/app/applications/board',
    },
    {
      label: 'Calendar',
      to: '/app/applications/calendar',
      active: pathname === '/app/applications/calendar',
    },
    {
      label: 'Analytics',
      to: '/app/applications/analytics',
      active: pathname === '/app/applications/analytics',
    },
  ];
}

export function ApplicationsOverviewPage() {
  const subnav = useAppSubnav();
  const { data: apps = [], isLoading } = useQuery<Application[]>({
    queryKey: ['applications', 'all'],
    queryFn: () => api('/applications'),
  });
  const { data: analytics } = useQuery<{
    total: number;
    activeCount: number;
    interviewRate: number;
    byStatus: { stage: string; count: number }[];
    recentEvents: {
      id: string;
      applicationId: string;
      kind: string;
      toStatus: string | null;
      note: string;
      createdAt: string;
    }[];
  }>({
    queryKey: ['applications', 'analytics'],
    queryFn: () => api('/applications/analytics'),
  });

  if (isLoading) return <LoadingState />;

  const interviewsCount =
    analytics?.byStatus.find((s) => s.stage === 'interview')?.count ?? 0;
  const offersCount =
    analytics?.byStatus.find((s) => s.stage === 'offer')?.count ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Overview', to: '/app' },
          { label: 'Applications' },
        ]}
        title="Applications"
        subtitle="Track every role from initial interest to final offer with persistent stage history and preparation notes."
        subnav={subnav}
        actions={
          <Link to="/app/applications/board">
            <Button size="sm">
              <Kanban className="h-3.5 w-3.5" /> Open Kanban
            </Button>
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard
          label="Total Applications"
          value={analytics?.total ?? apps.length}
          accent="var(--forest)"
          to="/app/applications/list"
        />
        <StatCard
          label="Active Pipeline"
          value={analytics?.activeCount ?? 0}
          accent="var(--emerald)"
          to="/app/applications/board"
        />
        <StatCard
          label="In Interview"
          value={interviewsCount}
          accent="var(--lavender)"
        />
        <StatCard
          label="Offers"
          value={offersCount}
          accent="var(--amber)"
          to="/app/offers"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-3">
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
            <h2 className="font-display text-base font-semibold">
              Recent Applications
            </h2>
            <Link
              to="/app/applications/list"
              className="text-xs font-semibold text-[var(--emerald)] hover:underline"
            >
              See all →
            </Link>
          </div>
          {apps.length === 0 ? (
            <p className="text-sm text-[var(--ink-secondary)]">
              Create an application from Opportunities or the Kanban board.
            </p>
          ) : (
            <div className="space-y-2">
              {apps.slice(0, 5).map((a) => (
                <Link
                  key={a.id}
                  to={`/app/applications/${a.id}`}
                  className="flex items-center justify-between rounded-lg p-2 hover:bg-[var(--bg-cream)]"
                >
                  <div>
                    <p className="text-sm font-semibold">{a.roleTitle}</p>
                    <p className="text-xs text-[var(--ink-secondary)]">
                      {a.companyName}
                    </p>
                  </div>
                  <Badge tone="emerald">{a.status}</Badge>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="space-y-3">
          <h2 className="font-display text-base font-semibold border-b border-[var(--border)] pb-2.5">
            Recent Stage History
          </h2>
          {!analytics?.recentEvents.length ? (
            <p className="text-sm text-[var(--ink-secondary)]">
              Stage transitions and creations will appear here.
            </p>
          ) : (
            <div className="space-y-2 text-xs">
              {analytics.recentEvents.slice(0, 6).map((ev) => (
                <Link
                  key={ev.id}
                  to={`/app/applications/${ev.applicationId}`}
                  className="flex items-center justify-between rounded-lg bg-[var(--bg-cream)]/45 p-2.5 hover:bg-[var(--bg-cream)]"
                >
                  <span>{ev.note || `Moved to ${ev.toStatus}`}</span>
                  <span className="text-[var(--ink-muted)]">
                    {formatDate(ev.createdAt)}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

function useCreateApplicationModal() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    companyName: '',
    roleTitle: '',
    location: '',
    status: 'interested' as Application['status'],
    deadline: '',
    nextAction: '',
    notes: '',
  });

  const create = useMutation({
    mutationFn: () =>
      api<{ id: string }>('/applications', { method: 'POST', body: form }),
    onSuccess: (res) => {
      setOpen(false);
      setForm({
        companyName: '',
        roleTitle: '',
        location: '',
        status: 'interested',
        deadline: '',
        nextAction: '',
        notes: '',
      });
      qc.invalidateQueries({ queryKey: ['applications'] });
      toast('Application created');
      navigate(`/app/applications/${res.id}`);
    },
  });

  const modal = (
    <Modal
      open={open}
      onClose={() => setOpen(false)}
      title="Track New Application"
    >
      <div className="space-y-3">
        <Field label="Company name">
          <Input
            value={form.companyName}
            onChange={(e) => setForm({ ...form, companyName: e.target.value })}
          />
        </Field>
        <Field label="Role title">
          <Input
            value={form.roleTitle}
            onChange={(e) => setForm({ ...form, roleTitle: e.target.value })}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Stage">
            <Select
              value={form.status}
              onChange={(e) =>
                setForm({
                  ...form,
                  status: e.target.value as Application['status'],
                })
              }
            >
              {applicationStatuses.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Deadline">
            <Input
              type="date"
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
            />
          </Field>
        </div>
        <Field label="Location">
          <Input
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
          />
        </Field>
        <Field label="Next action">
          <Input
            value={form.nextAction}
            onChange={(e) => setForm({ ...form, nextAction: e.target.value })}
          />
        </Field>
        <Field label="Notes">
          <Textarea
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            disabled={!form.companyName.trim() || !form.roleTitle.trim()}
            onClick={() => create.mutate()}
            loading={create.isPending}
          >
            Save application
          </Button>
        </div>
      </div>
    </Modal>
  );

  return { openCreate: () => setOpen(true), modal };
}

export function ApplicationsListPage() {
  const subnav = useAppSubnav();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const { openCreate, modal } = useCreateApplicationModal();

  const qs = new URLSearchParams({
    ...(q ? { q } : {}),
    ...(status ? { status } : {}),
  }).toString();
  const { data = [], isLoading } = useQuery<Application[]>({
    queryKey: ['applications', 'list', qs],
    queryFn: () => api(`/applications?${qs}`),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Applications', to: '/app/applications' },
          { label: 'All Applications' },
        ]}
        title="All Applications"
        subtitle="Searchable list across every stage."
        subnav={subnav}
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-3.5 w-3.5" /> New application
          </Button>
        }
      />

      <Card>
        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search company, role, notes..."
          />
          <Select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All stages</option>
            {applicationStatuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {isLoading ? (
        <LoadingState />
      ) : data.length === 0 ? (
        <EmptyState
          icon={<FileCheck2 className="h-5 w-5" />}
          title="No applications found"
          description="Create an application manually or from Opportunity Discovery."
        />
      ) : (
        <div className="space-y-2.5">
          {data.map((app) => (
            <Card
              key={app.id}
              className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="flex items-center gap-2">
                  <Link
                    to={`/app/applications/${app.id}`}
                    className="font-display text-base font-semibold hover:text-[var(--emerald)]"
                  >
                    {app.roleTitle}
                  </Link>
                  <Badge
                    tone={
                      app.status === 'offer'
                        ? 'emerald'
                        : app.status === 'rejected'
                          ? 'coral'
                          : 'forest'
                    }
                  >
                    {app.status}
                  </Badge>
                </div>
                <p className="text-xs text-[var(--ink-secondary)]">
                  {app.companyName} {app.location ? `· ${app.location}` : ''}{' '}
                  {app.deadline ? `· Due ${formatDate(app.deadline)}` : ''}
                </p>
              </div>
              <Link to={`/app/applications/${app.id}`}>
                <Button variant="secondary" size="sm">
                  Details
                </Button>
              </Link>
            </Card>
          ))}
        </div>
      )}
      {modal}
    </div>
  );
}

export function ApplicationsBoardPage() {
  const subnav = useAppSubnav();
  const qc = useQueryClient();
  const { openCreate, modal } = useCreateApplicationModal();
  const { data = [], isLoading } = useQuery<Application[]>({
    queryKey: ['applications', 'all'],
    queryFn: () => api('/applications'),
  });

  const moveStage = async (id: string, status: Application['status']) => {
    await api(`/applications/${id}/status`, {
      method: 'PATCH',
      body: { status, note: '' },
    });
    qc.invalidateQueries({ queryKey: ['applications'] });
    toast(`Moved to ${status}`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Applications', to: '/app/applications' },
          { label: 'Kanban Board' },
        ]}
        title="Application Kanban"
        subtitle="Move applications across the 7 lifecycle stages. Every transition updates persistent history."
        subnav={subnav}
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-3.5 w-3.5" /> Add application
          </Button>
        }
      />

      {isLoading ? (
        <LoadingState />
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {applicationStatuses.map((stage) => {
            const items = data.filter((a) => a.status === stage);
            return (
              <div
                key={stage}
                className="w-68 shrink-0 rounded-xl border border-[var(--border)] bg-[var(--bg-cream)]/70 p-3 space-y-2.5"
              >
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-primary)]">
                    {stage}
                  </span>
                  <Badge tone="neutral">{items.length}</Badge>
                </div>
                {items.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-[var(--border)] p-4 text-center text-xs text-[var(--ink-muted)]">
                    Empty
                  </p>
                ) : (
                  items.map((item) => (
                    <Card key={item.id} className="p-3 space-y-2">
                      <div>
                        <Link
                          to={`/app/applications/${item.id}`}
                          className="text-sm font-semibold hover:text-[var(--emerald)]"
                        >
                          {item.roleTitle}
                        </Link>
                        <p className="text-xs text-[var(--ink-secondary)]">
                          {item.companyName}
                        </p>
                      </div>
                      {item.nextAction ? (
                        <p className="text-[11px] text-[var(--ink-muted)]">
                          Next: {item.nextAction}
                        </p>
                      ) : null}
                      <Select
                        value={item.status}
                        onChange={(e) =>
                          moveStage(
                            item.id,
                            e.target.value as Application['status'],
                          )
                        }
                        className="h-8 text-xs py-1"
                      >
                        {applicationStatuses.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </Select>
                    </Card>
                  ))
                )}
              </div>
            );
          })}
        </div>
      )}
      {modal}
    </div>
  );
}

export function ApplicationDetailsPage() {
  const { applicationId = '' } = useParams();
  const qc = useQueryClient();
  const navigate = useNavigate();

  const { data: app, isLoading } = useQuery<
    Application & {
      events: {
        id: string;
        kind: string;
        fromStatus: string | null;
        toStatus: string | null;
        note: string;
        createdAt: string;
      }[];
      documents: {
        id: string;
        fileId: string;
        label: string;
        fileName: string;
        size: number;
      }[];
      prep: { resumeReady: boolean; stories: string; questions: string };
    }
  >({
    queryKey: ['applications', 'detail', applicationId],
    queryFn: () => api(`/applications/${applicationId}`),
    enabled: Boolean(applicationId),
  });

  const [notes, setNotes] = useState('');
  const [nextAction, setNextAction] = useState('');
  const [deadline, setDeadline] = useState('');
  const [stories, setStories] = useState('');
  const [questions, setQuestions] = useState('');
  const [resumeReady, setResumeReady] = useState(false);

  useEffect(() => {
    if (!app) return;
    setNotes(app.notes);
    setNextAction(app.nextAction);
    setDeadline(app.deadline);
    setStories(app.prep.stories);
    setQuestions(app.prep.questions);
    setResumeReady(app.prep.resumeReady);
  }, [app]);

  if (isLoading) return <LoadingState />;
  if (!app)
    return (
      <EmptyState
        title="Application not found"
        description="Return to Applications."
      />
    );

  const changeStatus = async (status: Application['status']) => {
    await api(`/applications/${app.id}/status`, {
      method: 'PATCH',
      body: { status, note: '' },
    });
    qc.invalidateQueries({ queryKey: ['applications'] });
    toast(`Status updated to ${status}`);
  };

  const saveDetails = async () => {
    await api(`/applications/${app.id}`, {
      method: 'PATCH',
      body: { ...app, notes, nextAction, deadline },
    });
    await api(`/applications/${app.id}/prep`, {
      method: 'PUT',
      body: { resumeReady, stories, questions },
    });
    qc.invalidateQueries({ queryKey: ['applications'] });
    toast('Application & prep saved');
  };

  const uploadDoc = async (file: File) => {
    const form = new FormData();
    form.append('file', file);
    const uploaded = await api<{ id: string }>('/career/files', {
      method: 'POST',
      body: form,
    });
    await api(`/applications/${app.id}/documents`, {
      method: 'POST',
      body: { fileId: uploaded.id, label: file.name },
    });
    qc.invalidateQueries({
      queryKey: ['applications', 'detail', applicationId],
    });
    toast('Document attached');
  };

  const removeApp = async () => {
    await api(`/applications/${app.id}`, { method: 'DELETE' });
    qc.invalidateQueries({ queryKey: ['applications'] });
    navigate('/app/applications/list');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Applications', to: '/app/applications' },
          { label: 'All Applications', to: '/app/applications/list' },
          { label: `${app.roleTitle} — ${app.companyName}` },
        ]}
        title={`${app.roleTitle} at ${app.companyName}`}
        subtitle={`${app.location || 'Location flexible'} · Created ${formatDate(app.createdAt)}`}
        actions={
          <>
            <Select
              value={app.status}
              onChange={(e) =>
                changeStatus(e.target.value as Application['status'])
              }
              className="w-36"
            >
              {applicationStatuses.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
            <Button variant="danger" size="sm" onClick={removeApp}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          <Card className="space-y-4">
            <h2 className="font-display text-base font-semibold">
              Details &amp; Preparation
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Deadline">
                <Input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                />
              </Field>
              <Field label="Next action">
                <Input
                  value={nextAction}
                  onChange={(e) => setNextAction(e.target.value)}
                />
              </Field>
            </div>
            <Field label="Application notes">
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
              />
            </Field>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={resumeReady}
                onChange={(e) => setResumeReady(e.target.checked)}
                className="h-4 w-4 accent-[var(--forest)]"
              />
              Tailored resume/CV ready
            </label>
            <Field label="Key stories & proof points">
              <Textarea
                value={stories}
                onChange={(e) => setStories(e.target.value)}
                rows={3}
              />
            </Field>
            <Field label="Questions to ask">
              <Textarea
                value={questions}
                onChange={(e) => setQuestions(e.target.value)}
                rows={2}
              />
            </Field>
            <Button onClick={saveDetails}>Save changes</Button>
          </Card>

          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold">
                Documents
              </h2>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-cream)] px-3 py-1.5 text-xs font-medium">
                <FileUp className="h-3.5 w-3.5" /> Upload &amp; attach
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadDoc(f);
                  }}
                />
              </label>
            </div>
            {app.documents.length === 0 ? (
              <p className="text-xs text-[var(--ink-muted)]">
                No documents attached yet.
              </p>
            ) : (
              <ul className="space-y-2 text-xs">
                {app.documents.map((d) => (
                  <li
                    key={d.id}
                    className="flex items-center justify-between rounded-lg bg-[var(--bg-cream)]/50 p-2.5"
                  >
                    <a
                      href={`/api/career/files/${d.fileId}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-[var(--emerald)] hover:underline"
                    >
                      {d.fileName}
                    </a>
                    <span className="text-[var(--ink-muted)]">
                      {Math.round(d.size / 1024)} KB
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <Card className="lg:col-span-5 space-y-3">
          <h2 className="font-display text-base font-semibold">
            Activity History
          </h2>
          <div className="space-y-3 border-l-2 border-[var(--sage)] pl-4">
            {app.events.map((ev) => (
              <div key={ev.id} className="text-xs space-y-0.5">
                <p className="font-semibold text-[var(--ink-primary)]">
                  {ev.fromStatus
                    ? `${ev.fromStatus} → ${ev.toStatus}`
                    : `Created (${ev.toStatus})`}
                </p>
                {ev.note ? (
                  <p className="text-[var(--ink-secondary)]">{ev.note}</p>
                ) : null}
                <p className="text-[10px] text-[var(--ink-muted)]">
                  {formatDate(ev.createdAt)}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

export function ApplicationsCalendarPage() {
  const subnav = useAppSubnav();
  const { data = [], isLoading } = useQuery<
    {
      id: string;
      kind: string;
      date: string;
      title: string;
      status: string;
      href: string;
    }[]
  >({
    queryKey: ['applications', 'calendar'],
    queryFn: () => api('/applications/calendar'),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Applications', to: '/app/applications' },
          { label: 'Calendar' },
        ]}
        title="Application & Interview Calendar"
        subtitle="Chronological deadlines and scheduled interviews."
        subnav={subnav}
      />
      {isLoading ? (
        <LoadingState />
      ) : data.length === 0 ? (
        <EmptyState
          icon={<Calendar className="h-5 w-5" />}
          title="No dated deadlines or interviews"
          description="Set deadlines on applications or schedule interviews to see them here."
        />
      ) : (
        <div className="space-y-2.5">
          {data.map((ev) => (
            <Link key={ev.id} to={ev.href}>
              <Card className="flex items-center justify-between gap-4 hover:border-[var(--emerald)]">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge
                      tone={ev.kind === 'interview' ? 'lavender' : 'amber'}
                    >
                      {ev.kind}
                    </Badge>
                    <span className="font-semibold text-sm">{ev.title}</span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--ink-muted)]">
                    {formatDate(ev.date)}
                  </p>
                </div>
                <Badge tone="neutral">{ev.status}</Badge>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function ApplicationsAnalyticsPage() {
  const subnav = useAppSubnav();
  const { data, isLoading } = useQuery<{
    total: number;
    submitted: number;
    activeCount: number;
    interviewRate: number;
    byStatus: { stage: string; count: number }[];
  }>({
    queryKey: ['applications', 'analytics'],
    queryFn: () => api('/applications/analytics'),
  });

  if (isLoading) return <LoadingState />;
  const maxCount = Math.max(1, ...(data?.byStatus.map((s) => s.count) || [1]));

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Applications', to: '/app/applications' },
          { label: 'Analytics' },
        ]}
        title="Application Analytics"
        subtitle="Pipeline conversion and stage distribution derived from your real records."
        subnav={subnav}
      />
      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard
          label="Total Tracked"
          value={data?.total ?? 0}
          accent="var(--forest)"
        />
        <StatCard
          label="Submitted"
          value={data?.submitted ?? 0}
          accent="var(--emerald)"
        />
        <StatCard
          label="Active"
          value={data?.activeCount ?? 0}
          accent="var(--amber)"
        />
        <StatCard
          label="Interview Rate"
          value={`${data?.interviewRate ?? 0}%`}
          hint="Interviews/Offers over submitted"
          accent="var(--lavender)"
        />
      </div>

      <Card className="space-y-4">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-[var(--forest)]" />
          <h2 className="font-display text-base font-semibold">
            Applications by Stage
          </h2>
        </div>
        <div className="space-y-3">
          {data?.byStatus.map((item) => (
            <div key={item.stage} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="capitalize font-medium">{item.stage}</span>
                <span className="tabular-nums text-[var(--ink-secondary)]">
                  {item.count}
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-[var(--bg-cream)]">
                <div
                  className="h-full rounded-full bg-[var(--forest)] transition-all duration-500"
                  style={{ width: `${(item.count / maxCount) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
