import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowUp,
  Award,
  Briefcase,
  Check,
  FileUp,
  FolderGit2,
  GraduationCap,
  Plus,
  Sliders,
  Sparkles,
  Target,
  Trash2,
  User,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Field,
  Input,
  LoadingState,
  Modal,
  PageHeader,
  ProgressRing,
  Select,
  Textarea,
} from '../../components/ui';
import { toast } from '../../components/ui/toast';
import { ApiError, api } from '../../lib/api';
import { useInvalidateSession, useSession } from '../../lib/auth';

function useCareerSubnav() {
  const { pathname } = useLocation();
  return [
    {
      label: 'Overview',
      to: '/app/career',
      active: pathname === '/app/career',
    },
    {
      label: 'Profile & CV',
      to: '/app/career/profile',
      active: pathname === '/app/career/profile',
    },
    {
      label: 'Experience',
      to: '/app/career/experience',
      active: pathname === '/app/career/experience',
    },
    {
      label: 'Education',
      to: '/app/career/education',
      active: pathname === '/app/career/education',
    },
    {
      label: 'Skills',
      to: '/app/career/skills',
      active: pathname === '/app/career/skills',
    },
    {
      label: 'Certifications',
      to: '/app/career/certifications',
      active: pathname === '/app/career/certifications',
    },
    {
      label: 'Projects',
      to: '/app/career/projects',
      active: pathname === '/app/career/projects',
    },
    {
      label: 'Preferences',
      to: '/app/career/preferences',
      active: pathname === '/app/career/preferences',
    },
    {
      label: 'Goals',
      to: '/app/career/goals',
      active: pathname === '/app/career/goals',
    },
  ];
}

