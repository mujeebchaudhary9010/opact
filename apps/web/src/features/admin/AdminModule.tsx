import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  BarChart3,
  BellPlus,
  CheckCircle2,
  Eye,
  FileText,
  FolderOpen,
  LogIn,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  Field,
  Input,
  LoadingState,
  PageHeader,
  Select,
  StatCard,
  Textarea,
} from '../../components/ui';
import { AdminAnalyticsIllustration } from '../../components/ui/Characters';
import { toast } from '../../components/ui/toast';
import { ApiError, api } from '../../lib/api';
import { formatDate, useInvalidateSession } from '../../lib/auth';

type AdminOverview = {
  stats: {
    users: number;
    verifiedUsers: number;
    onboardingCompleted: number;
    applications: number;
    jobs: number;
    liveJobs: number;
    companies: number;
    aiRequests: number;
    contacts: number;
    interviews: number;
    offers: number;
    cvUploads: number;
  };
  applicationFunnel: { stage: string; count: number }[];
  aiByProvider: { provider: string; requests: number; totalChars: number }[];
  jobsByArrangement: { arrangement: string; count: number }[];
  topSkills: { name: string; count: number }[];
  recentActivity: { date: string; signups: number; applications: number }[];
  integrations: Record<string, string | boolean>;
  auditLogs: {
    id: string;
    action: string;
    target: string;
    detail: string;
    createdAt: string;
  }[];
};

type AdminUser = {
  id: string;
  email: string;
  emailVerified: boolean;
  role: 'user' | 'admin';
  status: 'active' | 'suspended';
  fullName: string;
  headline: string;
  planId: 'free' | 'plus' | 'pro';
  createdAt: string;
};

type UserWorkspace = {
  user: {
    id: string;
    email: string;
    emailVerified: boolean;
    role: string;
    status: string;
    createdAt: string;
  };
  profile: {
    fullName: string;
    headline: string;
    location: string;
    summary: string;
    openToWork: boolean;
    discoverable: boolean;
    onboardingCompleted: boolean;
  } | null;
  skills: { id: string; name: string; level: number; category: string }[];
  experiences: {
    id: string;
    title: string;
    organization: string;
    startDate: string;
    endDate: string;
  }[];
  education: {
    id: string;
    school: string;
    credential: string;
    field: string;
  }[];
  projects: { id: string; name: string; role: string; url: string }[];
  certifications: { id: string; name: string; issuer: string }[];
  goals: { id: string; title: string; status: string }[];
  applications: {
    id: string;
    companyName: string;
    roleTitle: string;
    status: string;
    appliedAt: string;
  }[];
  interviews: {
    id: string;
    companyName: string;
    roleTitle: string;
    scheduledAt: string;
    format: string;
  }[];
  offers: {
    id: string;
    companyName: string;
    roleTitle: string;
    baseSalary: number;
    currency: string;
    status: string;
  }[];
  contacts: {
    id: string;
    fullName: string;
    companyName: string;
    email: string;
  }[];
  threads: {
    id: string;
    subject: string;
    participantName: string;
    updatedAt: string;
  }[];
  aiConversations: { id: string; title: string; updatedAt: string }[];
  files: {
    id: string;
    name: string;
    mime: string;
    size: number;
    createdAt: string;
  }[];
};

type LegalDoc = {
  slug: 'terms' | 'privacy';
  title: string;
  content: string;
  updatedAt: string;
};

const STAGE_COLORS: Record<string, string> = {
  interested: '#64748B',
  preparing: '#2563EB',
  applied: '#4F46E5',
  assessment: '#0D9488',
  interview: '#D97706',
  offer: '#059669',
  rejected: '#E11D48',
};

