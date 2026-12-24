import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  CheckCircle2,
  Columns3,
  ExternalLink,
  Plus,
  RefreshCw,
  Search,
  Sliders,
} from 'lucide-react';
import { useState } from 'react';
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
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
import { formatCurrency, formatDate } from '../../lib/auth';

export type JobItem = {
  id: string;
  companyId: string | null;
  companyName: string;
  industry: string;
  title: string;
  location: string;
  arrangement: string;
  employmentType: string;
  level: string;
  category: string;
  salaryMin: number | null;
  salaryMax: number | null;
  currency: string;
  description: string;
  responsibilities: string;
  requirements: string;
  qualifications: string;
  skills: string[];
  postedAt: string;
  applyUrl: string;
  origin: string;
  score: number | null;
  saved: boolean;
  breakdown: {
    score: number | null;
    summary: string;
    dimensions: {
      key: string;
      label: string;
      value: number | null;
      weight: number;
      reasons: string[];
    }[];
  } | null;
};

function useOppSubnav() {
  const { pathname } = useLocation();
  return [
    {
      label: 'Overview',
      to: '/app/opportunities',
      active: pathname === '/app/opportunities',
    },
    {
      label: 'Job Discovery',
      to: '/app/opportunities/discover',
      active: pathname === '/app/opportunities/discover',
    },
    {
      label: 'Recommended',
      to: '/app/opportunities/recommended',
      active: pathname === '/app/opportunities/recommended',
    },
    {
      label: 'Saved Jobs',
      to: '/app/opportunities/saved',
      active: pathname === '/app/opportunities/saved',
    },
    {
      label: 'Compare',
      to: '/app/opportunities/compare',
      active: pathname === '/app/opportunities/compare',
    },
  ];
}