export function CareerOverviewPage() {
  const subnav = useCareerSubnav();
  const { data: session } = useSession();
  const { data: exps } = useQuery<
    { id: string; title: string; organization: string }[]
  >({
    queryKey: ['career', 'experiences'],
    queryFn: () => api('/career/experiences'),
  });
  const { data: edu } = useQuery<{ id: string; school: string }[]>({
    queryKey: ['career', 'education'],
    queryFn: () => api('/career/education'),
  });
  const { data: skills } = useQuery<
    { id: string; name: string; level: number }[]
  >({
    queryKey: ['career', 'skills'],
    queryFn: () => api('/career/skills'),
  });
  const { data: certs } = useQuery<{ id: string; name: string }[]>({
    queryKey: ['career', 'certifications'],
    queryFn: () => api('/career/certifications'),
  });
  const { data: projects } = useQuery<{ id: string; name: string }[]>({
    queryKey: ['career', 'projects'],
    queryFn: () => api('/career/projects'),
  });
  const { data: goals } = useQuery<
    { id: string; title: string; status: string }[]
  >({
    queryKey: ['career', 'goals'],
    queryFn: () => api('/career/goals'),
  });

  const p = session?.profile;
  const completed = [
    Boolean(p?.headline),
    Boolean(p?.location),
    Boolean(p?.summary),
    (exps?.length ?? 0) > 0,
    (edu?.length ?? 0) > 0,
    (skills?.length ?? 0) >= 3,
    (goals?.length ?? 0) > 0,
  ].filter(Boolean).length;
  const pct = Math.round((completed / 7) * 100);

  const sections = [
    {
      label: 'Professional Profile & CV',
      count: p?.headline ? 'Configured' : 'Needs headline',
      to: '/app/career/profile',
      icon: User,
    },
    {
      label: 'Experience',
      count: `${exps?.length ?? 0} entries`,
      to: '/app/career/experience',
      icon: Briefcase,
    },
    {
      label: 'Education',
      count: `${edu?.length ?? 0} entries`,
      to: '/app/career/education',
      icon: GraduationCap,
    },
    {
      label: 'Skills',
      count: `${skills?.length ?? 0} tracked`,
      to: '/app/career/skills',
      icon: Check,
    },
    {
      label: 'Certifications',
      count: `${certs?.length ?? 0} records`,
      to: '/app/career/certifications',
      icon: Award,
    },
    {
      label: 'Projects',
      count: `${projects?.length ?? 0} projects`,
      to: '/app/career/projects',
      icon: FolderGit2,
    },
    {
      label: 'Career Preferences & Scoring Weights',
      count: 'Customize matching',
      to: '/app/career/preferences',
      icon: Sliders,
    },
    {
      label: 'Career Goals',
      count: `${goals?.length ?? 0} goals`,
      to: '/app/career/goals',
      icon: Target,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Overview', to: '/app' },
          { label: 'My Career' },
        ]}
        title="My Career"
        subtitle="Maintain your verified professional record, preferences, and career goals."
        subnav={subnav}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5 flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <Badge tone="emerald">{p?.identityType || 'Member'}</Badge>
              <h2 className="mt-2 font-display text-xl font-semibold">
                {p?.fullName || 'Your Profile'}
              </h2>
              <p className="text-sm text-[var(--ink-secondary)]">
                {p?.headline || 'Add a professional headline'}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">
                {p?.location || 'Location unspecified'}
              </p>
            </div>
            <ProgressRing value={pct} size={72} />
          </div>
          <p className="text-sm text-[var(--ink-secondary)]">
            {p?.summary ||
              'Write a concise summary of your practice and focus in Profile & CV.'}
          </p>
          <div className="flex gap-2">
            <Link to="/app/career/profile">
              <Button size="sm">Edit Profile</Button>
            </Link>
            <Link to="/app/career/preferences">
              <Button variant="secondary" size="sm">
                Scoring Weights
              </Button>
            </Link>
          </div>
        </Card>

        <div className="lg:col-span-7 grid gap-3 sm:grid-cols-2">
          {sections.map((sec) => {
            const Icon = sec.icon;
            return (
              <Link key={sec.to} to={sec.to}>
                <Card className="h-full hover:border-[var(--emerald)] transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--bg-cream)] text-[var(--forest)]">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[var(--ink-primary)]">
                        {sec.label}
                      </p>
                      <p className="text-xs text-[var(--ink-secondary)]">
                        {sec.count}
                      </p>
                    </div>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function CareerProfilePage() {
  const subnav = useCareerSubnav();
  const { data: session } = useSession();
  const invalidate = useInvalidateSession();
  const qc = useQueryClient();

  const [fullName, setFullName] = useState('');
  const [headline, setHeadline] = useState('');
  const [location, setLocation] = useState('');
  const [summary, setSummary] = useState('');
  const [identityType, setIdentityType] = useState('seeker');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [openToWork, setOpenToWork] = useState(true);

  const [cvFile, setCvFile] = useState<File | null>(null);
  const [cvText, setCvText] = useState('');
  const [refreshProfile, setRefreshProfile] = useState(true);
  const [cvError, setCvError] = useState('');
  const [extractingAll, setExtractingAll] = useState(false);
  const [autoSummary, setAutoSummary] = useState<{
    method: 'ai' | 'parser';
    extractedCounts?: {
      skills: number;
      experiences: number;
      education: number;
      projects: number;
      certifications: number;
    };
    added: {
      profileUpdated: boolean;
      skillsAdded: number;
      experiencesAdded: number;
      educationAdded: number;
      projectsAdded: number;
      certificationsAdded: number;
    };
  } | null>(null);
  const [preview, setPreview] = useState<{
    fileId: string | null;
    hints: {
      possibleName: string;
      possibleHeadline: string;
      skills: string[];
      excerpt: string;
    };
  } | null>(null);

  useEffect(() => {
    if (!session?.profile) return;
    setFullName(session.profile.fullName);
    setHeadline(session.profile.headline);
    setLocation(session.profile.location);
    setSummary(session.profile.summary);
    setIdentityType(session.profile.identityType || 'seeker');
    setPhone(session.profile.phone);
    setWebsite(session.profile.website);
    setOpenToWork(session.profile.openToWork);
  }, [session?.profile]);

  const saveMutation = useMutation({
    mutationFn: () =>
      api('/career/profile', {
        method: 'PATCH',
        body: {
          fullName,
          headline,
          location,
          summary,
          identityType,
          phone,
          website,
          openToWork,
        },
      }),
    onSuccess: async () => {
      await invalidate();
      toast('Profile saved', 'Your professional identity was updated.');
    },
    onError: (err) =>
      toast(
        'Save failed',
        err instanceof ApiError ? err.message : 'Check fields.',
        'error',
      ),
  });

  const previewCv = async () => {
    try {
      const form = new FormData();
      if (cvFile) form.append('file', cvFile);
      if (cvText.trim()) form.append('text', cvText.trim());
      const res = await api<typeof preview>('/career/cv/preview', {
        method: 'POST',
        body: form,
      });
      setPreview(res);
    } catch (err) {
      toast(
        'CV extraction error',
        err instanceof ApiError ? err.message : 'Unable to parse CV.',
        'error',
      );
    }
  };

  const autoExtractAndSave = async () => {
    setCvError('');
    if (!cvFile && !cvText.trim()) {
      setCvError('Please upload a CV file or paste your CV text first.');
      toast('Add a CV first', 'Upload a file or paste CV text.', 'error');
      return;
    }
    setExtractingAll(true);
    try {
      const form = new FormData();
      if (cvFile) form.append('file', cvFile);
      if (cvText.trim()) form.append('text', cvText.trim());
      form.append('refreshProfile', String(refreshProfile));
      const res = await api<NonNullable<typeof autoSummary>>(
        '/career/cv/extract-and-save',
        { method: 'POST', body: form },
      );
      setAutoSummary(res);
      setPreview(null);
      await invalidate();
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['career'] }),
        qc.invalidateQueries({ queryKey: ['session'] }),
      ]);
      toast(
        'CV extracted & saved',
        `Added ${res.added.skillsAdded} skills, ${res.added.experiencesAdded} experiences, ${res.added.educationAdded} education, ${res.added.projectsAdded} projects.`,
      );
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Unable to extract CV.';
      setCvError(msg);
      toast('Auto-extract failed', msg, 'error');
    } finally {
      setExtractingAll(false);
    }
  };

  const applyCv = async () => {
    if (!preview) return;
    const res = await api<{ skillsAdded: number }>('/career/cv/apply', {
      method: 'POST',
      body: {
        fullName: !fullName ? preview.hints.possibleName : undefined,
        headline: !headline ? preview.hints.possibleHeadline : undefined,
        skills: preview.hints.skills,
        fileId: preview.fileId,
      },
    });
    await invalidate();
    await qc.invalidateQueries({ queryKey: ['career', 'skills'] });
    toast('CV suggestions applied', `${res.skillsAdded} new skills added.`);
    setPreview(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'My Career', to: '/app/career' },
          { label: 'Profile & CV' },
        ]}
        title="Professional Profile"
        subtitle="Your core headline, narrative summary, contact metadata, and CV review."
        subnav={subnav}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-base font-semibold">
            Identity &amp; Summary
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name">
              <Input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </Field>
            <Field label="Identity stage">
              <Select
                value={identityType}
                onChange={(e) => setIdentityType(e.target.value)}
              >
                <option value="student">University Student</option>
                <option value="graduate">Recent Graduate</option>
                <option value="seeker">Job Seeker</option>
                <option value="employed">Employed Professional</option>
                <option value="explorer">Career Explorer</option>
              </Select>
            </Field>
          </div>
          <Field label="Headline">
            <Input
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Location">
              <Input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </Field>
            <Field label="Website / Portfolio">
              <Input
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://..."
              />
            </Field>
          </div>
          <Field label="Phone">
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
          </Field>
          <Field label="Professional summary">
            <Textarea
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              rows={4}
            />
          </Field>
          <label className="flex items-center gap-2 text-sm text-[var(--ink-primary)] cursor-pointer">
            <input
              type="checkbox"
              checked={openToWork}
              onChange={(e) => setOpenToWork(e.target.checked)}
              className="h-4 w-4 accent-[var(--forest)]"
            />
            Actively open to new opportunities
          </label>
          <Button
            onClick={() => saveMutation.mutate()}
            loading={saveMutation.isPending}
          >
            Save Profile
          </Button>
        </Card>

        <Card className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold">
              CV Upload &amp; AI Extraction
            </h2>
            <Badge tone="indigo">Auto-Fill Profile</Badge>
          </div>
          <p className="text-xs text-[var(--ink-secondary)]">
            Upload a PDF, DOCX, Markdown, or text CV. Auto-Extract automatically
            populates your contact info, skills, experiences, education,
            projects, and certifications.
          </p>
          {cvError ? <ErrorBanner message={cvError} /> : null}
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-cream)] px-3 py-2 text-xs font-medium hover:bg-[var(--bg-surface)]">
            <FileUp className="h-4 w-4 text-[var(--forest)]" />
            <span>{cvFile ? cvFile.name : 'Select CV file'}</span>
            <input
              type="file"
              accept=".pdf,.txt,.md,.docx"
              className="hidden"
              onChange={(e) => {
                setCvFile(e.target.files?.[0] || null);
                setCvError('');
              }}
            />
          </label>
          <Field label="Or paste CV text">
            <Textarea
              value={cvText}
              onChange={(e) => {
                setCvText(e.target.value);
                setCvError('');
              }}
              placeholder="Paste CV content..."
            />
          </Field>
          <label className="flex items-center gap-2 text-xs text-[var(--ink-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={refreshProfile}
              onChange={(e) => setRefreshProfile(e.target.checked)}
              className="h-3.5 w-3.5 accent-[var(--forest)]"
            />
            Update headline, summary &amp; contact details from this CV
          </label>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              loading={extractingAll}
              onClick={autoExtractAndSave}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Auto-Extract &amp; Save Full Profile
            </Button>
            <Button variant="secondary" size="sm" onClick={previewCv}>
              Preview Only
            </Button>
          </div>
          {autoSummary ? (
            <div className="rounded-xl border border-[var(--emerald)]/30 bg-[var(--sage-soft)] p-3.5 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-[var(--forest)]">
                  Profile extraction complete
                </p>
                <Badge tone="emerald">
                  {autoSummary.method === 'ai'
                    ? 'AI Extraction'
                    : 'Smart Parser'}
                </Badge>
              </div>
              <p className="text-[var(--ink-secondary)]">
                New added: Skills +{autoSummary.added.skillsAdded} · Experience
                +{autoSummary.added.experiencesAdded} · Education +
                {autoSummary.added.educationAdded} · Projects +
                {autoSummary.added.projectsAdded} · Certifications +
                {autoSummary.added.certificationsAdded}
              </p>
              {autoSummary.extractedCounts ? (
                <p className="text-[11px] text-[var(--ink-secondary)]">
                  Detected in document: {autoSummary.extractedCounts.skills}{' '}
                  skills, {autoSummary.extractedCounts.experiences} roles,{' '}
                  {autoSummary.extractedCounts.education} education,{' '}
                  {autoSummary.extractedCounts.projects} projects. Duplicate
                  entries are skipped automatically.
                </p>
              ) : null}
              <p className="text-[11px] text-[var(--ink-muted)]">
                You can also add or edit any item manually in the Experiences,
                Education, Skills, and Projects tabs.
              </p>
            </div>
          ) : null}
          {preview ? (
            <div className="rounded-xl border border-[var(--sage)] bg-[var(--sage-soft)]/50 p-3.5 space-y-2 text-xs">
              <p className="font-semibold text-[var(--forest)]">
                Review extracted hints
              </p>
              <p>Name: {preview.hints.possibleName || '—'}</p>
              <p>Headline: {preview.hints.possibleHeadline || '—'}</p>
              <p>
                Skills: {preview.hints.skills.join(', ') || 'None detected'}
              </p>
              <Button size="sm" onClick={applyCv}>
                Apply non-empty suggestions
              </Button>
            </div>
          ) : null}
        </Card>
      </div>
    </div>
  );
}