export function AdminConsolePage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const invalidateSession = useInvalidateSession();
  const [tab, setTab] = useState<
    'overview' | 'users' | 'notifications' | 'legal' | 'integrations'
  >('overview');
  const [userSearch, setUserSearch] = useState('');
  const [inspectUserId, setInspectUserId] = useState<string | null>(null);

  const { data: overview, isLoading } = useQuery<AdminOverview>({
    queryKey: ['admin', 'overview'],
    queryFn: () => api('/admin/overview'),
  });
  const { data: users = [] } = useQuery<AdminUser[]>({
    queryKey: ['admin', 'users', userSearch],
    queryFn: () =>
      api(
        `/admin/users${userSearch ? `?q=${encodeURIComponent(userSearch)}` : ''}`,
      ),
  });
  const { data: workspace, isLoading: loadingWorkspace } =
    useQuery<UserWorkspace>({
      queryKey: ['admin', 'workspace', inspectUserId],
      queryFn: () => api(`/admin/users/${inspectUserId}/workspace`),
      enabled: Boolean(inspectUserId),
    });
  const { data: legalDocs = [] } = useQuery<LegalDoc[]>({
    queryKey: ['admin', 'legal'],
    queryFn: () => api('/admin/legal'),
  });

  // Editable inspected user profile state
  const [wsName, setWsName] = useState('');
  const [wsHeadline, setWsHeadline] = useState('');
  const [wsLocation, setWsLocation] = useState('');
  const [wsSummary, setWsSummary] = useState('');
  const [wsDiscoverable, setWsDiscoverable] = useState(true);

  useEffect(() => {
    if (!workspace?.profile) return;
    setWsName(workspace.profile.fullName || '');
    setWsHeadline(workspace.profile.headline || '');
    setWsLocation(workspace.profile.location || '');
    setWsSummary(workspace.profile.summary || '');
    setWsDiscoverable(workspace.profile.discoverable ?? true);
  }, [workspace?.profile]);

  // Notification broadcast state
  const [notifTarget, setNotifTarget] = useState('');
  const [notifCategory, setNotifCategory] = useState<
    'system' | 'opportunities' | 'ai' | 'networking'
  >('system');
  const [notifTitle, setNotifTitle] = useState('');
  const [notifBody, setNotifBody] = useState('');

  // Legal editor state
  const [selectedSlug, setSelectedSlug] = useState<'terms' | 'privacy'>(
    'terms',
  );
  const [docTitle, setDocTitle] = useState('');
  const [docContent, setDocContent] = useState('');

  useEffect(() => {
    const found = legalDocs.find((d) => d.slug === selectedSlug);
    if (found) {
      setDocTitle(found.title);
      setDocContent(found.content);
    }
  }, [legalDocs, selectedSlug]);

  const updateUser = async (
    userId: string,
    patch: {
      role?: 'user' | 'admin';
      status?: 'active' | 'suspended';
      emailVerified?: boolean;
      planId?: 'free' | 'plus' | 'pro';
    },
  ) => {
    try {
      await api(`/admin/users/${userId}`, { method: 'PATCH', body: patch });
      qc.invalidateQueries({ queryKey: ['admin'] });
      toast('User updated');
    } catch (err) {
      toast(
        'Action failed',
        err instanceof ApiError ? err.message : 'Unable to update user',
        'error',
      );
    }
  };

  const deleteUser = async (userId: string) => {
    try {
      await api(`/admin/users/${userId}`, { method: 'DELETE' });
      if (inspectUserId === userId) setInspectUserId(null);
      qc.invalidateQueries({ queryKey: ['admin'] });
      toast('User deleted');
    } catch (err) {
      toast(
        'Action failed',
        err instanceof ApiError ? err.message : 'Unable to delete user',
        'error',
      );
    }
  };

  const saveInspectedProfile = async () => {
    if (!inspectUserId) return;
    await api(`/admin/users/${inspectUserId}/profile`, {
      method: 'PATCH',
      body: {
        fullName: wsName,
        headline: wsHeadline,
        location: wsLocation,
        summary: wsSummary,
        discoverable: wsDiscoverable,
      },
    });
    qc.invalidateQueries({ queryKey: ['admin'] });
    toast('User profile updated by Admin');
  };

  const deleteWorkspaceRecord = async (kind: string, recordId: string) => {
    if (!inspectUserId) return;
    await api(`/admin/users/${inspectUserId}/records/${kind}/${recordId}`, {
      method: 'DELETE',
    });
    qc.invalidateQueries({ queryKey: ['admin', 'workspace', inspectUserId] });
    qc.invalidateQueries({ queryKey: ['admin', 'overview'] });
    toast('Record removed from user workspace');
  };

  const enterUserWorkspace = async (userId: string) => {
    await api(`/admin/users/${userId}/impersonate`, { method: 'POST' });
    await invalidateSession();
    toast(
      'Entered user workspace',
      'Use the top banner to return to Admin Console.',
    );
    navigate('/app');
  };

  const sendBroadcast = async () => {
    try {
      const res = await api<{ sentCount: number }>(
        '/admin/notifications/broadcast',
        {
          method: 'POST',
          body: {
            targetUserId: notifTarget || null,
            category: notifCategory,
            title: notifTitle,
            body: notifBody,
            href: '/app',
          },
        },
      );
      setNotifTitle('');
      setNotifBody('');
      qc.invalidateQueries({ queryKey: ['admin', 'overview'] });
      toast(`Notification sent to ${res.sentCount} user(s)`);
    } catch (err) {
      toast(
        'Failed',
        err instanceof ApiError ? err.message : 'Check fields',
        'error',
      );
    }
  };

  const saveLegal = async () => {
    await api(`/admin/legal/${selectedSlug}`, {
      method: 'PUT',
      body: { title: docTitle, content: docContent },
    });
    qc.invalidateQueries({ queryKey: ['admin'] });
    qc.invalidateQueries({ queryKey: ['public', 'legal'] });
    toast(`${docTitle} updated live`);
  };

  if (isLoading)
    return <LoadingState label="Loading Admin Control Center..." />;

  const maxFunnel = Math.max(
    1,
    ...(overview?.applicationFunnel || []).map((f) => f.count),
  );
  const maxSkill = Math.max(
    1,
    ...(overview?.topSkills || []).map((s) => s.count),
  );
  const maxDayAct = Math.max(
    1,
    ...(overview?.recentActivity || []).map((d) =>
      Math.max(d.signups, d.applications),
    ),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Overview', to: '/app' },
          { label: 'Admin Console' },
        ]}
        title="Admin Control Center"
        subtitle="Full platform analytics, application pipeline intelligence, user workspace access, notifications, legal policies, and server setup."
        actions={
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'overview', label: 'Analytics & Stats' },
                { id: 'users', label: `Users & Workspaces (${users.length})` },
                { id: 'notifications', label: 'Notifications' },
                { id: 'legal', label: 'Terms & Privacy' },
                { id: 'integrations', label: 'Server Setup' },
              ] as const
            ).map((item) => (
              <Button
                key={item.id}
                size="sm"
                variant={tab === item.id ? 'primary' : 'secondary'}
                onClick={() => setTab(item.id)}
              >
                {item.label}
              </Button>
            ))}
          </div>
        }
      />

      {tab === 'overview' && overview ? (
        <div className="space-y-6">
          {/* Hero Banner with Admin Analytics Graphic */}
          <Card className="bg-gradient-to-br from-[#EEF2FF] via-[#FFFFFF] to-[#ECFDF5] border-[var(--indigo)]/20 p-6">
            <div className="flex flex-col-reverse items-center justify-between gap-6 lg:flex-row">
              <div className="space-y-2 max-w-xl">
                <Badge tone="indigo">Platform Command Intelligence</Badge>
                <h2 className="font-display text-2xl font-bold">
                  Full Application &amp; Ecosystem Analytics
                </h2>
                <p className="text-sm text-[var(--ink-secondary)]">
                  Monitor platform-wide user onboarding, application conversion
                  stages, skill trends, interviews, offers, and live activity in
                  real time.
                </p>
                <div className="pt-2 flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => setTab('users')}>
                    <FolderOpen className="h-3.5 w-3.5" /> Inspect User
                    Workspaces
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setTab('notifications')}
                  >
                    <BellPlus className="h-3.5 w-3.5" /> Broadcast Announcement
                  </Button>
                </div>
              </div>
              <AdminAnalyticsIllustration className="w-72 h-48 shrink-0" />
            </div>
          </Card>

          {/* Expanded Platform KPI Grid */}
          <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
            <StatCard
              label="Total Users"
              value={overview.stats.users}
              hint={`${overview.stats.verifiedUsers} verified`}
              accent="var(--indigo)"
            />
            <StatCard
              label="Onboarded"
              value={overview.stats.onboardingCompleted}
              hint={`${overview.stats.cvUploads} CVs stored`}
              accent="var(--emerald)"
            />
            <StatCard
              label="Open Roles"
              value={overview.stats.jobs}
              hint={`${overview.stats.liveJobs} live feed`}
              accent="var(--sapphire)"
            />
            <StatCard
              label="Applications"
              value={overview.stats.applications}
              hint={`${overview.stats.interviews} interviews`}
              accent="var(--lavender)"
            />
            <StatCard
              label="Offers & Contacts"
              value={`${overview.stats.offers} / ${overview.stats.contacts}`}
              hint={`${overview.stats.companies} companies`}
              accent="var(--teal)"
            />
            <StatCard
              label="AI Requests"
              value={overview.stats.aiRequests}
              hint="All providers"
              accent="var(--amber)"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Full Application Pipeline Funnel Chart */}
            <Card className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-display text-base font-semibold">
                  <BarChart3 className="h-4 w-4 text-[var(--indigo)]" />
                  Platform Application Funnel
                </div>
                <span className="text-xs text-[var(--ink-muted)]">
                  {overview.stats.applications} total tracked
                </span>
              </div>
              <div className="space-y-3">
                {overview.applicationFunnel.map((item) => {
                  const pct = Math.round((item.count / maxFunnel) * 100);
                  const color = STAGE_COLORS[item.stage] || '#4F46E5';
                  return (
                    <div key={item.stage} className="space-y-1">
                      <div className="flex justify-between text-xs font-medium">
                        <span className="capitalize">{item.stage}</span>
                        <span className="tabular-nums font-semibold">
                          {item.count}
                        </span>
                      </div>
                      <div className="h-3 w-full overflow-hidden rounded-full bg-[var(--bg-cream)]">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${Math.max(item.count > 0 ? 6 : 0, pct)}%`,
                            backgroundColor: color,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>

            {/* 7-Day Activity SVG Chart */}
            <Card className="lg:col-span-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-display text-base font-semibold">
                  <Activity className="h-4 w-4 text-[var(--emerald)]" />
                  7-Day Signups &amp; Applications
                </div>
              </div>
              <svg
                viewBox="0 0 320 170"
                className="w-full h-44"
                role="img"
                aria-label="7-day platform activity chart"
              >
                <title>7-Day Signups and Applications</title>
                <line
                  x1="20"
                  y1="140"
                  x2="305"
                  y2="140"
                  stroke="#CBD5E1"
                  strokeWidth="1.5"
                />
                {overview.recentActivity.map((day, idx) => {
                  const x = 28 + idx * 40;
                  const sH = Math.max(
                    4,
                    Math.round((day.signups / maxDayAct) * 104),
                  );
                  const aH = Math.max(
                    4,
                    Math.round((day.applications / maxDayAct) * 104),
                  );
                  return (
                    <g key={day.date}>
                      <rect
                        x={x}
                        y={140 - sH}
                        width="12"
                        height={sH}
                        rx="4"
                        fill="#4F46E5"
                      />
                      <rect
                        x={x + 14}
                        y={140 - aH}
                        width="12"
                        height={aH}
                        rx="4"
                        fill="#10B981"
                      />
                      <text
                        x={x + 13}
                        y="158"
                        textAnchor="middle"
                        fontSize="9"
                        fill="#64748B"
                      >
                        {day.date.slice(5)}
                      </text>
                    </g>
                  );
                })}
              </svg>
              <div className="flex items-center gap-4 text-xs text-[var(--ink-secondary)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#4F46E5]" /> New
                  Users
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#10B981]" />{' '}
                  Applications
                </span>
              </div>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Top Platform Skills */}
            <Card className="space-y-3">
              <h3 className="font-display text-base font-semibold">
                Top Member Skills
              </h3>
              {overview.topSkills.length === 0 ? (
                <p className="text-xs text-[var(--ink-muted)]">
                  No skills recorded yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {overview.topSkills.map((sk) => (
                    <div key={sk.name} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium">{sk.name}</span>
                        <span className="text-[var(--ink-muted)]">
                          {sk.count}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[var(--bg-cream)]">
                        <div
                          className="h-full rounded-full bg-[var(--teal)]"
                          style={{
                            width: `${Math.round((sk.count / maxSkill) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* AI Provider & Work Arrangement Breakdown */}
            <Card className="space-y-4">
              <div>
                <h3 className="font-display text-base font-semibold mb-2">
                  Jobs by Arrangement
                </h3>
                <div className="flex flex-wrap gap-2">
                  {overview.jobsByArrangement.map((j) => (
                    <Badge key={j.arrangement} tone="sapphire">
                      {j.arrangement}: {j.count}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="border-t border-[var(--border)] pt-3">
                <h3 className="font-display text-base font-semibold mb-2">
                  AI Requests by Provider
                </h3>
                {overview.aiByProvider.length === 0 ? (
                  <p className="text-xs text-[var(--ink-muted)]">
                    No AI requests logged yet.
                  </p>
                ) : (
                  <div className="space-y-2 text-xs">
                    {overview.aiByProvider.map((p) => (
                      <div key={p.provider} className="flex justify-between">
                        <span className="capitalize font-medium">
                          {p.provider}
                        </span>
                        <span>
                          {p.requests} reqs ({Math.round(p.totalChars / 1000)}k
                          chars)
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Card>

            {/* Admin Audit Log */}
            <Card className="space-y-3">
              <h3 className="font-display text-base font-semibold">
                Recent Admin Audit Log
              </h3>
              {overview.auditLogs.length === 0 ? (
                <p className="text-xs text-[var(--ink-muted)]">
                  No administrative actions recorded yet.
                </p>
              ) : (
                <div className="space-y-2 text-xs max-h-60 overflow-y-auto">
                  {overview.auditLogs.map((l) => (
                    <div
                      key={l.id}
                      className="rounded-lg bg-[var(--bg-cream)]/60 p-2.5"
                    >
                      <div className="flex justify-between font-semibold">
                        <span>
                          {l.action} → {l.target}
                        </span>
                        <span className="text-[var(--ink-muted)]">
                          {formatDate(l.createdAt)}
                        </span>
                      </div>
                      <p className="text-[var(--ink-secondary)] mt-0.5">
                        {l.detail}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      ) : null}

      {tab === 'users' ? (
        <div className="space-y-4">
          <Card>
            <Input
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search users by name, email, or headline..."
            />
          </Card>

          {inspectUserId ? (
            <Card className="border-2 border-[var(--indigo)]/30 bg-[var(--bg-surface)] space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
                <div>
                  <Badge tone="indigo">Full User Workspace Inspector</Badge>
                  <h2 className="mt-1 font-display text-lg font-bold">
                    {workspace?.profile?.fullName ||
                      workspace?.user.email ||
                      'Loading...'}
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    onClick={() => enterUserWorkspace(inspectUserId)}
                  >
                    <LogIn className="h-3.5 w-3.5" /> Open Live Workspace
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setInspectUserId(null)}
                  >
                    <X className="h-4 w-4" /> Close
                  </Button>
                </div>
              </div>

              {loadingWorkspace || !workspace ? (
                <LoadingState label="Loading user workspace..." />
              ) : (
                <div className="space-y-6">
                  {/* Edit Profile Directly */}
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-cream)]/40 p-4 space-y-3">
                    <h3 className="font-display text-sm font-semibold">
                      Edit User Profile
                    </h3>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <Field label="Full Name">
                        <Input
                          value={wsName}
                          onChange={(e) => setWsName(e.target.value)}
                        />
                      </Field>
                      <Field label="Headline">
                        <Input
                          value={wsHeadline}
                          onChange={(e) => setWsHeadline(e.target.value)}
                        />
                      </Field>
                      <Field label="Location">
                        <Input
                          value={wsLocation}
                          onChange={(e) => setWsLocation(e.target.value)}
                        />
                      </Field>
                    </div>
                    <Field label="Summary">
                      <Textarea
                        value={wsSummary}
                        onChange={(e) => setWsSummary(e.target.value)}
                        rows={2}
                      />
                    </Field>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="flex items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          checked={wsDiscoverable}
                          onChange={(e) => setWsDiscoverable(e.target.checked)}
                          className="h-3.5 w-3.5 accent-[var(--indigo)]"
                        />
                        Discoverable in People Directory
                      </label>
                      <Button size="sm" onClick={saveInspectedProfile}>
                        Save User Profile
                      </Button>
                    </div>
                  </div>

                  {/* Full Records Grid */}
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 text-xs">
                    <div className="rounded-xl border border-[var(--border)] p-3 space-y-2">
                      <h4 className="font-semibold text-sm">
                        Skills ({workspace.skills.length})
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {workspace.skills.map((s) => (
                          <span
                            key={s.id}
                            className="inline-flex items-center gap-1 rounded-full bg-[var(--sage-soft)] px-2.5 py-0.5 text-[var(--forest)]"
                          >
                            {s.name}
                            <button
                              type="button"
                              onClick={() =>
                                deleteWorkspaceRecord('skills', s.id)
                              }
                              className="text-[var(--coral)] hover:opacity-75 cursor-pointer"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-xl border border-[var(--border)] p-3 space-y-2">
                      <h4 className="font-semibold text-sm">
                        Experiences ({workspace.experiences.length})
                      </h4>
                      {workspace.experiences.map((e) => (
                        <div
                          key={e.id}
                          className="flex justify-between gap-2 border-t border-[var(--border)] pt-1.5"
                        >
                          <span>
                            <strong>{e.title}</strong> · {e.organization}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              deleteWorkspaceRecord('experiences', e.id)
                            }
                            className="text-[var(--coral)] cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="rounded-xl border border-[var(--border)] p-3 space-y-2">
                      <h4 className="font-semibold text-sm">
                        Applications ({workspace.applications.length})
                      </h4>
                      {workspace.applications.map((a) => (
                        <div
                          key={a.id}
                          className="flex justify-between gap-2 border-t border-[var(--border)] pt-1.5"
                        >
                          <span>
                            <strong>{a.roleTitle}</strong> @ {a.companyName} (
                            {a.status})
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              deleteWorkspaceRecord('applications', a.id)
                            }
                            className="text-[var(--coral)] cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="rounded-xl border border-[var(--border)] p-3 space-y-2">
                      <h4 className="font-semibold text-sm">
                        Education &amp; Projects (
                        {workspace.education.length + workspace.projects.length}
                        )
                      </h4>
                      {workspace.education.map((ed) => (
                        <div
                          key={ed.id}
                          className="flex justify-between gap-2 border-t border-[var(--border)] pt-1.5"
                        >
                          <span>
                            {ed.school} ({ed.credential})
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              deleteWorkspaceRecord('education', ed.id)
                            }
                            className="text-[var(--coral)] cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      ))}
                      {workspace.projects.map((pr) => (
                        <div
                          key={pr.id}
                          className="flex justify-between gap-2 border-t border-[var(--border)] pt-1.5"
                        >
                          <span>Project: {pr.name}</span>
                          <button
                            type="button"
                            onClick={() =>
                              deleteWorkspaceRecord('projects', pr.id)
                            }
                            className="text-[var(--coral)] cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="rounded-xl border border-[var(--border)] p-3 space-y-2">
                      <h4 className="font-semibold text-sm">
                        Contacts, Interviews &amp; Offers
                      </h4>
                      {workspace.contacts.map((ct) => (
                        <div
                          key={ct.id}
                          className="flex justify-between gap-2 border-t border-[var(--border)] pt-1.5"
                        >
                          <span>Contact: {ct.fullName}</span>
                          <button
                            type="button"
                            onClick={() =>
                              deleteWorkspaceRecord('contacts', ct.id)
                            }
                            className="text-[var(--coral)] cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      ))}
                      {workspace.interviews.map((iv) => (
                        <div
                          key={iv.id}
                          className="flex justify-between gap-2 border-t border-[var(--border)] pt-1.5"
                        >
                          <span>Interview: {iv.companyName}</span>
                          <button
                            type="button"
                            onClick={() =>
                              deleteWorkspaceRecord('interviews', iv.id)
                            }
                            className="text-[var(--coral)] cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      ))}
                      {workspace.offers.map((of) => (
                        <div
                          key={of.id}
                          className="flex justify-between gap-2 border-t border-[var(--border)] pt-1.5"
                        >
                          <span>
                            Offer: {of.companyName} ({of.baseSalary})
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              deleteWorkspaceRecord('offers', of.id)
                            }
                            className="text-[var(--coral)] cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="rounded-xl border border-[var(--border)] p-3 space-y-2">
                      <h4 className="font-semibold text-sm">
                        AI Chats, Threads &amp; Files
                      </h4>
                      {workspace.aiConversations.map((ac) => (
                        <div
                          key={ac.id}
                          className="flex justify-between gap-2 border-t border-[var(--border)] pt-1.5"
                        >
                          <span className="truncate">AI: {ac.title}</span>
                          <button
                            type="button"
                            onClick={() =>
                              deleteWorkspaceRecord('ai_conversations', ac.id)
                            }
                            className="text-[var(--coral)] cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      ))}
                      {workspace.threads.map((th) => (
                        <div
                          key={th.id}
                          className="flex justify-between gap-2 border-t border-[var(--border)] pt-1.5"
                        >
                          <span className="truncate">Mail: {th.subject}</span>
                          <button
                            type="button"
                            onClick={() =>
                              deleteWorkspaceRecord('inbox_threads', th.id)
                            }
                            className="text-[var(--coral)] cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      ))}
                      {workspace.files.map((fl) => (
                        <div
                          key={fl.id}
                          className="border-t border-[var(--border)] pt-1.5 text-[var(--ink-secondary)]"
                        >
                          File: {fl.name} ({Math.round(fl.size / 1024)} KB)
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </Card>
          ) : null}

          <div className="space-y-3">
            {users.map((u) => (
              <Card
                key={u.id}
                className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Users className="h-4 w-4 text-[var(--indigo)]" />
                    <span className="font-display text-base font-semibold">
                      {u.fullName || u.email}
                    </span>
                    <Badge tone={u.role === 'admin' ? 'indigo' : 'neutral'}>
                      {u.role}
                    </Badge>
                    <Badge tone={u.status === 'active' ? 'emerald' : 'coral'}>
                      {u.status}
                    </Badge>
                    <Badge tone={u.emailVerified ? 'teal' : 'amber'}>
                      {u.emailVerified ? 'verified' : 'unverified'}
                    </Badge>
                  </div>
                  <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
                    {u.email} · Joined {formatDate(u.createdAt)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setInspectUserId(u.id)}
                  >
                    <Eye className="h-3.5 w-3.5" /> Inspect Workspace
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => enterUserWorkspace(u.id)}
                  >
                    <LogIn className="h-3.5 w-3.5" /> Enter Workspace
                  </Button>
                  {!u.emailVerified ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => updateUser(u.id, { emailVerified: true })}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Verify
                    </Button>
                  ) : null}
                  <Select
                    value={u.planId}
                    onChange={(e) =>
                      updateUser(u.id, {
                        planId: e.target.value as AdminUser['planId'],
                      })
                    }
                    className="w-24 h-8 text-xs py-1"
                  >
                    <option value="free">free</option>
                    <option value="plus">plus</option>
                    <option value="pro">pro</option>
                  </Select>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      updateUser(u.id, {
                        role: u.role === 'admin' ? 'user' : 'admin',
                      })
                    }
                  >
                    {u.role === 'admin' ? 'Set User' : 'Make Admin'}
                  </Button>
                  <Button
                    size="sm"
                    variant={u.status === 'active' ? 'danger' : 'secondary'}
                    onClick={() =>
                      updateUser(u.id, {
                        status: u.status === 'active' ? 'suspended' : 'active',
                      })
                    }
                  >
                    {u.status === 'active' ? 'Suspend' : 'Activate'}
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => deleteUser(u.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      ) : null}

      {tab === 'notifications' ? (
        <Card className="max-w-2xl space-y-4">
          <div className="flex items-center gap-2 font-display text-base font-semibold">
            <BellPlus className="h-4 w-4 text-[var(--amber)]" />
            Create &amp; Broadcast Notification
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Target Audience">
              <Select
                value={notifTarget}
                onChange={(e) => setNotifTarget(e.target.value)}
              >
                <option value="">All Active Users</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.fullName || u.email} ({u.email})
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Category">
              <Select
                value={notifCategory}
                onChange={(e) =>
                  setNotifCategory(e.target.value as typeof notifCategory)
                }
              >
                <option value="system">System Update</option>
                <option value="opportunities">Opportunities</option>
                <option value="networking">Networking</option>
                <option value="ai">AI Announcement</option>
              </Select>
            </Field>
          </div>
          <Field label="Title">
            <Input
              value={notifTitle}
              onChange={(e) => setNotifTitle(e.target.value)}
              placeholder="New platform announcement"
            />
          </Field>
          <Field label="Message Body">
            <Textarea
              value={notifBody}
              onChange={(e) => setNotifBody(e.target.value)}
              placeholder="Write your announcement message..."
            />
          </Field>
          <Button disabled={!notifTitle.trim()} onClick={sendBroadcast}>
            Send Notification
          </Button>
        </Card>
      ) : null}

      {tab === 'legal' ? (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-display text-base font-semibold">
              <FileText className="h-4 w-4 text-[var(--teal)]" />
              Live Legal &amp; Policy Documents
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant={selectedSlug === 'terms' ? 'primary' : 'secondary'}
                onClick={() => setSelectedSlug('terms')}
              >
                Terms &amp; Conditions (/terms)
              </Button>
              <Button
                size="sm"
                variant={selectedSlug === 'privacy' ? 'primary' : 'secondary'}
                onClick={() => setSelectedSlug('privacy')}
              >
                Privacy Policy (/privacy)
              </Button>
            </div>
          </div>
          <Field label="Document Title">
            <Input
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
            />
          </Field>
          <Field label="Content (Markdown headings ## create formatted sections)">
            <Textarea
              value={docContent}
              onChange={(e) => setDocContent(e.target.value)}
              rows={14}
            />
          </Field>
          <Button onClick={saveLegal}>Publish Live Update</Button>
        </Card>
      ) : null}

      {tab === 'integrations' && overview ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5 space-y-3">
            <div className="flex items-center gap-2 font-display text-base font-semibold">
              <ShieldCheck className="h-4 w-4 text-[var(--indigo)]" />
              Server Environment Status
            </div>
            <div className="divide-y divide-[var(--border)] text-sm">
              {Object.entries(overview.integrations).map(([key, val]) => (
                <div
                  key={key}
                  className="flex items-center justify-between py-2"
                >
                  <span className="text-[var(--ink-secondary)]">{key}</span>
                  {typeof val === 'boolean' ? (
                    <Badge tone={val ? 'emerald' : 'amber'}>
                      {val ? 'Configured' : 'Not set'}
                    </Badge>
                  ) : (
                    <Badge tone="indigo">{val}</Badge>
                  )}
                </div>
              ))}
            </div>
          </Card>

          <Card className="lg:col-span-7 space-y-3 border-[var(--sapphire)]/25 bg-[var(--sapphire-soft)]/25">
            <h3 className="font-display text-base font-semibold">
              Administrator Integration Guide (Google OAuth, Gmail API, Supabase
              &amp; Live Feeds)
            </h3>
            <p className="text-xs text-[var(--ink-secondary)]">
              Technical setup is restricted to the Admin Console so regular
              users see a clean interface.
            </p>
            <ol className="list-decimal space-y-2 pl-5 text-xs text-[var(--ink-secondary)]">
              <li>
                <strong>Google Cloud Console (Sign-In + Gmail API):</strong>{' '}
                Enable <strong>Gmail API</strong>, configure{' '}
                <strong>OAuth Consent Screen</strong> (scopes:{' '}
                <code className="font-mono">
                  openid email profile gmail.readonly gmail.send
                </code>
                ), and create a Web App OAuth Client ID with both redirect URIs:
                <div className="mt-1 rounded-lg bg-[var(--bg-surface)] p-2 font-mono text-[11px] border border-[var(--border)]">
                  <div>
                    Sign-In: http://localhost:8787/api/auth/google/callback
                  </div>
                  <div>
                    Gmail:
                    http://localhost:8787/api/settings/connections/google/callback
                  </div>
                </div>
              </li>
              <li>
                <strong>Supabase Pooler (.env):</strong> Choose{' '}
                <strong>URI</strong> (Node.js / Postgres.js) →{' '}
                <strong>Session pooler (port 5432)</strong> (or Transaction
                pooler 6543) and set{' '}
                <code className="font-mono">DATABASE_DRIVER=postgres</code> +{' '}
                <code className="font-mono">DATABASE_URL=...</code>.
              </li>
              <li>
                <strong>Live Job Feeds:</strong> Remotive and Arbeitnow feeds
                run with zero keys; optionally set{' '}
                <code className="font-mono">ADZUNA_APP_ID</code> and{' '}
                <code className="font-mono">ADZUNA_APP_KEY</code> in{' '}
                <code className="font-mono">.env</code>.
              </li>
            </ol>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