export function OpportunitiesOverviewPage() {
  const subnav = useOppSubnav();
  const qc = useQueryClient();
  const [syncing, setSyncing] = useState(false);
  const { data: listData, isLoading } = useQuery<{
    items: JobItem[];
    total: number;
  }>({
    queryKey: ['jobs', 'overview-sample'],
    queryFn: () => api('/jobs?pageSize=6&sort=score'),
  });
  const { data: saved = [] } = useQuery<JobItem[]>({
    queryKey: ['jobs', 'saved'],
    queryFn: () => api('/jobs/saved'),
  });
  const { data: sources = [] } = useQuery<
    { id: string; name: string; active: boolean; note: string }[]
  >({
    queryKey: ['jobs', 'sources'],
    queryFn: () => api('/jobs/sources/status'),
  });

  const syncLiveJobs = async () => {
    setSyncing(true);
    try {
      const res = await api<{ syncedCount: number; sources: string[] }>(
        '/jobs/sync',
        { method: 'POST' },
      );
      await qc.invalidateQueries({ queryKey: ['jobs'] });
      await qc.invalidateQueries({ queryKey: ['companies'] });
      toast(
        'Live jobs synced',
        `Imported ${res.syncedCount} roles from ${res.sources.join(', ')}.`,
      );
    } catch (err) {
      toast(
        'Sync failed',
        err instanceof ApiError ? err.message : 'Unable to reach live feeds.',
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
        breadcrumbs={[
          { label: 'Overview', to: '/app' },
          { label: 'Opportunities' },
        ]}
        title="Opportunities"
        subtitle="Discover roles from live public feeds & your own listings, evaluate explainable compatibility, compare options, and prepare applications."
        subnav={subnav}
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              loading={syncing}
              onClick={syncLiveJobs}
            >
              <RefreshCw className="h-3.5 w-3.5" /> Sync Live Jobs
            </Button>
            <Link to="/app/opportunities/discover">
              <Button size="sm">
                <Search className="h-3.5 w-3.5" /> Search roles
              </Button>
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Catalog & User Roles"
          value={listData?.total ?? 0}
          hint="Live feeds, catalog & personal"
          accent="var(--indigo)"
          to="/app/opportunities/discover"
        />
        <StatCard
          label="Saved Shortlist"
          value={saved.length}
          hint="Bookmarked for comparison"
          accent="var(--emerald)"
          to="/app/opportunities/saved"
        />
        <StatCard
          label="Active Sources"
          value={sources.filter((s) => s.active).length}
          hint="Transparent source adapters"
          accent="var(--amber)"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
            <h2 className="font-display text-base font-semibold">
              Top Prioritized Matches
            </h2>
            <Link
              to="/app/opportunities/recommended"
              className="text-xs font-semibold text-[var(--emerald)] hover:underline"
            >
              See all ranked →
            </Link>
          </div>
          <div className="divide-y divide-[var(--border)]">
            {(listData?.items || []).slice(0, 4).map((job) => (
              <Link
                key={job.id}
                to={`/app/opportunities/${job.id}`}
                className="flex items-center justify-between py-3 hover:bg-[var(--bg-cream)]/40 px-2 -mx-2 rounded-lg"
              >
                <div>
                  <p className="text-sm font-semibold">{job.title}</p>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    {job.companyName} · {job.location} · {job.arrangement}
                  </p>
                </div>
                <Badge
                  tone={
                    job.score != null && job.score >= 0.7
                      ? 'emerald'
                      : 'neutral'
                  }
                >
                  {job.score != null
                    ? `${Math.round(job.score * 100)} fit`
                    : 'Unscored'}
                </Badge>
              </Link>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-5 space-y-3">
          <h2 className="font-display text-base font-semibold border-b border-[var(--border)] pb-3">
            Opportunity Source Adapters
          </h2>
          <div className="space-y-3">
            {sources.map((src) => (
              <div
                key={src.id}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg-cream)]/45 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{src.name}</span>
                  <Badge tone={src.active ? 'emerald' : 'amber'}>
                    {src.active ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                  {src.note}
                </p>
              </div>
            ))}
            <div className="rounded-xl border border-[var(--teal-soft)] bg-[var(--teal-soft)]/40 p-3 text-xs text-[var(--ink-secondary)]">
              <p className="font-semibold text-[var(--teal)]">
                Live Public Job Feeds
              </p>
              <p className="mt-1">
                Click <strong>Sync Live Jobs</strong> above to pull active
                openings directly into your workspace alongside roles you add
                yourself.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

export function JobDiscoveryPage() {
  const subnav = useOppSubnav();
  const qc = useQueryClient();
  const navigate = useNavigate();

  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [arrangement, setArrangement] = useState('');
  const [level, setLevel] = useState('');
  const [employmentType, setEmploymentType] = useState('');
  const [sort, setSort] = useState('score');
  const [page, setPage] = useState(1);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const syncLiveJobs = async () => {
    setSyncing(true);
    try {
      const res = await api<{ syncedCount: number; sources: string[] }>(
        '/jobs/sync',
        { method: 'POST' },
      );
      await qc.invalidateQueries({ queryKey: ['jobs'] });
      await qc.invalidateQueries({ queryKey: ['companies'] });
      toast(
        'Live jobs synced',
        `Imported ${res.syncedCount} roles from ${res.sources.join(', ')}.`,
      );
    } catch (err) {
      toast(
        'Sync failed',
        err instanceof ApiError ? err.message : 'Unable to reach live feeds.',
        'error',
      );
    } finally {
      setSyncing(false);
    }
  };
  const [newJob, setNewJob] = useState({
    title: '',
    companyName: '',
    location: '',
    arrangement: 'hybrid',
    employmentType: 'full_time',
    level: 'mid',
    category: 'Engineering',
    salaryMin: '',
    salaryMax: '',
    skillsText: '',
    description: '',
    requirements: '',
    applyUrl: '',
  });

  const queryString = new URLSearchParams({
    ...(q ? { q } : {}),
    ...(category ? { category } : {}),
    ...(arrangement ? { arrangement } : {}),
    ...(level ? { level } : {}),
    ...(employmentType ? { employmentType } : {}),
    sort,
    page: String(page),
    pageSize: '8',
  }).toString();

  const { data, isLoading } = useQuery<{
    items: JobItem[];
    total: number;
    page: number;
    pageSize: number;
    facets: { categories: string[]; locations: string[] };
  }>({
    queryKey: ['jobs', 'discover', queryString],
    queryFn: () => api(`/jobs?${queryString}`),
  });

  const toggleSave = async (job: JobItem) => {
    await api(`/jobs/${job.id}/save`, {
      method: job.saved ? 'DELETE' : 'POST',
    });
    qc.invalidateQueries({ queryKey: ['jobs'] });
    toast(job.saved ? 'Removed from saved' : 'Saved opportunity');
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length < 4
          ? [...prev, id]
          : prev,
    );
  };

  const createJob = useMutation({
    mutationFn: () =>
      api<{ id: string }>('/jobs', {
        method: 'POST',
        body: {
          title: newJob.title,
          companyName: newJob.companyName,
          location: newJob.location,
          arrangement: newJob.arrangement,
          employmentType: newJob.employmentType,
          level: newJob.level,
          category: newJob.category,
          salaryMin: newJob.salaryMin ? Number(newJob.salaryMin) : null,
          salaryMax: newJob.salaryMax ? Number(newJob.salaryMax) : null,
          skills: newJob.skillsText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          description: newJob.description,
          requirements: newJob.requirements,
          applyUrl: newJob.applyUrl,
        },
      }),
    onSuccess: (res) => {
      setAddOpen(false);
      qc.invalidateQueries({ queryKey: ['jobs'] });
      toast('Opportunity added');
      navigate(`/app/opportunities/${res.id}`);
    },
    onError: (err) =>
      toast(
        'Error',
        err instanceof ApiError ? err.message : 'Check fields',
        'error',
      ),
  });

  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / 8));

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Opportunities', to: '/app/opportunities' },
          { label: 'Job Discovery' },
        ]}
        title="Job Discovery"
        subtitle="Filter live public job feeds, sample roles, and opportunities you added directly."
        subnav={subnav}
        actions={
          <>
            {compareIds.length >= 2 ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  navigate(
                    `/app/opportunities/compare?ids=${compareIds.join(',')}`,
                  )
                }
              >
                <Columns3 className="h-3.5 w-3.5" /> Compare (
                {compareIds.length})
              </Button>
            ) : null}
            <Button
              variant="secondary"
              size="sm"
              loading={syncing}
              onClick={syncLiveJobs}
            >
              <RefreshCw className="h-3.5 w-3.5" /> Sync Live Jobs
            </Button>
            <Button size="sm" onClick={() => setAddOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Add job listing
            </Button>
          </>
        }
      />

      <Card>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <Input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search title, company, skill, location..."
          />
          <Select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All categories</option>
            {(data?.facets.categories || []).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
          <Select
            value={arrangement}
            onChange={(e) => {
              setArrangement(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All arrangements</option>
            <option value="remote">Remote</option>
            <option value="hybrid">Hybrid</option>
            <option value="onsite">Onsite</option>
          </Select>
          <Select
            value={employmentType}
            onChange={(e) => {
              setEmploymentType(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All types</option>
            <option value="full_time">Full time</option>
            <option value="part_time">Part time</option>
            <option value="contract">Contract</option>
            <option value="internship">Internship</option>
          </Select>
          <Select
            value={level}
            onChange={(e) => {
              setLevel(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All levels</option>
            <option value="intern">Intern</option>
            <option value="junior">Junior</option>
            <option value="mid">Mid</option>
            <option value="senior">Senior</option>
            <option value="lead">Lead</option>
          </Select>
          <Select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="score">Sort: Compatibility</option>
            <option value="newest">Sort: Newest</option>
            <option value="salary_desc">Sort: Salary</option>
            <option value="title_asc">Sort: Title A–Z</option>
          </Select>
        </div>
      </Card>

      {isLoading ? (
        <LoadingState />
      ) : !data?.items.length ? (
        <EmptyState
          icon={<Briefcase className="h-5 w-5" />}
          title="No matching opportunities"
          description="Adjust your filters or add a role from an official company career page."
        />
      ) : (
        <div className="space-y-3">
          {data.items.map((job) => (
            <Card
              key={job.id}
              className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/app/opportunities/${job.id}`}
                    className="font-display text-base font-semibold hover:text-[var(--emerald)]"
                  >
                    {job.title}
                  </Link>
                  {job.origin === 'live_api' ? (
                    <Badge tone="teal">Live Feed</Badge>
                  ) : job.origin === 'sample' ? (
                    <Badge tone="neutral">Sample</Badge>
                  ) : (
                    <Badge tone="lavender">Added by you</Badge>
                  )}
                  {job.arrangement ? (
                    <Badge tone="sage">{job.arrangement}</Badge>
                  ) : null}
                </div>
                <p className="text-sm text-[var(--ink-secondary)]">
                  {job.companyName} · {job.location || 'Location flexible'} ·{' '}
                  {job.level || 'Level flexible'} ·{' '}
                  {job.salaryMin || job.salaryMax
                    ? `${formatCurrency(job.salaryMin, job.currency)} – ${formatCurrency(job.salaryMax, job.currency)}`
                    : 'Salary unpublished'}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {job.skills.slice(0, 5).map((s) => (
                    <Badge key={s} tone="neutral">
                      {s}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="text-right mr-2">
                  <div className="font-display text-base font-semibold text-[var(--forest)] tabular-nums">
                    {job.score != null ? `${Math.round(job.score * 100)}` : '—'}
                  </div>
                  <div className="text-[11px] text-[var(--ink-muted)]">
                    fit est.
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => toggleCompare(job.id)}
                >
                  {compareIds.includes(job.id) ? 'Selected' : 'Compare'}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => toggleSave(job)}
                >
                  {job.saved ? (
                    <BookmarkCheck className="h-4 w-4 text-[var(--emerald)]" />
                  ) : (
                    <Bookmark className="h-4 w-4" />
                  )}
                </Button>
                <Link to={`/app/opportunities/${job.id}`}>
                  <Button size="sm">View</Button>
                </Link>
              </div>
            </Card>
          ))}

          <div className="flex items-center justify-between pt-2 text-xs text-[var(--ink-secondary)]">
            <span>
              Page {page} of {totalPages} ({data.total} results)
            </span>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      )}

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Opportunity Manually"
      >
        <div className="space-y-3">
          <Field label="Job title">
            <Input
              value={newJob.title}
              onChange={(e) => setNewJob({ ...newJob, title: e.target.value })}
            />
          </Field>
          <Field label="Company name">
            <Input
              value={newJob.companyName}
              onChange={(e) =>
                setNewJob({ ...newJob, companyName: e.target.value })
              }
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Location">
              <Input
                value={newJob.location}
                onChange={(e) =>
                  setNewJob({ ...newJob, location: e.target.value })
                }
              />
            </Field>
            <Field label="Category">
              <Input
                value={newJob.category}
                onChange={(e) =>
                  setNewJob({ ...newJob, category: e.target.value })
                }
              />
            </Field>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Field label="Arrangement">
              <Select
                value={newJob.arrangement}
                onChange={(e) =>
                  setNewJob({ ...newJob, arrangement: e.target.value })
                }
              >
                <option value="remote">remote</option>
                <option value="hybrid">hybrid</option>
                <option value="onsite">onsite</option>
              </Select>
            </Field>
            <Field label="Type">
              <Select
                value={newJob.employmentType}
                onChange={(e) =>
                  setNewJob({ ...newJob, employmentType: e.target.value })
                }
              >
                <option value="full_time">full time</option>
                <option value="part_time">part time</option>
                <option value="contract">contract</option>
                <option value="internship">internship</option>
              </Select>
            </Field>
            <Field label="Level">
              <Select
                value={newJob.level}
                onChange={(e) =>
                  setNewJob({ ...newJob, level: e.target.value })
                }
              >
                <option value="junior">junior</option>
                <option value="mid">mid</option>
                <option value="senior">senior</option>
                <option value="lead">lead</option>
              </Select>
            </Field>
          </div>
          <Field label="Skills (comma-separated)">
            <Input
              value={newJob.skillsText}
              onChange={(e) =>
                setNewJob({ ...newJob, skillsText: e.target.value })
              }
            />
          </Field>
          <Field label="Description">
            <Textarea
              value={newJob.description}
              onChange={(e) =>
                setNewJob({ ...newJob, description: e.target.value })
              }
            />
          </Field>
          <Field label="Requirements">
            <Textarea
              value={newJob.requirements}
              onChange={(e) =>
                setNewJob({ ...newJob, requirements: e.target.value })
              }
            />
          </Field>
          <Field label="Official apply URL">
            <Input
              value={newJob.applyUrl}
              onChange={(e) =>
                setNewJob({ ...newJob, applyUrl: e.target.value })
              }
              placeholder="https://..."
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => createJob.mutate()}
              loading={createJob.isPending}
            >
              Save listing
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function JobDetailsPage() {
  const { jobId } = useParams();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data: job, isLoading } = useQuery<JobItem>({
    queryKey: ['jobs', 'detail', jobId],
    queryFn: () => api(`/jobs/${jobId}`),
    enabled: Boolean(jobId),
  });

  if (isLoading) return <LoadingState />;
  if (!job)
    return (
      <EmptyState
        title="Opportunity not found"
        description="It may have been removed."
      />
    );

  const toggleSave = async () => {
    await api(`/jobs/${job.id}/save`, {
      method: job.saved ? 'DELETE' : 'POST',
    });
    qc.invalidateQueries({ queryKey: ['jobs'] });
    toast(job.saved ? 'Removed from saved' : 'Saved to shortlist');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Opportunities', to: '/app/opportunities' },
          { label: 'Discover', to: '/app/opportunities/discover' },
          { label: job.title },
        ]}
        title={job.title}
        subtitle={`${job.companyName} · ${job.location || 'Unspecified'} · Posted ${formatDate(job.postedAt)}`}
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={toggleSave}>
              {job.saved ? (
                <BookmarkCheck className="h-4 w-4 text-[var(--emerald)]" />
              ) : (
                <Bookmark className="h-4 w-4" />
              )}
              {job.saved ? 'Saved' : 'Save job'}
            </Button>
            <Button
              size="sm"
              onClick={() => navigate(`/app/opportunities/prepare/${job.id}`)}
            >
              Prepare Application <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-6">
          <Card className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {job.origin === 'live_api' ? (
                <Badge tone="teal">Live public feed</Badge>
              ) : job.origin === 'sample' ? (
                <Badge tone="neutral">Sample catalog listing</Badge>
              ) : (
                <Badge tone="lavender">Added by you</Badge>
              )}
              {job.arrangement ? (
                <Badge tone="sage">{job.arrangement}</Badge>
              ) : null}
              {job.employmentType ? (
                <Badge tone="neutral">
                  {job.employmentType.replace('_', ' ')}
                </Badge>
              ) : null}
              {job.level ? <Badge tone="neutral">{job.level}</Badge> : null}
            </div>
            <div>
              <h2 className="font-display text-base font-semibold">Overview</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)] whitespace-pre-line">
                {job.description || 'No description provided.'}
              </p>
            </div>
            {job.responsibilities ? (
              <div>
                <h2 className="font-display text-base font-semibold">
                  Responsibilities
                </h2>
                <p className="mt-1.5 text-sm text-[var(--ink-secondary)] whitespace-pre-line">
                  {job.responsibilities}
                </p>
              </div>
            ) : null}
            {job.requirements ? (
              <div>
                <h2 className="font-display text-base font-semibold">
                  Requirements
                </h2>
                <p className="mt-1.5 text-sm text-[var(--ink-secondary)] whitespace-pre-line">
                  {job.requirements}
                </p>
              </div>
            ) : null}
            {job.qualifications ? (
              <div>
                <h2 className="font-display text-base font-semibold">
                  Qualifications
                </h2>
                <p className="mt-1.5 text-sm text-[var(--ink-secondary)] whitespace-pre-line">
                  {job.qualifications}
                </p>
              </div>
            ) : null}
            <div>
              <h2 className="font-display text-base font-semibold">
                Listed Skills
              </h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {job.skills.map((s) => (
                  <Badge key={s} tone="emerald">
                    {s}
                  </Badge>
                ))}
              </div>
            </div>
          </Card>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <Card className="space-y-3">
            <h2 className="font-display text-base font-semibold">
              Compensation &amp; Company
            </h2>
            <p className="text-sm">
              <strong>Salary:</strong>{' '}
              {job.salaryMin || job.salaryMax
                ? `${formatCurrency(job.salaryMin, job.currency)} – ${formatCurrency(job.salaryMax, job.currency)}`
                : 'Unpublished'}
            </p>
            {job.applyUrl ? (
              <a
                href={job.applyUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--sapphire)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
              >
                Open original listing <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : null}
            {job.companyId ? (
              <Link
                to={`/app/companies/${job.companyId}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--emerald)] hover:underline"
              >
                Explore {job.companyName} profile &amp; people →
              </Link>
            ) : null}
          </Card>

          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold">
                Explainable Compatibility
              </h2>
              <span className="font-display text-xl font-bold text-[var(--forest)] tabular-nums">
                {job.score != null ? `${Math.round(job.score * 100)}` : '—'}
              </span>
            </div>
            <p className="text-xs text-[var(--ink-secondary)]">
              {job.breakdown?.summary}
            </p>
            <div className="space-y-2.5 pt-2">
              {job.breakdown?.dimensions.map((dim) => (
                <div
                  key={dim.key}
                  className="rounded-lg border border-[var(--border)] bg-[var(--bg-cream)]/40 p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between font-semibold">
                    <span>{dim.label}</span>
                    <span className="tabular-nums">
                      {dim.value != null
                        ? `${Math.round(dim.value * 100)}%`
                        : 'Excluded'}
                    </span>
                  </div>
                  <ul className="mt-1 space-y-0.5 text-[var(--ink-secondary)]">
                    {dim.reasons.map((r) => (
                      <li key={r}>• {r}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <Link
              to="/app/career/preferences"
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--emerald)] hover:underline"
            >
              <Sliders className="h-3.5 w-3.5" /> Adjust dimension weights
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
}

export function SavedJobsPage() {
  const subnav = useOppSubnav();
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery<JobItem[]>({
    queryKey: ['jobs', 'saved'],
    queryFn: () => api('/jobs/saved'),
  });

  const remove = async (id: string) => {
    await api(`/jobs/${id}/save`, { method: 'DELETE' });
    qc.invalidateQueries({ queryKey: ['jobs'] });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Opportunities', to: '/app/opportunities' },
          { label: 'Saved Jobs' },
        ]}
        title="Saved Opportunities"
        subtitle="Your curated shortlist ready for comparison and preparation."
        subnav={subnav}
      />
      {isLoading ? (
        <LoadingState />
      ) : data.length === 0 ? (
        <EmptyState
          icon={<Bookmark className="h-5 w-5" />}
          title="No saved jobs yet"
          description="Bookmark opportunities during discovery to review and compare them here."
          action={
            <Link to="/app/opportunities/discover">
              <Button size="sm">Discover jobs</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {data.map((job) => (
            <Card
              key={job.id}
              className="flex items-center justify-between gap-4"
            >
              <div>
                <Link
                  to={`/app/opportunities/${job.id}`}
                  className="font-display text-base font-semibold hover:text-[var(--emerald)]"
                >
                  {job.title}
                </Link>
                <p className="text-xs text-[var(--ink-secondary)]">
                  {job.companyName} · {job.location} · {job.arrangement}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => remove(job.id)}
                >
                  Remove
                </Button>
                <Link to={`/app/opportunities/prepare/${job.id}`}>
                  <Button size="sm">Prepare</Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function RecommendedJobsPage() {
  const subnav = useOppSubnav();
  const { data = [], isLoading } = useQuery<JobItem[]>({
    queryKey: ['jobs', 'recommended'],
    queryFn: () => api('/jobs/recommended'),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Opportunities', to: '/app/opportunities' },
          { label: 'Recommended' },
        ]}
        title="Prioritized Recommendations"
        subtitle="Ranked strictly by your recorded skills, experience, education, location, preferences, and salary."
        subnav={subnav}
        actions={
          <Link to="/app/career/preferences">
            <Button variant="secondary" size="sm">
              Tune weights
            </Button>
          </Link>
        }
      />
      {isLoading ? (
        <LoadingState />
      ) : (
        <div className="space-y-3">
          {data.map((job) => (
            <Card
              key={job.id}
              className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <Link
                  to={`/app/opportunities/${job.id}`}
                  className="font-display text-base font-semibold hover:text-[var(--emerald)]"
                >
                  {job.title}
                </Link>
                <p className="text-xs text-[var(--ink-secondary)]">
                  {job.companyName} · {job.location}
                </p>
                <p className="mt-1 text-xs text-[var(--ink-muted)]">
                  {job.breakdown?.summary}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <Badge tone="emerald">
                  {job.score != null
                    ? `${Math.round(job.score * 100)} fit`
                    : 'Needs data'}
                </Badge>
                <Link to={`/app/opportunities/${job.id}`}>
                  <Button size="sm">Inspect</Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function JobComparisonPage() {
  const subnav = useOppSubnav();
  const [params] = useSearchParams();
  const idsParam = params.get('ids') || '';
  const { data: allJobs = [] } = useQuery<JobItem[]>({
    queryKey: ['jobs', 'recommended'],
    queryFn: () => api('/jobs/recommended'),
  });
  const [selected, setSelected] = useState<string[]>(() =>
    idsParam.split(',').filter(Boolean).slice(0, 4),
  );
  const compared =
    selected.length > 0
      ? allJobs.filter((j) => selected.includes(j.id))
      : allJobs.slice(0, 3);

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Opportunities', to: '/app/opportunities' },
          { label: 'Compare' },
        ]}
        title="Job Comparison"
        subtitle="Compare compensation, arrangement, and compatibility dimensions side by side."
        subnav={subnav}
      />
      <Card className="space-y-3">
        <p className="text-xs font-semibold uppercase text-[var(--ink-secondary)]">
          Pick up to 4 opportunities to compare
        </p>
        <div className="flex flex-wrap gap-2">
          {allJobs.slice(0, 8).map((j) => {
            const active = selected.includes(j.id);
            return (
              <button
                key={j.id}
                type="button"
                onClick={() =>
                  setSelected((prev) =>
                    prev.includes(j.id)
                      ? prev.filter((x) => x !== j.id)
                      : prev.length < 4
                        ? [...prev, j.id]
                        : prev,
                  )
                }
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${active ? 'bg-[var(--forest)] text-white border-[var(--forest)]' : 'bg-[var(--bg-cream)] border-[var(--border)]'}`}
              >
                {j.title} · {j.companyName}
              </button>
            );
          })}
        </div>
      </Card>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--bg-cream)]">
              <th className="p-3 text-left text-xs font-semibold uppercase text-[var(--ink-muted)]">
                Dimension
              </th>
              {compared.map((j) => (
                <th
                  key={j.id}
                  className="p-3 text-left font-display font-semibold"
                >
                  <Link
                    to={`/app/opportunities/${j.id}`}
                    className="hover:underline"
                  >
                    {j.title}
                  </Link>
                  <div className="text-xs font-normal text-[var(--ink-secondary)]">
                    {j.companyName}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            <tr>
              <td className="p-3 font-medium text-[var(--ink-secondary)]">
                Compatibility
              </td>
              {compared.map((j) => (
                <td
                  key={j.id}
                  className="p-3 font-semibold text-[var(--forest)] tabular-nums"
                >
                  {j.score != null ? `${Math.round(j.score * 100)}` : '—'}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-3 font-medium text-[var(--ink-secondary)]">
                Salary
              </td>
              {compared.map((j) => (
                <td key={j.id} className="p-3 tabular-nums">
                  {j.salaryMin || j.salaryMax
                    ? `${formatCurrency(j.salaryMin, j.currency)} – ${formatCurrency(j.salaryMax, j.currency)}`
                    : 'Unpublished'}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-3 font-medium text-[var(--ink-secondary)]">
                Arrangement
              </td>
              {compared.map((j) => (
                <td key={j.id} className="p-3 capitalize">
                  {j.arrangement || '—'}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-3 font-medium text-[var(--ink-secondary)]">
                Location
              </td>
              {compared.map((j) => (
                <td key={j.id} className="p-3">
                  {j.location || '—'}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-3 font-medium text-[var(--ink-secondary)]">
                Skills
              </td>
              {compared.map((j) => (
                <td key={j.id} className="p-3 text-xs">
                  {j.skills.join(', ') || '—'}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ApplicationPreparationPage() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: job, isLoading } = useQuery<JobItem>({
    queryKey: ['jobs', 'detail', jobId],
    queryFn: () => api(`/jobs/${jobId}`),
    enabled: Boolean(jobId),
  });

  const [notes, setNotes] = useState('');
  const [deadline, setDeadline] = useState('');
  const [nextAction, setNextAction] = useState(
    'Tailor CV and portfolio examples',
  );
  const [status, setStatus] = useState<'interested' | 'preparing' | 'applied'>(
    'preparing',
  );

  const createApplication = useMutation({
    mutationFn: () =>
      api<{ id: string }>('/applications', {
        method: 'POST',
        body: {
          jobId: job?.id || null,
          companyName: job?.companyName || 'Company',
          roleTitle: job?.title || 'Role',
          location: job?.location || '',
          status,
          notes,
          deadline,
          nextAction,
        },
      }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['applications'] });
      toast('Application workspace created');
      navigate(`/app/applications/${res.id}`);
    },
  });

  if (isLoading) return <LoadingState />;
  if (!job)
    return (
      <EmptyState
        title="Opportunity not found"
        description="Select a job first."
      />
    );

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Opportunities', to: '/app/opportunities' },
          { label: job.title, to: `/app/opportunities/${job.id}` },
          { label: 'Prepare Application' },
        ]}
        title={`Prepare: ${job.title}`}
        subtitle={`${job.companyName} · Review compatibility gaps and launch a persistent application record.`}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-base font-semibold">
            Create Application Tracker Record
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Initial stage">
              <Select
                value={status}
                onChange={(e) => setStatus(e.target.value as typeof status)}
              >
                <option value="interested">Interested</option>
                <option value="preparing">Preparing</option>
                <option value="applied">Applied</option>
              </Select>
            </Field>
            <Field label="Target deadline">
              <Input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </Field>
          </div>
          <Field label="Next concrete action">
            <Input
              value={nextAction}
              onChange={(e) => setNextAction(e.target.value)}
            />
          </Field>
          <Field label="Tailoring notes & key stories">
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={5}
              placeholder="Which projects and outcomes best address their requirements?"
            />
          </Field>
          <Button
            onClick={() => createApplication.mutate()}
            loading={createApplication.isPending}
          >
            <CheckCircle2 className="h-4 w-4" /> Save to Applications
          </Button>
        </Card>

        <Card className="lg:col-span-5 space-y-3">
          <h2 className="font-display text-base font-semibold">
            Requirements &amp; Skill Focus
          </h2>
          <p className="text-xs text-[var(--ink-secondary)] whitespace-pre-line">
            {job.requirements || 'No requirements listed.'}
          </p>
          <div className="flex flex-wrap gap-1.5 pt-2">
            {job.skills.map((s) => (
              <Badge key={s} tone="emerald">
                {s}
              </Badge>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