export function CareerExperiencePage() {
  const subnav = useCareerSubnav();
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery<
    {
      id: string;
      title: string;
      organization: string;
      location: string;
      startDate: string;
      endDate: string;
      current: boolean;
      description: string;
    }[]
  >({
    queryKey: ['career', 'experiences'],
    queryFn: () => api('/career/experiences'),
  });

  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '',
    organization: '',
    location: '',
    startDate: '',
    endDate: '',
    current: false,
    description: '',
  });

  const openNew = () => {
    setEditingId(null);
    setForm({
      title: '',
      organization: '',
      location: '',
      startDate: '',
      endDate: '',
      current: false,
      description: '',
    });
    setOpen(true);
  };

  const openEdit = (item: (typeof data)[number]) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      organization: item.organization,
      location: item.location,
      startDate: item.startDate,
      endDate: item.endDate,
      current: item.current,
      description: item.description,
    });
    setOpen(true);
  };

  const save = useMutation({
    mutationFn: () =>
      editingId
        ? api(`/career/experiences/${editingId}`, {
            method: 'PATCH',
            body: form,
          })
        : api('/career/experiences', { method: 'POST', body: form }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['career', 'experiences'] });
      setOpen(false);
      toast('Experience saved');
    },
    onError: (err) =>
      toast(
        'Error',
        err instanceof ApiError ? err.message : 'Check fields',
        'error',
      ),
  });

  const remove = async (id: string) => {
    await api(`/career/experiences/${id}`, { method: 'DELETE' });
    qc.invalidateQueries({ queryKey: ['career', 'experiences'] });
    toast('Experience deleted');
  };

  const move = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= data.length) return;
    const ids = data.map((d) => d.id);
    [ids[idx], ids[target]] = [ids[target], ids[idx]];
    await api('/career/experiences/reorder', { method: 'POST', body: { ids } });
    qc.invalidateQueries({ queryKey: ['career', 'experiences'] });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'My Career', to: '/app/career' },
          { label: 'Experience' },
        ]}
        title="Experience"
        subtitle="Dated roles are used to estimate years of practice in job compatibility scoring."
        subnav={subnav}
        actions={
          <Button size="sm" onClick={openNew}>
            <Plus className="h-4 w-4" /> Add experience
          </Button>
        }
      />

      {isLoading ? (
        <LoadingState />
      ) : data.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-5 w-5" />}
          title="No experience records yet"
          description="Add your roles, internships, or independent practice."
          action={<Button onClick={openNew}>Add first role</Button>}
        />
      ) : (
        <div className="space-y-3">
          {data.map((item, idx) => (
            <Card
              key={item.id}
              className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
            >
              <div>
                <h3 className="font-display text-base font-semibold">
                  {item.title}
                </h3>
                <p className="text-sm text-[var(--ink-secondary)]">
                  {item.organization}{' '}
                  {item.location ? `· ${item.location}` : ''}
                </p>
                <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                  {item.startDate || 'Start unset'} —{' '}
                  {item.current ? 'Present' : item.endDate || 'End unset'}
                </p>
                {item.description ? (
                  <p className="mt-2 text-sm text-[var(--ink-secondary)] whitespace-pre-line">
                    {item.description}
                  </p>
                ) : null}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={idx === 0}
                  onClick={() => move(idx, -1)}
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={idx === data.length - 1}
                  onClick={() => move(idx, 1)}
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => openEdit(item)}
                >
                  Edit
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => remove(item.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editingId ? 'Edit Experience' : 'Add Experience'}
      >
        <div className="space-y-4">
          <Field label="Title">
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Product Engineer"
            />
          </Field>
          <Field label="Organization">
            <Input
              value={form.organization}
              onChange={(e) =>
                setForm({ ...form, organization: e.target.value })
              }
            />
          </Field>
          <Field label="Location">
            <Input
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Start date (YYYY-MM)">
              <Input
                value={form.startDate}
                onChange={(e) =>
                  setForm({ ...form, startDate: e.target.value })
                }
                placeholder="2022-03"
              />
            </Field>
            <Field label="End date (YYYY-MM)">
              <Input
                value={form.endDate}
                disabled={form.current}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                placeholder="2025-06"
              />
            </Field>
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={form.current}
              onChange={(e) => setForm({ ...form, current: e.target.checked })}
            />
            I currently hold this role
          </label>
          <Field label="Description">
            <Textarea
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => save.mutate()} loading={save.isPending}>
              Save
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function CareerEducationPage() {
  const subnav = useCareerSubnav();
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery<
    {
      id: string;
      school: string;
      credential: string;
      field: string;
      startDate: string;
      endDate: string;
      description: string;
    }[]
  >({
    queryKey: ['career', 'education'],
    queryFn: () => api('/career/education'),
  });
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    school: '',
    credential: '',
    field: '',
    startDate: '',
    endDate: '',
    description: '',
  });

  const save = useMutation({
    mutationFn: () =>
      editingId
        ? api(`/career/education/${editingId}`, { method: 'PATCH', body: form })
        : api('/career/education', { method: 'POST', body: form }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['career', 'education'] });
      setOpen(false);
      toast('Education saved');
    },
  });

  const remove = async (id: string) => {
    await api(`/career/education/${id}`, { method: 'DELETE' });
    qc.invalidateQueries({ queryKey: ['career', 'education'] });
    toast('Education removed');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'My Career', to: '/app/career' },
          { label: 'Education' },
        ]}
        title="Education"
        subtitle="Degrees, programs, and academic background."
        subnav={subnav}
        actions={
          <Button
            size="sm"
            onClick={() => {
              setEditingId(null);
              setForm({
                school: '',
                credential: '',
                field: '',
                startDate: '',
                endDate: '',
                description: '',
              });
              setOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> Add education
          </Button>
        }
      />
      {isLoading ? (
        <LoadingState />
      ) : data.length === 0 ? (
        <EmptyState
          icon={<GraduationCap className="h-5 w-5" />}
          title="No education records"
          description="Add schools, degrees, or bootcamps."
        />
      ) : (
        <div className="space-y-3">
          {data.map((item) => (
            <Card
              key={item.id}
              className="flex items-start justify-between gap-4"
            >
              <div>
                <h3 className="font-display text-base font-semibold">
                  {item.school}
                </h3>
                <p className="text-sm text-[var(--ink-secondary)]">
                  {[item.credential, item.field].filter(Boolean).join(' · ') ||
                    'Details not specified'}
                </p>
                <p className="text-xs text-[var(--ink-muted)]">
                  {[item.startDate, item.endDate].filter(Boolean).join(' — ')}
                </p>
                {item.description ? (
                  <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                    {item.description}
                  </p>
                ) : null}
              </div>
              <div className="flex gap-1">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setEditingId(item.id);
                    setForm(item);
                    setOpen(true);
                  }}
                >
                  Edit
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => remove(item.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editingId ? 'Edit Education' : 'Add Education'}
      >
        <div className="space-y-3">
          <Field label="Institution">
            <Input
              value={form.school}
              onChange={(e) => setForm({ ...form, school: e.target.value })}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Degree / Credential">
              <Input
                value={form.credential}
                onChange={(e) =>
                  setForm({ ...form, credential: e.target.value })
                }
                placeholder="B.S."
              />
            </Field>
            <Field label="Field of study">
              <Input
                value={form.field}
                onChange={(e) => setForm({ ...form, field: e.target.value })}
                placeholder="Computer Science"
              />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Start">
              <Input
                value={form.startDate}
                onChange={(e) =>
                  setForm({ ...form, startDate: e.target.value })
                }
                placeholder="2016"
              />
            </Field>
            <Field label="End">
              <Input
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                placeholder="2020"
              />
            </Field>
          </div>
          <Field label="Notes">
            <Textarea
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => save.mutate()} loading={save.isPending}>
              Save
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function CareerSkillsPage() {
  const subnav = useCareerSubnav();
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery<
    { id: string; name: string; level: number; category: string }[]
  >({
    queryKey: ['career', 'skills'],
    queryFn: () => api('/career/skills'),
  });
  const [name, setName] = useState('');
  const [level, setLevel] = useState(3);
  const [category, setCategory] = useState('');

  const addSkill = useMutation({
    mutationFn: () =>
      api('/career/skills', {
        method: 'POST',
        body: { name, level, category },
      }),
    onSuccess: () => {
      setName('');
      setCategory('');
      qc.invalidateQueries({ queryKey: ['career', 'skills'] });
      toast('Skill added');
    },
  });

  const updateLevel = async (
    skill: (typeof data)[number],
    nextLevel: number,
  ) => {
    await api(`/career/skills/${skill.id}`, {
      method: 'PATCH',
      body: { name: skill.name, level: nextLevel, category: skill.category },
    });
    qc.invalidateQueries({ queryKey: ['career', 'skills'] });
  };

  const remove = async (id: string) => {
    await api(`/career/skills/${id}`, { method: 'DELETE' });
    qc.invalidateQueries({ queryKey: ['career', 'skills'] });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'My Career', to: '/app/career' },
          { label: 'Skills' },
        ]}
        title="Skills"
        subtitle="Structured skills power opportunity compatibility and skill gap analysis."
        subnav={subnav}
      />

      <Card>
        <div className="grid gap-3 sm:grid-cols-4 items-end">
          <Field label="Skill name">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="TypeScript"
            />
          </Field>
          <Field label="Category">
            <Input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Engineering"
            />
          </Field>
          <Field label="Proficiency (1–5)">
            <Select
              value={level}
              onChange={(e) => setLevel(Number(e.target.value))}
            >
              <option value={1}>1 — Exploring</option>
              <option value={2}>2 — Foundational</option>
              <option value={3}>3 — Working</option>
              <option value={4}>4 — Strong</option>
              <option value={5}>5 — Deep specialist</option>
            </Select>
          </Field>
          <Button
            disabled={!name.trim()}
            onClick={() => addSkill.mutate()}
            loading={addSkill.isPending}
          >
            <Plus className="h-4 w-4" /> Add skill
          </Button>
        </div>
      </Card>

      {isLoading ? (
        <LoadingState />
      ) : data.length === 0 ? (
        <EmptyState
          title="No skills recorded"
          description="Add your technical, domain, and collaboration skills above."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((skill) => (
            <Card
              key={skill.id}
              className="flex items-center justify-between gap-3"
            >
              <div>
                <p className="font-medium text-[var(--ink-primary)]">
                  {skill.name}
                </p>
                {skill.category ? (
                  <p className="text-xs text-[var(--ink-muted)]">
                    {skill.category}
                  </p>
                ) : null}
                <div className="mt-2 flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => updateLevel(skill, n)}
                      className={`h-2.5 w-5 rounded-sm transition-colors ${n <= skill.level ? 'bg-[var(--emerald)]' : 'bg-[var(--bg-cream)]'}`}
                      title={`Set level ${n}`}
                    />
                  ))}
                  <span className="ml-1.5 text-xs text-[var(--ink-secondary)] tabular-nums">
                    {skill.level}/5
                  </span>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => remove(skill.id)}
              >
                <Trash2 className="h-3.5 w-3.5 text-[#9F3620]" />
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function CareerCertificationsPage() {
  const subnav = useCareerSubnav();
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery<
    {
      id: string;
      name: string;
      issuer: string;
      issuedOn: string;
      expiresOn: string;
      credentialUrl: string;
    }[]
  >({
    queryKey: ['career', 'certifications'],
    queryFn: () => api('/career/certifications'),
  });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    issuer: '',
    issuedOn: '',
    expiresOn: '',
    credentialUrl: '',
  });

  const save = useMutation({
    mutationFn: () =>
      api('/career/certifications', { method: 'POST', body: form }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['career', 'certifications'] });
      setOpen(false);
      setForm({
        name: '',
        issuer: '',
        issuedOn: '',
        expiresOn: '',
        credentialUrl: '',
      });
      toast('Certification added');
    },
  });

  const remove = async (id: string) => {
    await api(`/career/certifications/${id}`, { method: 'DELETE' });
    qc.invalidateQueries({ queryKey: ['career', 'certifications'] });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'My Career', to: '/app/career' },
          { label: 'Certifications' },
        ]}
        title="Certifications"
        subtitle="Record verified credentials and licenses you hold."
        subnav={subnav}
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> Add certification
          </Button>
        }
      />
      {isLoading ? (
        <LoadingState />
      ) : data.length === 0 ? (
        <EmptyState
          icon={<Award className="h-5 w-5" />}
          title="No certifications"
          description="Add licenses or credentials you hold."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {data.map((cert) => (
            <Card
              key={cert.id}
              className="flex items-start justify-between gap-3"
            >
              <div>
                <h3 className="font-display text-base font-semibold">
                  {cert.name}
                </h3>
                <p className="text-sm text-[var(--ink-secondary)]">
                  {cert.issuer || 'Issuer unspecified'}
                </p>
                <p className="text-xs text-[var(--ink-muted)] mt-1">
                  Issued {cert.issuedOn || '—'}
                </p>
              </div>
              <Button
                variant="danger"
                size="sm"
                onClick={() => remove(cert.id)}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </Card>
          ))}
        </div>
      )}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add Certification"
      >
        <div className="space-y-3">
          <Field label="Name">
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </Field>
          <Field label="Issuer">
            <Input
              value={form.issuer}
              onChange={(e) => setForm({ ...form, issuer: e.target.value })}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Issued on">
              <Input
                value={form.issuedOn}
                onChange={(e) => setForm({ ...form, issuedOn: e.target.value })}
                placeholder="2025-04"
              />
            </Field>
            <Field label="Expires on">
              <Input
                value={form.expiresOn}
                onChange={(e) =>
                  setForm({ ...form, expiresOn: e.target.value })
                }
              />
            </Field>
          </div>
          <Field label="Credential URL">
            <Input
              value={form.credentialUrl}
              onChange={(e) =>
                setForm({ ...form, credentialUrl: e.target.value })
              }
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => save.mutate()} loading={save.isPending}>
              Save
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function CareerProjectsPage() {
  const subnav = useCareerSubnav();
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery<
    {
      id: string;
      name: string;
      role: string;
      url: string;
      description: string;
      startDate: string;
      endDate: string;
    }[]
  >({
    queryKey: ['career', 'projects'],
    queryFn: () => api('/career/projects'),
  });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    role: '',
    url: '',
    description: '',
    startDate: '',
    endDate: '',
  });

  const save = useMutation({
    mutationFn: () => api('/career/projects', { method: 'POST', body: form }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['career', 'projects'] });
      setOpen(false);
      setForm({
        name: '',
        role: '',
        url: '',
        description: '',
        startDate: '',
        endDate: '',
      });
      toast('Project added');
    },
  });

  const remove = async (id: string) => {
    await api(`/career/projects/${id}`, { method: 'DELETE' });
    qc.invalidateQueries({ queryKey: ['career', 'projects'] });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'My Career', to: '/app/career' },
          { label: 'Projects' },
        ]}
        title="Projects & Portfolio"
        subtitle="Highlight shipped work, research, and case studies."
        subnav={subnav}
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> Add project
          </Button>
        }
      />
      {isLoading ? (
        <LoadingState />
      ) : data.length === 0 ? (
        <EmptyState
          icon={<FolderGit2 className="h-5 w-5" />}
          title="No projects yet"
          description="Add portfolio projects or notable initiatives."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {data.map((proj) => (
            <Card key={proj.id} className="space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-semibold">
                    {proj.name}
                  </h3>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    {proj.role || 'Contributor'}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => remove(proj.id)}
                >
                  <Trash2 className="h-3.5 w-3.5 text-[#9F3620]" />
                </Button>
              </div>
              {proj.description ? (
                <p className="text-sm text-[var(--ink-secondary)]">
                  {proj.description}
                </p>
              ) : null}
              {proj.url ? (
                <a
                  href={proj.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-medium text-[var(--emerald)] hover:underline"
                >
                  {proj.url}
                </a>
              ) : null}
            </Card>
          ))}
        </div>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title="Add Project">
        <div className="space-y-3">
          <Field label="Project name">
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </Field>
          <Field label="Your role">
            <Input
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
            />
          </Field>
          <Field label="URL">
            <Input
              value={form.url}
              onChange={(e) => setForm({ ...form, url: e.target.value })}
              placeholder="https://..."
            />
          </Field>
          <Field label="Description">
            <Textarea
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => save.mutate()} loading={save.isPending}>
              Save
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function CareerPreferencesPage() {
  const subnav = useCareerSubnav();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery<{
    desiredRoles: string[];
    industries: string[];
    locations: string[];
    salaryMin: number | null;
    salaryMax: number | null;
    currency: string;
    employmentTypes: string[];
    arrangements: string[];
    weights: Record<string, number>;
  }>({
    queryKey: ['career', 'preferences'],
    queryFn: () => api('/career/preferences'),
  });

  const [roles, setRoles] = useState('');
  const [industries, setIndustries] = useState('');
  const [locations, setLocations] = useState('');
  const [salaryMin, setSalaryMin] = useState('');
  const [salaryMax, setSalaryMax] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [employmentTypes, setEmploymentTypes] = useState<string[]>([]);
  const [arrangements, setArrangements] = useState<string[]>([]);
  const [weights, setWeights] = useState({
    skills: 0.34,
    experience: 0.18,
    education: 0.08,
    location: 0.14,
    preferences: 0.16,
    salary: 0.1,
  });

  useEffect(() => {
    if (!data) return;
    setRoles(data.desiredRoles.join(', '));
    setIndustries(data.industries.join(', '));
    setLocations(data.locations.join(', '));
    setSalaryMin(data.salaryMin != null ? String(data.salaryMin) : '');
    setSalaryMax(data.salaryMax != null ? String(data.salaryMax) : '');
    setCurrency(data.currency || 'USD');
    setEmploymentTypes(data.employmentTypes || []);
    setArrangements(data.arrangements || []);
    if (data.weights && Object.keys(data.weights).length > 0) {
      setWeights((prev) => ({ ...prev, ...data.weights }));
    }
  }, [data]);

  const split = (s: string) =>
    s
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);

  const save = useMutation({
    mutationFn: () =>
      api('/career/preferences', {
        method: 'PUT',
        body: {
          desiredRoles: split(roles),
          industries: split(industries),
          locations: split(locations),
          salaryMin: salaryMin ? Number(salaryMin) : null,
          salaryMax: salaryMax ? Number(salaryMax) : null,
          currency,
          employmentTypes,
          arrangements,
          weights,
        },
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['career', 'preferences'] });
      qc.invalidateQueries({ queryKey: ['jobs'] });
      toast('Preferences saved', 'Opportunity compatibility scores refreshed.');
    },
  });

  const toggle = (
    list: string[],
    setter: (v: string[]) => void,
    item: string,
  ) => {
    setter(
      list.includes(item) ? list.filter((x) => x !== item) : [...list, item],
    );
  };

  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'My Career', to: '/app/career' },
          { label: 'Preferences' },
        ]}
        title="Career Preferences & Scoring Weights"
        subtitle="Configure target roles, compensation range, and how OPACT weights each compatibility dimension."
        subnav={subnav}
      />
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-base font-semibold">
            Role &amp; Compensation Targets
          </h2>
          <Field label="Desired roles (comma-separated)">
            <Input value={roles} onChange={(e) => setRoles(e.target.value)} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Industries">
              <Input
                value={industries}
                onChange={(e) => setIndustries(e.target.value)}
              />
            </Field>
            <Field label="Locations">
              <Input
                value={locations}
                onChange={(e) => setLocations(e.target.value)}
              />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Min salary">
              <Input
                type="number"
                value={salaryMin}
                onChange={(e) => setSalaryMin(e.target.value)}
              />
            </Field>
            <Field label="Max salary">
              <Input
                type="number"
                value={salaryMax}
                onChange={(e) => setSalaryMax(e.target.value)}
              />
            </Field>
            <Field label="Currency">
              <Input
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase text-[var(--ink-secondary)]">
                Employment types
              </p>
              <div className="flex flex-wrap gap-1.5">
                {['full_time', 'part_time', 'contract', 'internship'].map(
                  (t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() =>
                        toggle(employmentTypes, setEmploymentTypes, t)
                      }
                      className={`rounded-lg border px-2.5 py-1 text-xs capitalize ${employmentTypes.includes(t) ? 'bg-[var(--forest)] text-white border-[var(--forest)]' : 'bg-[var(--bg-cream)] border-[var(--border)]'}`}
                    >
                      {t.replace('_', ' ')}
                    </button>
                  ),
                )}
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase text-[var(--ink-secondary)]">
                Arrangements
              </p>
              <div className="flex flex-wrap gap-1.5">
                {['remote', 'hybrid', 'onsite'].map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => toggle(arrangements, setArrangements, a)}
                    className={`rounded-lg border px-2.5 py-1 text-xs capitalize ${arrangements.includes(a) ? 'bg-[var(--forest)] text-white border-[var(--forest)]' : 'bg-[var(--bg-cream)] border-[var(--border)]'}`}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <Button onClick={() => save.mutate()} loading={save.isPending}>
            Save preferences
          </Button>
        </Card>

        <Card className="lg:col-span-5 space-y-4">
          <h2 className="font-display text-base font-semibold">
            Compatibility Weighting
          </h2>
          <p className="text-xs text-[var(--ink-secondary)]">
            Weights are normalized automatically across active dimensions.
            Missing job dimensions are excluded rather than penalized.
          </p>
          {(Object.keys(weights) as (keyof typeof weights)[]).map((key) => (
            <div key={key} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-medium capitalize">{key}</span>
                <span className="tabular-nums text-[var(--ink-secondary)]">
                  {Math.round(weights[key] * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={weights[key]}
                onChange={(e) =>
                  setWeights({ ...weights, [key]: Number(e.target.value) })
                }
                className="w-full accent-[var(--forest)]"
              />
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

export function CareerGoalsPage() {
  const subnav = useCareerSubnav();
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery<
    {
      id: string;
      title: string;
      detail: string;
      targetRole: string;
      targetDate: string;
      status: string;
    }[]
  >({
    queryKey: ['career', 'goals'],
    queryFn: () => api('/career/goals'),
  });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    detail: '',
    targetRole: '',
    targetDate: '',
    status: 'active',
  });

  const save = useMutation({
    mutationFn: () => api('/career/goals', { method: 'POST', body: form }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['career', 'goals'] });
      setOpen(false);
      setForm({
        title: '',
        detail: '',
        targetRole: '',
        targetDate: '',
        status: 'active',
      });
      toast('Goal saved');
    },
  });

  const cycleStatus = async (goal: (typeof data)[number], status: string) => {
    await api(`/career/goals/${goal.id}`, {
      method: 'PATCH',
      body: { ...goal, status },
    });
    qc.invalidateQueries({ queryKey: ['career', 'goals'] });
  };

  const remove = async (id: string) => {
    await api(`/career/goals/${id}`, { method: 'DELETE' });
    qc.invalidateQueries({ queryKey: ['career', 'goals'] });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'My Career', to: '/app/career' },
          { label: 'Goals' },
        ]}
        title="Career Goals"
        subtitle="Define measurable career objectives and target positions."
        subnav={subnav}
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> Add goal
          </Button>
        }
      />
      {isLoading ? (
        <LoadingState />
      ) : data.length === 0 ? (
        <EmptyState
          icon={<Target className="h-5 w-5" />}
          title="No career goals yet"
          description="Set a 6-month or 1-year target role or growth objective."
        />
      ) : (
        <div className="space-y-3">
          {data.map((g) => (
            <Card
              key={g.id}
              className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-display text-base font-semibold">
                    {g.title}
                  </h3>
                  <Badge
                    tone={
                      g.status === 'done'
                        ? 'emerald'
                        : g.status === 'paused'
                          ? 'amber'
                          : 'forest'
                    }
                  >
                    {g.status}
                  </Badge>
                </div>
                {g.targetRole || g.targetDate ? (
                  <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
                    {g.targetRole ? `Target: ${g.targetRole}` : ''}{' '}
                    {g.targetDate ? `· By ${g.targetDate}` : ''}
                  </p>
                ) : null}
                {g.detail ? (
                  <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                    {g.detail}
                  </p>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                <Select
                  value={g.status}
                  onChange={(e) => cycleStatus(g, e.target.value)}
                  className="w-28"
                >
                  <option value="active">active</option>
                  <option value="paused">paused</option>
                  <option value="done">done</option>
                </Select>
                <Button variant="danger" size="sm" onClick={() => remove(g.id)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title="New Career Goal">
        <div className="space-y-3">
          <Field label="Goal title">
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Target role">
              <Input
                value={form.targetRole}
                onChange={(e) =>
                  setForm({ ...form, targetRole: e.target.value })
                }
              />
            </Field>
            <Field label="Target date">
              <Input
                type="date"
                value={form.targetDate}
                onChange={(e) =>
                  setForm({ ...form, targetDate: e.target.value })
                }
              />
            </Field>
          </div>
          <Field label="Detail">
            <Textarea
              value={form.detail}
              onChange={(e) => setForm({ ...form, detail: e.target.value })}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => save.mutate()} loading={save.isPending}>
              Create goal
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
