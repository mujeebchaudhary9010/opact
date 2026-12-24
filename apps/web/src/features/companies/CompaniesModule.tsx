import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bookmark,
  BookmarkCheck,
  Building2,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  GitFork,
  LayoutGrid,
  List,
  Plus,
  Search,
  UserPlus,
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
import type { JobItem } from '../opportunities/OpportunitiesModule';

type Company = {
  id: string;
  name: string;
  industry: string;
  description: string;
  website: string;
  headquarters: string;
  locations: string[];
  size: string;
  logoColor: string;
  founded: string;
  origin: string;
  saved: boolean;
  peopleCount?: number;
  departmentsCount?: number;
  jobsCount?: number;
};

type Person = {
  id: string;
  companyId: string;
  companyName: string;
  departmentId: string | null;
  departmentName: string;
  fullName: string;
  headline: string;
  title: string;
  location: string;
  summary: string;
  skills: string[];
  experience: { title: string; organization: string; note?: string }[];
  education: { school: string; credential?: string }[];
  links: { label: string; url: string }[];
  origin: string;
  savedContactId?: string | null;
  connected?: boolean;
  notes?: { id: string; body: string; createdAt: string }[];
};

type Department = {
  id: string;
  companyId: string;
  name: string;
  summary: string;
  parentId: string | null;
  peopleCount?: number;
};

function useCompaniesRootSubnav() {
  const { pathname } = useLocation();
  return [
    {
      label: 'Overview',
      to: '/app/companies',
      active: pathname === '/app/companies',
    },
    {
      label: 'Company Directory',
      to: '/app/companies/directory',
      active: pathname === '/app/companies/directory',
    },
    {
      label: 'Saved Companies',
      to: '/app/companies/saved',
      active: pathname === '/app/companies/saved',
    },
  ];
}

function useCompanyEntitySubnav(companyId: string) {
  const { pathname } = useLocation();
  return [
    {
      label: 'Overview',
      to: `/app/companies/${companyId}`,
      active: pathname === `/app/companies/${companyId}`,
    },
    {
      label: 'People Directory',
      to: `/app/companies/${companyId}/people`,
      active: pathname === `/app/companies/${companyId}/people`,
    },
    {
      label: 'Departments & Org Chart',
      to: `/app/companies/${companyId}/departments`,
      active: pathname.startsWith(`/app/companies/${companyId}/departments`),
    },
    {
      label: 'Company Jobs',
      to: `/app/companies/${companyId}/jobs`,
      active: pathname === `/app/companies/${companyId}/jobs`,
    },
  ];
}

