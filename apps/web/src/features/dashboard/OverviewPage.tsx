import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Bell,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  LoadingState,
  PageHeader,
  ProgressRing,
  StatCard,
} from '../../components/ui';
import { NavigatorCharacter } from '../../components/ui/Characters';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/auth';

type DashboardData = {
  greetingName: string;
  headline: string;
  onboardingCompleted: boolean;
  profileProgress: number;
  checklist: { key: string; label: string; done: boolean }[];
  applications: { total: number; byStatus: Record<string, number> };
  opportunities: {
    id: string;
    title: string;
    companyName: string;
    location: string;
    arrangement: string;
    origin: string;
    score: number | null;
  }[];
  upcomingInterviews: {
    id: string;
    companyName: string;
    roleTitle: string;
    scheduledAt: string;
    format: string;
  }[];
  followUps: {
    id: string;
    contactId: string;
    contactName: string;
    companyName: string;
    dueOn: string;
    note: string;
  }[];
  recentActivity: {
    id: string;
    kind: string;
    summary: string;
    href: string;
    createdAt: string;
  }[];
  priorityTasks: {
    title: string;
    detail: string;
    href: string;
    kind: string;
  }[];
  recommendations: { title: string; reason: string; href: string }[];
  unreadNotifications: number;
  hasAiProvider: boolean;
};