export function CompaniesOverviewPage() {
  const subnav = useCompaniesRootSubnav();
  const navigate = useNavigate();
  const [quickQ, setQuickQ] = useState('');
  const { data: listData, isLoading } = useQuery<{
    items: Company[];
    total: number;
  }>({
    queryKey: ['companies', 'overview'],
    queryFn: () => api('/companies?pageSize=6'),
  });
  const { data: saved = [] } = useQuery<Company[]>({
    queryKey: ['companies', 'saved'],
    queryFn: () => api('/companies/saved'),
  });

  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Overview', to: '/app' },
          { label: 'Companies' },
        ]}
        title="Company Intelligence"
        subtitle="Explore organizations, map their departments and reporting structures, and connect with relevant professionals."
        subnav={subnav}
        actions={
          <Link to="/app/companies/directory">
            <Button size="sm">Open Directory</Button>
          </Link>
        }
      />

      <Card>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigate(
              `/app/companies/directory?q=${encodeURIComponent(quickQ)}`,
            );
          }}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <Input
            value={quickQ}
            onChange={(e) => setQuickQ(e.target.value)}
            placeholder="Quick search companies by name, industry, or headquarters..."
          />
          <Button type="submit">
            <Search className="h-4 w-4" /> Search Directory
          </Button>
        </form>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Explorable Companies"
          value={listData?.total ?? 0}
          accent="var(--forest)"
          to="/app/companies/directory"
        />
        <StatCard
          label="Saved Companies"
          value={saved.length}
          accent="var(--emerald)"
          to="/app/companies/saved"
        />
        <StatCard
          label="Sample Catalog Notice"
          value="Labeled"
          hint="Fictional sample companies marked clearly"
          accent="var(--amber)"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-3">
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
            <h2 className="font-display text-base font-semibold">
              Saved Companies
            </h2>
            <Link
              to="/app/companies/saved"
              className="text-xs font-semibold text-[var(--emerald)] hover:underline"
            >
              View all →
            </Link>
          </div>
          {saved.length === 0 ? (
            <p className="text-sm text-[var(--ink-secondary)]">
              Bookmark companies in the directory to track them here.
            </p>
          ) : (
            <div className="space-y-2">
              {saved.slice(0, 4).map((c) => (
                <Link
                  key={c.id}
                  to={`/app/companies/${c.id}`}
                  className="flex items-center gap-3 rounded-lg p-2 hover:bg-[var(--bg-cream)]"
                >
                  <Monogram name={c.name} color={c.logoColor} size="sm" />
                  <div>
                    <p className="text-sm font-semibold">{c.name}</p>
                    <p className="text-xs text-[var(--ink-secondary)]">
                      {c.industry} · {c.headquarters}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
            <h2 className="font-display text-base font-semibold">
              Suggested Companies to Explore
            </h2>
            <Link
              to="/app/companies/directory"
              className="text-xs font-semibold text-[var(--emerald)] hover:underline"
            >
              Directory →
            </Link>
          </div>
          <div className="space-y-2">
            {(listData?.items || []).slice(0, 4).map((c) => (
              <Link
                key={c.id}
                to={`/app/companies/${c.id}`}
                className="flex items-center justify-between rounded-lg p-2 hover:bg-[var(--bg-cream)]"
              >
                <div className="flex items-center gap-3">
                  <Monogram name={c.name} color={c.logoColor} size="sm" />
                  <div>
                    <p className="text-sm font-semibold">{c.name}</p>
                    <p className="text-xs text-[var(--ink-secondary)]">
                      {c.industry} · {c.headquarters}
                    </p>
                  </div>
                </div>
                <span className="text-xs text-[var(--ink-muted)]">
                  {c.peopleCount ?? 0} people
                </span>
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

export function CompanyDirectoryPage() {
  const subnav = useCompaniesRootSubnav();
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [industry, setIndustry] = useState('');
  const [location, setLocation] = useState('');
  const [size, setSize] = useState('');
  const [sort, setSort] = useState('name_asc');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    industry: '',
    headquarters: '',
    size: '',
    website: '',
    description: '',
  });

  const qs = new URLSearchParams({
    ...(q ? { q } : {}),
    ...(industry ? { industry } : {}),
    ...(location ? { location } : {}),
    ...(size ? { size } : {}),
    sort,
  }).toString();

  const { data, isLoading } = useQuery<{
    items: Company[];
    total: number;
    facets: { industries: string[]; sizes: string[] };
  }>({
    queryKey: ['companies', 'directory', qs],
    queryFn: () => api(`/companies?${qs}`),
  });

  const createCompany = useMutation({
    mutationFn: () => api('/companies', { method: 'POST', body: form }),
    onSuccess: () => {
      setAddOpen(false);
      setForm({
        name: '',
        industry: '',
        headquarters: '',
        size: '',
        website: '',
        description: '',
      });
      qc.invalidateQueries({ queryKey: ['companies'] });
      toast('Company added to directory');
    },
  });

  const toggleSave = async (c: Company) => {
    await api(`/companies/${c.id}/save`, {
      method: c.saved ? 'DELETE' : 'POST',
    });
    qc.invalidateQueries({ queryKey: ['companies'] });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Companies', to: '/app/companies' },
          { label: 'Directory' },
        ]}
        title="Company Directory"
        subtitle="Filter companies by industry, location, and headcount."
        subnav={subnav}
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setView(view === 'grid' ? 'list' : 'grid')}
            >
              {view === 'grid' ? (
                <List className="h-3.5 w-3.5" />
              ) : (
                <LayoutGrid className="h-3.5 w-3.5" />
              )}
              {view === 'grid' ? 'List view' : 'Card view'}
            </Button>
            <Button size="sm" onClick={() => setAddOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Add company
            </Button>
          </>
        }
      />

      <Card>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search company..."
          />
          <Select
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
          >
            <option value="">All industries</option>
            {(data?.facets.industries || []).map((ind) => (
              <option key={ind} value={ind}>
                {ind}
              </option>
            ))}
          </Select>
          <Input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Filter location..."
          />
          <Select value={size} onChange={(e) => setSize(e.target.value)}>
            <option value="">All sizes</option>
            {(data?.facets.sizes || []).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
          <Select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="name_asc">Name A–Z</option>
            <option value="name_desc">Name Z–A</option>
            <option value="founded_desc">Newest founded</option>
          </Select>
        </div>
      </Card>

      {isLoading ? (
        <LoadingState />
      ) : !data?.items.length ? (
        <EmptyState
          icon={<Building2 className="h-5 w-5" />}
          title="No companies match"
          description="Try broadening your filters or add a company manually."
        />
      ) : (
        <div
          className={
            view === 'grid'
              ? 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3'
              : 'space-y-3'
          }
        >
          {data.items.map((c) => (
            <Card
              key={c.id}
              className="flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <Monogram name={c.name} color={c.logoColor} />
                    <div>
                      <Link
                        to={`/app/companies/${c.id}`}
                        className="font-display text-base font-semibold hover:text-[var(--emerald)]"
                      >
                        {c.name}
                      </Link>
                      <p className="text-xs text-[var(--ink-secondary)]">
                        {c.industry || 'Industry'} ·{' '}
                        {c.headquarters || 'HQ unset'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleSave(c)}
                    className="text-[var(--ink-muted)] hover:text-[var(--emerald)]"
                  >
                    {c.saved ? (
                      <BookmarkCheck className="h-4 w-4 text-[var(--emerald)]" />
                    ) : (
                      <Bookmark className="h-4 w-4" />
                    )}
                  </button>
                </div>
                <p className="text-xs text-[var(--ink-secondary)] line-clamp-2">
                  {c.description}
                </p>
              </div>
              <div className="flex items-center justify-between border-t border-[var(--border)] pt-3 text-xs text-[var(--ink-muted)]">
                <span>
                  {c.peopleCount ?? 0} people · {c.departmentsCount ?? 0} depts
                  · {c.jobsCount ?? 0} jobs
                </span>
                <Link
                  to={`/app/companies/${c.id}`}
                  className="font-semibold text-[var(--emerald)] hover:underline"
                >
                  Explore →
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Company"
      >
        <div className="space-y-3">
          <Field label="Company name">
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Industry">
              <Input
                value={form.industry}
                onChange={(e) => setForm({ ...form, industry: e.target.value })}
              />
            </Field>
            <Field label="Headquarters">
              <Input
                value={form.headquarters}
                onChange={(e) =>
                  setForm({ ...form, headquarters: e.target.value })
                }
              />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Size">
              <Input
                value={form.size}
                onChange={(e) => setForm({ ...form, size: e.target.value })}
                placeholder="50–150"
              />
            </Field>
            <Field label="Website">
              <Input
                value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
              />
            </Field>
          </div>
          <Field label="Description">
            <Textarea
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => createCompany.mutate()}
              loading={createCompany.isPending}
            >
              Save company
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function SavedCompaniesPage() {
  const subnav = useCompaniesRootSubnav();
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery<Company[]>({
    queryKey: ['companies', 'saved'],
    queryFn: () => api('/companies/saved'),
  });

  const unsave = async (id: string) => {
    await api(`/companies/${id}/save`, { method: 'DELETE' });
    qc.invalidateQueries({ queryKey: ['companies'] });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Companies', to: '/app/companies' },
          { label: 'Saved' },
        ]}
        title="Saved Companies"
        subtitle="Organizations you are researching or targeting."
        subnav={subnav}
      />
      {isLoading ? (
        <LoadingState />
      ) : data.length === 0 ? (
        <EmptyState
          icon={<Building2 className="h-5 w-5" />}
          title="No saved companies"
          description="Bookmark organizations from the Company Directory."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {data.map((c) => (
            <Card
              key={c.id}
              className="flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3">
                <Monogram name={c.name} color={c.logoColor} />
                <div>
                  <Link
                    to={`/app/companies/${c.id}`}
                    className="font-display text-base font-semibold hover:text-[var(--emerald)]"
                  >
                    {c.name}
                  </Link>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    {c.industry} · {c.headquarters}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={() => unsave(c.id)}>
                  Remove
                </Button>
                <Link to={`/app/companies/${c.id}`}>
                  <Button size="sm">Open</Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function CompanyProfilePage() {
  const { companyId = '' } = useParams();
  const subnav = useCompanyEntitySubnav(companyId);
  const qc = useQueryClient();
  const { data: company, isLoading } = useQuery<Company>({
    queryKey: ['companies', 'detail', companyId],
    queryFn: () => api(`/companies/${companyId}`),
    enabled: Boolean(companyId),
  });

  if (isLoading) return <LoadingState />;
  if (!company)
    return (
      <EmptyState
        title="Company not found"
        description="Return to directory."
      />
    );

  const toggleSave = async () => {
    await api(`/companies/${company.id}/save`, {
      method: company.saved ? 'DELETE' : 'POST',
    });
    qc.invalidateQueries({ queryKey: ['companies'] });
    toast(company.saved ? 'Removed from saved companies' : 'Company saved');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Companies', to: '/app/companies' },
          { label: 'Directory', to: '/app/companies/directory' },
          { label: company.name },
        ]}
        title={company.name}
        subtitle={`${company.industry || 'Industry'} · Headquarters: ${company.headquarters || 'Unspecified'} · Size: ${company.size || 'Unspecified'}`}
        subnav={subnav}
        actions={
          <Button variant="secondary" size="sm" onClick={toggleSave}>
            {company.saved ? (
              <BookmarkCheck className="h-4 w-4 text-[var(--emerald)]" />
            ) : (
              <Bookmark className="h-4 w-4" />
            )}
            {company.saved ? 'Saved' : 'Save company'}
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8 space-y-4">
          <div className="flex items-center gap-4">
            <Monogram name={company.name} color={company.logoColor} size="lg" />
            <div>
              {company.origin === 'sample' ? (
                <Badge tone="neutral">Sample catalog organization</Badge>
              ) : null}
              <p className="mt-1 text-xs text-[var(--ink-muted)]">
                Founded {company.founded || '—'}
              </p>
            </div>
          </div>
          <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
            {company.description || 'No description provided.'}
          </p>
          <div className="flex flex-wrap gap-2">
            {company.locations.map((loc) => (
              <Badge key={loc} tone="sage">
                {loc}
              </Badge>
            ))}
          </div>
          {company.website ? (
            <a
              href={company.website}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--emerald)] hover:underline"
            >
              {company.website} <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : null}
        </Card>

        <div className="lg:col-span-4 space-y-3">
          <StatCard
            label="Recorded People"
            value={company.peopleCount ?? 0}
            hint="Browse company workforce"
            accent="var(--forest)"
            to={`/app/companies/${company.id}/people`}
          />
          <StatCard
            label="Departments"
            value={company.departmentsCount ?? 0}
            hint="Inspect org structure"
            accent="var(--emerald)"
            to={`/app/companies/${company.id}/departments`}
          />
          <StatCard
            label="Open Roles"
            value={company.jobsCount ?? 0}
            hint="View company opportunities"
            accent="var(--amber)"
            to={`/app/companies/${company.id}/jobs`}
          />
        </div>
      </div>
    </div>
  );
}

export function CompanyPeoplePage() {
  const { companyId = '' } = useParams();
  const subnav = useCompanyEntitySubnav(companyId);
  const [q, setQ] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [location, setLocation] = useState('');
  const [view, setView] = useState<'grid' | 'list'>('grid');

  const { data: company } = useQuery<Company>({
    queryKey: ['companies', 'detail', companyId],
    queryFn: () => api(`/companies/${companyId}`),
  });
  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ['companies', companyId, 'departments'],
    queryFn: () => api(`/companies/${companyId}/departments`),
  });
  const qs = new URLSearchParams({
    ...(q ? { q } : {}),
    ...(departmentId ? { departmentId } : {}),
    ...(location ? { location } : {}),
  }).toString();

  const { data: people = [], isLoading } = useQuery<Person[]>({
    queryKey: ['companies', companyId, 'people', qs],
    queryFn: () => api(`/companies/${companyId}/people?${qs}`),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Companies', to: '/app/companies' },
          {
            label: company?.name || 'Company',
            to: `/app/companies/${companyId}`,
          },
          { label: 'People Directory' },
        ]}
        title={`${company?.name || 'Company'} — People`}
        subtitle="Professionals associated exclusively with this organization."
        subnav={subnav}
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setView(view === 'grid' ? 'list' : 'grid')}
          >
            {view === 'grid' ? (
              <List className="h-3.5 w-3.5" />
            ) : (
              <LayoutGrid className="h-3.5 w-3.5" />
            )}
            {view === 'grid' ? 'List view' : 'Card view'}
          </Button>
        }
      />

      <Card>
        <div className="grid gap-3 sm:grid-cols-3">
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search person, title, skill..."
          />
          <Select
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
          >
            <option value="">All departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </Select>
          <Input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Filter location..."
          />
        </div>
      </Card>

      {isLoading ? (
        <LoadingState />
      ) : people.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="No people found"
          description="No recorded profiles match these filters."
        />
      ) : (
        <div
          className={
            view === 'grid'
              ? 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3'
              : 'space-y-3'
          }
        >
          {people.map((person) => (
            <Card key={person.id} className="space-y-3">
              <div className="flex items-center gap-3">
                <Monogram name={person.fullName} color="#26745C" />
                <div>
                  <Link
                    to={`/app/people/${person.id}`}
                    className="font-display text-base font-semibold hover:text-[var(--emerald)]"
                  >
                    {person.fullName}
                  </Link>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    {person.title}
                  </p>
                </div>
              </div>
              <p className="text-xs text-[var(--ink-muted)]">
                {person.departmentName || 'General'} · {person.location}
              </p>
              <div className="flex flex-wrap gap-1">
                {person.skills.slice(0, 3).map((s) => (
                  <Badge key={s} tone="neutral">
                    {s}
                  </Badge>
                ))}
              </div>
              <Link
                to={`/app/people/${person.id}`}
                className="block text-xs font-semibold text-[var(--emerald)] hover:underline"
              >
                Open profile →
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function CompanyDepartmentsPage() {
  const { companyId = '' } = useParams();
  const subnav = useCompanyEntitySubnav(companyId);
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const { data, isLoading } = useQuery<{
    company: Company;
    departments: Department[];
    people: Person[];
    relationships: {
      id: string;
      personId: string;
      managerId: string | null;
      verification: string;
      note: string;
    }[];
  }>({
    queryKey: ['companies', companyId, 'org'],
    queryFn: () => api(`/companies/${companyId}/org`),
  });

  if (isLoading) return <LoadingState />;
  if (!data)
    return (
      <EmptyState
        title="Organization structure unavailable"
        description="Company not found."
      />
    );

  const isExpanded = (id: string) => expanded[id] !== false;
  const toggleDept = (id: string) =>
    setExpanded((prev) => ({ ...prev, [id]: !isExpanded(id) }));
  const q = search.trim().toLowerCase();

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Companies', to: '/app/companies' },
          { label: data.company.name, to: `/app/companies/${companyId}` },
          { label: 'Departments & Org Chart' },
        ]}
        title={`${data.company.name} — Organizational Structure`}
        subtitle="Expand departments and explore reporting relationships. Sample reporting lines are explicitly marked as illustrated."
        subnav={subnav}
      />

      <Card className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search inside org structure by person, title, or department..."
          className="sm:max-w-md"
        />
        <div className="flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
          <GitFork className="h-4 w-4 text-[var(--forest)]" />
          <span>
            {data.departments.length} departments · {data.people.length} people
          </span>
        </div>
      </Card>

      <div className="space-y-4">
        {data.departments.map((dept) => {
          const members = data.people.filter(
            (p) =>
              p.departmentId === dept.id &&
              (!q ||
                `${p.fullName} ${p.title} ${dept.name}`
                  .toLowerCase()
                  .includes(q)),
          );
          if (q && members.length === 0 && !dept.name.toLowerCase().includes(q))
            return null;
          const open = isExpanded(dept.id);

          return (
            <Card key={dept.id} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => toggleDept(dept.id)}
                  className="flex items-center gap-2 text-left"
                >
                  {open ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                  <div>
                    <h3 className="font-display text-base font-semibold">
                      {dept.name}
                    </h3>
                    <p className="text-xs text-[var(--ink-secondary)]">
                      {dept.summary}
                    </p>
                  </div>
                </button>
                <div className="flex items-center gap-2">
                  <Badge tone="sage">{members.length} members</Badge>
                  <Link
                    to={`/app/companies/${companyId}/departments/${dept.id}`}
                  >
                    <Button variant="secondary" size="sm">
                      Department details
                    </Button>
                  </Link>
                </div>
              </div>

              {open ? (
                <div className="grid gap-3 border-t border-[var(--border)] pt-3 sm:grid-cols-2 lg:grid-cols-3">
                  {members.map((person) => {
                    const rel = data.relationships.find(
                      (r) => r.personId === person.id,
                    );
                    const manager = rel?.managerId
                      ? data.people.find((p) => p.id === rel.managerId)
                      : null;
                    return (
                      <Link
                        key={person.id}
                        to={`/app/people/${person.id}`}
                        className="rounded-xl border border-[var(--border)] bg-[var(--bg-cream)]/45 p-3 hover:border-[var(--emerald)] transition-colors"
                      >
                        <div className="flex items-center gap-2.5">
                          <Monogram
                            name={person.fullName}
                            size="sm"
                            color="#26745C"
                          />
                          <div>
                            <p className="text-sm font-semibold">
                              {person.fullName}
                            </p>
                            <p className="text-xs text-[var(--ink-secondary)]">
                              {person.title}
                            </p>
                          </div>
                        </div>
                        {manager ? (
                          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
                            <span>Reports to {manager.fullName}</span>
                            <Badge
                              tone={
                                rel?.verification === 'verified'
                                  ? 'emerald'
                                  : 'amber'
                              }
                            >
                              {rel?.verification || 'inferred'}
                            </Badge>
                          </div>
                        ) : null}
                      </Link>
                    );
                  })}
                </div>
              ) : null}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export function DepartmentDetailsPage() {
  const { companyId = '', departmentId = '' } = useParams();
  const { data, isLoading } = useQuery<{
    id: string;
    companyName: string;
    name: string;
    summary: string;
    people: Person[];
  }>({
    queryKey: ['companies', companyId, 'department', departmentId],
    queryFn: () => api(`/companies/${companyId}/departments/${departmentId}`),
  });

  if (isLoading) return <LoadingState />;
  if (!data)
    return (
      <EmptyState
        title="Department not found"
        description="Return to company departments."
      />
    );

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Companies', to: '/app/companies' },
          { label: data.companyName, to: `/app/companies/${companyId}` },
          {
            label: 'Departments',
            to: `/app/companies/${companyId}/departments`,
          },
          { label: data.name },
        ]}
        title={data.name}
        subtitle={data.summary || `Department within ${data.companyName}`}
        actions={
          <Link
            to={`/app/companies/${companyId}/departments/${departmentId}/people`}
          >
            <Button size="sm">
              View Department People ({data.people.length})
            </Button>
          </Link>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.people.map((person) => (
          <Card key={person.id} className="space-y-2">
            <div className="flex items-center gap-3">
              <Monogram name={person.fullName} size="sm" />
              <div>
                <Link
                  to={`/app/people/${person.id}`}
                  className="font-semibold text-sm hover:text-[var(--emerald)]"
                >
                  {person.fullName}
                </Link>
                <p className="text-xs text-[var(--ink-secondary)]">
                  {person.title}
                </p>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function DepartmentPeoplePage() {
  const { companyId = '', departmentId = '' } = useParams();
  const { data, isLoading } = useQuery<{
    companyName: string;
    name: string;
    people: Person[];
  }>({
    queryKey: ['companies', companyId, 'department', departmentId],
    queryFn: () => api(`/companies/${companyId}/departments/${departmentId}`),
  });

  if (isLoading) return <LoadingState />;
  if (!data)
    return (
      <EmptyState
        title="Department not found"
        description="Return to company departments."
      />
    );

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: data.companyName, to: `/app/companies/${companyId}` },
          {
            label: data.name,
            to: `/app/companies/${companyId}/departments/${departmentId}`,
          },
          { label: 'People' },
        ]}
        title={`${data.name} — Members`}
        subtitle={`Professionals belonging to ${data.name} at ${data.companyName}.`}
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.people.map((person) => (
          <Card key={person.id} className="space-y-2">
            <Link
              to={`/app/people/${person.id}`}
              className="font-display text-base font-semibold hover:text-[var(--emerald)]"
            >
              {person.fullName}
            </Link>
            <p className="text-xs text-[var(--ink-secondary)]">
              {person.title} · {person.location}
            </p>
            <div className="flex flex-wrap gap-1">
              {person.skills.map((s) => (
                <Badge key={s} tone="neutral">
                  {s}
                </Badge>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function CompanyJobsPage() {
  const { companyId = '' } = useParams();
  const subnav = useCompanyEntitySubnav(companyId);
  const { data: company } = useQuery<Company>({
    queryKey: ['companies', 'detail', companyId],
    queryFn: () => api(`/companies/${companyId}`),
  });
  const { data: jobs = [], isLoading } = useQuery<JobItem[]>({
    queryKey: ['companies', companyId, 'jobs'],
    queryFn: () => api(`/companies/${companyId}/jobs`),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Companies', to: '/app/companies' },
          {
            label: company?.name || 'Company',
            to: `/app/companies/${companyId}`,
          },
          { label: 'Jobs' },
        ]}
        title={`${company?.name || 'Company'} — Open Roles`}
        subtitle="Opportunities associated exclusively with this organization."
        subnav={subnav}
      />
      {isLoading ? (
        <LoadingState />
      ) : jobs.length === 0 ? (
        <EmptyState
          title="No roles listed for this company"
          description="Check Opportunity Discovery for other roles."
        />
      ) : (
        <div className="space-y-3">
          {jobs.map((job) => (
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
                  {job.location} · {job.arrangement} · {job.level}
                </p>
              </div>
              <Link to={`/app/opportunities/${job.id}`}>
                <Button size="sm">View role</Button>
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function PersonProfilePage() {
  const { personId = '' } = useParams();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [noteBody, setNoteBody] = useState('');
  const [followUpOpen, setFollowUpOpen] = useState(false);
  const [dueOn, setDueOn] = useState('');
  const [followUpNote, setFollowUpNote] = useState('');
  const [requestSent, setRequestSent] = useState(false);

  const { data: person, isLoading } = useQuery<Person>({
    queryKey: ['people', 'detail', personId],
    queryFn: () => api(`/people/${personId}`),
    enabled: Boolean(personId),
  });

  if (isLoading) return <LoadingState />;
  if (!person)
    return (
      <EmptyState
        title="Profile not found"
        description="This person is not in your workspace."
      />
    );

  const saveAsContact = async () => {
    const res = await api<{ id: string }>(
      '/relationships/contacts/from-person',
      {
        method: 'POST',
        body: { personId: person.id },
      },
    );
    qc.invalidateQueries({ queryKey: ['people', 'detail', personId] });
    toast('Saved to Relationship Manager');
    return res.id;
  };

  const addToNetwork = async () => {
    if (person.id.startsWith('user:')) {
      await api('/network/requests', {
        method: 'POST',
        body: {
          toUserId: person.id.slice(5),
          note: 'Hi! I would like to connect with you on OPACT.',
        },
      });
      setRequestSent(true);
      qc.invalidateQueries({ queryKey: ['network'] });
      toast('Connection request sent', `Request sent to ${person.fullName}.`);
      return;
    }
    await api('/network/connections', {
      method: 'POST',
      body: { personId: person.id },
    });
    qc.invalidateQueries({ queryKey: ['people', 'detail', personId] });
    qc.invalidateQueries({ queryKey: ['network'] });
    toast('Added to your Network');
  };

  const addNote = async () => {
    if (!noteBody.trim()) return;
    await api(`/people/${person.id}/notes`, {
      method: 'POST',
      body: { body: noteBody },
    });
    setNoteBody('');
    qc.invalidateQueries({ queryKey: ['people', 'detail', personId] });
    toast('Note saved');
  };

  const scheduleFollowUp = async () => {
    const contactId = person.savedContactId || (await saveAsContact());
    await api('/relationships/follow-ups', {
      method: 'POST',
      body: { contactId, dueOn, note: followUpNote },
    });
    setFollowUpOpen(false);
    setFollowUpNote('');
    toast('Follow-up scheduled');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Companies', to: '/app/companies' },
          {
            label: person.companyName,
            to: `/app/companies/${person.companyId}`,
          },
          { label: 'People', to: `/app/companies/${person.companyId}/people` },
          { label: person.fullName },
        ]}
        title={person.fullName}
        subtitle={`${person.title} at ${person.companyName} · ${person.location}`}
        actions={
          <>
            {person.savedContactId ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  navigate(
                    `/app/relationships/contacts/${person.savedContactId}`,
                  )
                }
              >
                Open Contact Card
              </Button>
            ) : (
              <Button variant="secondary" size="sm" onClick={saveAsContact}>
                Save Contact
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              disabled={person.connected || requestSent}
              onClick={addToNetwork}
            >
              <UserPlus className="h-3.5 w-3.5" />
              {person.connected
                ? 'In Network'
                : requestSent
                  ? 'Request Sent'
                  : person.origin === 'member'
                    ? 'Send Request'
                    : 'Add to Network'}
            </Button>
            <Button size="sm" onClick={() => setFollowUpOpen(true)}>
              Schedule Follow-up
            </Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-6">
          <Card className="space-y-4">
            <div className="flex items-center gap-4">
              <Monogram name={person.fullName} size="lg" color="#26745C" />
              <div>
                {person.origin === 'member' ? (
                  <Badge tone="indigo">OPACT Member</Badge>
                ) : person.origin === 'sample' ? (
                  <Badge tone="neutral">Sample catalog profile</Badge>
                ) : null}
                <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                  {person.headline}
                </p>
                <p className="text-xs text-[var(--ink-muted)]">
                  Department: {person.departmentName || 'General'}
                </p>
              </div>
            </div>
            <p className="text-sm text-[var(--ink-secondary)]">
              {person.summary || 'No summary recorded.'}
            </p>

            <div>
              <h2 className="font-display text-sm font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                Skills
              </h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {person.skills.map((s) => (
                  <Badge key={s} tone="emerald">
                    {s}
                  </Badge>
                ))}
              </div>
            </div>

            {person.experience.length ? (
              <div>
                <h2 className="font-display text-sm font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                  Experience
                </h2>
                <ul className="mt-2 space-y-2 text-sm">
                  {person.experience.map((exp) => (
                    <li
                      key={`${exp.title}-${exp.organization}`}
                      className="rounded-lg bg-[var(--bg-cream)]/50 p-2.5"
                    >
                      <p className="font-medium">
                        {exp.title} · {exp.organization}
                      </p>
                      {exp.note ? (
                        <p className="text-xs text-[var(--ink-muted)]">
                          {exp.note}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </Card>
        </div>

        <Card className="lg:col-span-4 space-y-4">
          <h2 className="font-display text-base font-semibold">
            Personal Notes
          </h2>
          <Textarea
            value={noteBody}
            onChange={(e) => setNoteBody(e.target.value)}
            placeholder="Write context or conversation prep..."
          />
          <Button size="sm" disabled={!noteBody.trim()} onClick={addNote}>
            Save Note
          </Button>
          <div className="space-y-2 border-t border-[var(--border)] pt-3">
            {(person.notes || []).length === 0 ? (
              <p className="text-xs text-[var(--ink-muted)]">
                No notes for this person yet.
              </p>
            ) : (
              person.notes?.map((n) => (
                <div
                  key={n.id}
                  className="rounded-lg bg-[var(--bg-cream)]/50 p-2.5 text-xs"
                >
                  <p>{n.body}</p>
                  <p className="mt-1 text-[10px] text-[var(--ink-muted)]">
                    {formatDate(n.createdAt)}
                  </p>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      <Modal
        open={followUpOpen}
        onClose={() => setFollowUpOpen(false)}
        title={`Schedule Follow-up with ${person.fullName}`}
      >
        <div className="space-y-3">
          <Field label="Due date">
            <Input
              type="date"
              value={dueOn}
              onChange={(e) => setDueOn(e.target.value)}
            />
          </Field>
          <Field label="Follow-up note">
            <Textarea
              value={followUpNote}
              onChange={(e) => setFollowUpNote(e.target.value)}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setFollowUpOpen(false)}>
              Cancel
            </Button>
            <Button disabled={!dueOn} onClick={scheduleFollowUp}>
              Schedule
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