export function OverviewPage() {
  const { data, isLoading, error } = useQuery<DashboardData>({
    queryKey: ['dashboard'],
    queryFn: () => api('/dashboard'),
  });

  if (isLoading)
    return <LoadingState label="Preparing your career briefing..." />;
  if (error || !data)
    return <ErrorBanner message="Unable to load your overview dashboard." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Good day, ${data.greetingName}`}
        subtitle={
          data.headline ||
          'Your daily briefing across career identity, prioritized opportunities, relationships, and applications.'
        }
        actions={
          <div className="flex items-center gap-3">
            <NavigatorCharacter className="hidden h-24 w-28 sm:block" />
            {!data.onboardingCompleted ? (
              <Link to="/onboarding">
                <Button variant="secondary" size="sm">
                  Finish setup
                </Button>
              </Link>
            ) : null}
            <Link to="/app/ai">
              <Button size="sm">
                <Sparkles className="h-3.5 w-3.5" />
                Open AI Assistant
              </Button>
            </Link>
          </div>
        }
      />

      {/* Summary metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Career Profile"
          value={`${data.profileProgress}%`}
          hint="Click to strengthen your record"
          accent="var(--emerald)"
          to="/app/career"
        />
        <StatCard
          label="Active Applications"
          value={
            data.applications.total - (data.applications.byStatus.rejected ?? 0)
          }
          hint={`${data.applications.total} total tracked`}
          accent="var(--indigo)"
          to="/app/applications/board"
        />
        <StatCard
          label="Upcoming Interviews"
          value={data.upcomingInterviews.length}
          hint="Scheduled sessions"
          accent="var(--sapphire)"
          to="/app/interviews"
        />
        <StatCard
          label="Open Follow-ups"
          value={data.followUps.length}
          hint="Relationship check-ins"
          accent="var(--amber)"
          to="/app/relationships/follow-ups"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left main briefing column */}
        <div className="space-y-6 lg:col-span-8">
          {/* Priority Tasks */}
          <Card>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
              <h2 className="font-display text-base font-semibold">
                Priority Tasks
              </h2>
              <Badge tone="forest">
                {data.priorityTasks.length} actionable
              </Badge>
            </div>
            {data.priorityTasks.length === 0 ? (
              <p className="pt-4 text-sm text-[var(--ink-secondary)]">
                Your profile, follow-ups, and upcoming interviews are up to
                date.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {data.priorityTasks.map((task) => (
                  <li
                    key={`${task.kind}-${task.title}`}
                    className="flex items-center justify-between gap-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-[var(--ink-primary)]">
                        {task.title}
                      </p>
                      <p className="text-xs text-[var(--ink-secondary)]">
                        {task.detail}
                      </p>
                    </div>
                    <Link to={task.href}>
                      <Button variant="ghost" size="sm">
                        Open <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* Relevant Opportunity Highlights */}
          <Card>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
              <div>
                <h2 className="font-display text-base font-semibold">
                  Opportunity Highlights
                </h2>
                <p className="text-xs text-[var(--ink-secondary)]">
                  Ranked by your explainable compatibility preferences
                </p>
              </div>
              <Link
                to="/app/opportunities/discover"
                className="text-xs font-semibold text-[var(--emerald)] hover:underline"
              >
                Discover all →
              </Link>
            </div>
            {data.opportunities.length === 0 ? (
              <div className="pt-4">
                <EmptyState
                  icon={<Briefcase className="h-5 w-5" />}
                  title="No opportunities listed yet"
                  description="Explore the discovery workspace or add an opportunity you found directly."
                  action={
                    <Link to="/app/opportunities/discover">
                      <Button size="sm">Browse Opportunities</Button>
                    </Link>
                  }
                />
              </div>
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {data.opportunities.map((job) => (
                  <Link
                    key={job.id}
                    to={`/app/opportunities/${job.id}`}
                    className="flex items-center justify-between gap-4 py-3 hover:bg-[var(--bg-cream)]/40 px-2 -mx-2 rounded-lg transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-semibold text-[var(--ink-primary)]">
                          {job.title}
                        </p>
                        {job.origin === 'sample' ? (
                          <Badge tone="neutral">Sample</Badge>
                        ) : null}
                      </div>
                      <p className="text-xs text-[var(--ink-secondary)]">
                        {job.companyName || 'Independent listing'} ·{' '}
                        {job.location || 'Location flexible'} ·{' '}
                        {job.arrangement || 'unspecified'}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="font-display text-sm font-semibold text-[var(--forest)] tabular-nums">
                        {job.score != null
                          ? `${Math.round(job.score * 100)} fit`
                          : 'Unscored'}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </Card>

          {/* AI Recommendations */}
          <Card className="bg-gradient-to-br from-[var(--bg-surface)] to-[var(--lavender-soft)]/45">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#5D4984]" />
                <h2 className="font-display text-base font-semibold">
                  Career Decision Recommendations
                </h2>
              </div>
              <Link
                to="/app/ai"
                className="text-xs font-semibold text-[var(--emerald)] hover:underline"
              >
                Ask Assistant →
              </Link>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {data.recommendations.map((rec) => (
                <Link
                  key={rec.href + rec.title}
                  to={rec.href}
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] p-3.5 hover:border-[var(--emerald)] transition-colors"
                >
                  <p className="text-sm font-semibold text-[var(--ink-primary)]">
                    {rec.title}
                  </p>
                  <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                    {rec.reason}
                  </p>
                </Link>
              ))}
            </div>
          </Card>
        </div>

        {/* Right rail column */}
        <div className="space-y-6 lg:col-span-4">
          {/* Profile Progress */}
          <Card>
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-semibold">
                  Career Readiness
                </h2>
                <p className="text-xs text-[var(--ink-secondary)]">
                  Profile completeness
                </p>
              </div>
              <ProgressRing value={data.profileProgress} />
            </div>
            <ul className="mt-4 space-y-2">
              {data.checklist.map((item) => (
                <li key={item.key} className="flex items-center gap-2 text-xs">
                  <CheckCircle2
                    className="h-3.5 w-3.5 shrink-0"
                    style={{
                      color: item.done
                        ? 'var(--emerald)'
                        : 'var(--border-strong)',
                    }}
                  />
                  <span
                    className={
                      item.done
                        ? 'text-[var(--ink-secondary)] line-through'
                        : 'text-[var(--ink-primary)]'
                    }
                  >
                    {item.label}
                  </span>
                </li>
              ))}
            </ul>
            <Link to="/app/career" className="mt-4 block">
              <Button variant="secondary" size="sm" className="w-full">
                Manage My Career
              </Button>
            </Link>
          </Card>

          {/* Upcoming Interviews & Follow-ups */}
          <Card>
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
              <h2 className="font-display text-base font-semibold">
                Upcoming Schedule
              </h2>
              <Link
                to="/app/interviews/calendar"
                className="text-xs font-medium text-[var(--emerald)] hover:underline"
              >
                Calendar
              </Link>
            </div>
            <div className="mt-3 space-y-3">
              {data.upcomingInterviews.length === 0 &&
              data.followUps.length === 0 ? (
                <p className="text-xs text-[var(--ink-muted)]">
                  No upcoming interviews or open follow-ups.
                </p>
              ) : null}
              {data.upcomingInterviews.map((iv) => (
                <Link
                  key={iv.id}
                  to={`/app/interviews/${iv.id}`}
                  className="flex items-start gap-2.5 rounded-lg bg-[var(--bg-cream)]/60 p-2.5 text-xs hover:bg-[var(--bg-cream)]"
                >
                  <Calendar className="mt-0.5 h-3.5 w-3.5 text-[var(--forest)] shrink-0" />
                  <div>
                    <p className="font-semibold text-[var(--ink-primary)]">
                      {iv.companyName} — {iv.roleTitle}
                    </p>
                    <p className="text-[var(--ink-secondary)]">
                      {formatDate(iv.scheduledAt)} ({iv.format})
                    </p>
                  </div>
                </Link>
              ))}
              {data.followUps.map((fu) => (
                <Link
                  key={fu.id}
                  to={`/app/relationships/contacts/${fu.contactId}`}
                  className="flex items-start gap-2.5 rounded-lg bg-[var(--amber-soft)]/55 p-2.5 text-xs hover:bg-[var(--amber-soft)]"
                >
                  <Bell className="mt-0.5 h-3.5 w-3.5 text-[#8A5A11] shrink-0" />
                  <div>
                    <p className="font-semibold text-[var(--ink-primary)]">
                      Follow up: {fu.contactName}
                    </p>
                    <p className="text-[var(--ink-secondary)]">
                      Due {formatDate(fu.dueOn)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </Card>

          {/* Recent Activity */}
          <Card>
            <h2 className="font-display text-base font-semibold pb-3 border-b border-[var(--border)]">
              Recent Activity
            </h2>
            {data.recentActivity.length === 0 ? (
              <p className="pt-3 text-xs text-[var(--ink-muted)]">
                No activity recorded yet.
              </p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {data.recentActivity.slice(0, 5).map((ev) => (
                  <li key={ev.id} className="flex items-start gap-2 text-xs">
                    <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
                    <div className="min-w-0">
                      <Link
                        to={ev.href || '/app'}
                        className="text-[var(--ink-primary)] hover:underline"
                      >
                        {ev.summary}
                      </Link>
                      <p className="text-[11px] text-[var(--ink-muted)]">
                        {formatDate(ev.createdAt)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
