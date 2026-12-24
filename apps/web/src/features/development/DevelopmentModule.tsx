import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Award,
  ExternalLink,
  Flag,
  Plus,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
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

function useDevSubnav() {
  const { pathname } = useLocation();
  return [
    {
      label: 'Overview',
      to: '/app/development',
      active: pathname === '/app/development',
    },
    {
      label: 'Skills Assessment',
      to: '/app/development/assessments',
      active: pathname === '/app/development/assessments',
    },
    {
      label: 'Skill Gap Analysis',
      to: '/app/development/gaps',
      active: pathname === '/app/development/gaps',
    },
    {
      label: 'Learning Roadmap',
      to: '/app/development/roadmap',
      active: pathname === '/app/development/roadmap',
    },
    {
      label: 'Resources',
      to: '/app/development/resources',
      active: pathname === '/app/development/resources',
    },
    {
      label: 'Milestones',
      to: '/app/development/milestones',
      active: pathname === '/app/development/milestones',
    },
  ];
}

export function DevelopmentOverviewPage() {
  const subnav = useDevSubnav();
  const { data, isLoading } = useQuery<{
    skillsCount: number;
    averageSkillLevel: number;
    learningCounts: { planned: number; in_progress: number; completed: number };
    recentMilestones: { id: string; title: string; occurredOn: string }[];
    activeGoalsCount: number;
  }>({
    queryKey: ['development', 'overview'],
    queryFn: () => api('/development/overview'),
  });

  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Overview', to: '/app' },
          { label: 'Career Development' },
        ]}
        title="Career Development"
        subtitle="Assess skill proficiency, spot target-role gaps, track learning resources, and celebrate verified milestones."
        subnav={subnav}
        actions={
          <Link to="/app/development/gaps">
            <Button size="sm">View Skill Gaps</Button>
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard
          label="Skills Tracked"
          value={data?.skillsCount ?? 0}
          hint={`Avg level ${data?.averageSkillLevel ?? 0}/5`}
          accent="var(--forest)"
          to="/app/development/assessments"
        />
        <StatCard
          label="Active Goals"
          value={data?.activeGoalsCount ?? 0}
          accent="var(--emerald)"
          to="/app/development/roadmap"
        />
        <StatCard
          label="Learning In Progress"
          value={data?.learningCounts.in_progress ?? 0}
          hint={`${data?.learningCounts.completed ?? 0} completed`}
          accent="var(--amber)"
          to="/app/development/resources"
        />
        <StatCard
          label="Milestones"
          value={data?.recentMilestones.length ?? 0}
          accent="var(--lavender)"
          to="/app/development/milestones"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-3">
          <h2 className="font-display text-base font-semibold border-b border-[var(--border)] pb-2.5">
            Quick Workflows
          </h2>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {[
              {
                label: 'Run Skills Assessment',
                to: '/app/development/assessments',
                desc: 'Calibrate 1–5 levels with notes',
              },
              {
                label: 'Inspect Skill Gaps',
                to: '/app/development/gaps',
                desc: 'Compare against saved & target roles',
              },
              {
                label: 'Follow Learning Roadmap',
                to: '/app/development/roadmap',
                desc: 'Goals & resource progression',
              },
              {
                label: 'Record Milestone',
                to: '/app/development/milestones',
                desc: 'Log shipped wins & achievements',
              },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="rounded-xl border border-[var(--border)] p-3 hover:border-[var(--emerald)]"
              >
                <p className="text-sm font-semibold">{item.label}</p>
                <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                  {item.desc}
                </p>
              </Link>
            ))}
          </div>
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
            <h2 className="font-display text-base font-semibold">
              Recent Milestones
            </h2>
            <Link
              to="/app/development/milestones"
              className="text-xs font-semibold text-[var(--emerald)] hover:underline"
            >
              All milestones →
            </Link>
          </div>
          {!data?.recentMilestones.length ? (
            <p className="text-sm text-[var(--ink-secondary)]">
              No milestones recorded yet.
            </p>
          ) : (
            <div className="space-y-2">
              {data.recentMilestones.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between rounded-lg bg-[var(--bg-cream)]/55 p-2.5 text-sm"
                >
                  <span className="font-medium">{m.title}</span>
                  <span className="text-xs text-[var(--ink-muted)]">
                    {formatDate(m.occurredOn)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

export function SkillsAssessmentPage() {
  const subnav = useDevSubnav();
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery<
    {
      id: string;
      skillName: string;
      level: number;
      note: string;
      assessedOn: string;
    }[]
  >({
    queryKey: ['development', 'assessments'],
    queryFn: () => api('/development/assessments'),
  });

  const [skillName, setSkillName] = useState('');
  const [level, setLevel] = useState(3);
  const [note, setNote] = useState('');
  const [assessedOn, setAssessedOn] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );

  const save = useMutation({
    mutationFn: () =>
      api('/development/assessments', {
        method: 'POST',
        body: { skillName, level, note, assessedOn },
      }),
    onSuccess: () => {
      setSkillName('');
      setNote('');
      qc.invalidateQueries({ queryKey: ['development'] });
      qc.invalidateQueries({ queryKey: ['career', 'skills'] });
      toast('Assessment recorded', 'Skill level updated on your profile.');
    },
  });

  const remove = async (id: string) => {
    await api(`/development/assessments/${id}`, { method: 'DELETE' });
    qc.invalidateQueries({ queryKey: ['development'] });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Career Development', to: '/app/development' },
          { label: 'Skills Assessment' },
        ]}
        title="Skills Assessment"
        subtitle="Self-assess skills with concrete evidence notes. Assessments synchronize with My Career skills."
        subnav={subnav}
      />

      <Card className="space-y-4">
        <h2 className="font-display text-base font-semibold">
          Record New Assessment
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Skill">
            <Input
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
              placeholder="TypeScript"
            />
          </Field>
          <Field label="Level (1–5)">
            <Select
              value={level}
              onChange={(e) => setLevel(Number(e.target.value))}
            >
              <option value={1}>1 — Awareness</option>
              <option value={2}>2 — Guided practice</option>
              <option value={3}>3 — Independent</option>
              <option value={4}>4 — Advanced</option>
              <option value={5}>5 — Lead / Mentor</option>
            </Select>
          </Field>
          <Field label="Date">
            <Input
              type="date"
              value={assessedOn}
              onChange={(e) => setAssessedOn(e.target.value)}
            />
          </Field>
        </div>
        <Field label="Evidence / reflection note">
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="What have you built or delivered with this skill?"
          />
        </Field>
        <Button
          disabled={!skillName.trim()}
          onClick={() => save.mutate()}
          loading={save.isPending}
        >
          Save Assessment
        </Button>
      </Card>

      {isLoading ? (
        <LoadingState />
      ) : data.length === 0 ? (
        <EmptyState
          icon={<TrendingUp className="h-5 w-5" />}
          title="No assessments yet"
          description="Record your first skill reflection above."
        />
      ) : (
        <div className="space-y-2.5">
          {data.map((a) => (
            <Card key={a.id} className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display text-base font-semibold">
                    {a.skillName}
                  </span>
                  <Badge tone="emerald">Level {a.level}/5</Badge>
                  <span className="text-xs text-[var(--ink-muted)]">
                    {formatDate(a.assessedOn)}
                  </span>
                </div>
                {a.note ? (
                  <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                    {a.note}
                  </p>
                ) : null}
              </div>
              <Button variant="ghost" size="sm" onClick={() => remove(a.id)}>
                <Trash2 className="h-3.5 w-3.5 text-[#9F3620]" />
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function SkillGapAnalysisPage() {
  const subnav = useDevSubnav();
  const { data, isLoading } = useQuery<{
    basis: string;
    targetCount: number;
    missing: { skill: string; demandedBy: string[]; currentLevel: number }[];
    strengthening: {
      skill: string;
      demandedBy: string[];
      currentLevel: number;
    }[];
    covered: { skill: string; demandedBy: string[]; currentLevel: number }[];
  }>({
    queryKey: ['development', 'gaps'],
    queryFn: () => api('/development/gaps'),
  });

  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Career Development', to: '/app/development' },
          { label: 'Skill Gap Analysis' },
        ]}
        title="Skill Gap Analysis"
        subtitle={`Comparing your recorded skills against ${data?.targetCount ?? 0} ${data?.basis === 'saved_jobs' ? 'saved opportunities' : 'target-role opportunities'}.`}
        subnav={subnav}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="space-y-3 border-t-4 border-t-[var(--coral)]">
          <h2 className="font-display text-base font-semibold">
            Missing ({data?.missing.length ?? 0})
          </h2>
          {!data?.missing.length ? (
            <p className="text-xs text-[var(--ink-secondary)]">
              No missing skills detected against current target roles.
            </p>
          ) : (
            data.missing.map((item) => (
              <div
                key={item.skill}
                className="rounded-lg bg-[var(--coral-soft)]/45 p-2.5 text-xs"
              >
                <p className="font-semibold text-[var(--ink-primary)]">
                  {item.skill}
                </p>
                <p className="text-[var(--ink-secondary)] mt-0.5">
                  Needed for: {item.demandedBy.join(', ')}
                </p>
              </div>
            ))
          )}
        </Card>

        <Card className="space-y-3 border-t-4 border-t-[var(--amber)]">
          <h2 className="font-display text-base font-semibold">
            Strengthening ({data?.strengthening.length ?? 0})
          </h2>
          {!data?.strengthening.length ? (
            <p className="text-xs text-[var(--ink-secondary)]">
              No intermediate skills pending level-up.
            </p>
          ) : (
            data.strengthening.map((item) => (
              <div
                key={item.skill}
                className="rounded-lg bg-[var(--amber-soft)]/50 p-2.5 text-xs"
              >
                <div className="flex justify-between font-semibold">
                  <span>{item.skill}</span>
                  <span>{item.currentLevel}/5</span>
                </div>
                <p className="text-[var(--ink-secondary)] mt-0.5">
                  {item.demandedBy.join(', ')}
                </p>
              </div>
            ))
          )}
        </Card>

        <Card className="space-y-3 border-t-4 border-t-[var(--emerald)]">
          <h2 className="font-display text-base font-semibold">
            Covered ({data?.covered.length ?? 0})
          </h2>
          {!data?.covered.length ? (
            <p className="text-xs text-[var(--ink-secondary)]">
              Rate core skills at level 4+ as you build mastery.
            </p>
          ) : (
            data.covered.map((item) => (
              <div
                key={item.skill}
                className="rounded-lg bg-[var(--sage-soft)]/55 p-2.5 text-xs"
              >
                <div className="flex justify-between font-semibold">
                  <span>{item.skill}</span>
                  <span>{item.currentLevel}/5</span>
                </div>
                <p className="text-[var(--ink-secondary)] mt-0.5">
                  {item.demandedBy.join(', ')}
                </p>
              </div>
            ))
          )}
        </Card>
      </div>
    </div>
  );
}

export function LearningRoadmapPage() {
  const subnav = useDevSubnav();
  const { data, isLoading } = useQuery<{
    goals: {
      id: string;
      title: string;
      targetRole: string;
      targetDate: string;
      status: string;
    }[];
    learningSteps: {
      id: string;
      title: string;
      skillName: string;
      kind: string;
      status: string;
      url: string;
    }[];
  }>({
    queryKey: ['development', 'roadmap'],
    queryFn: () => api('/development/roadmap'),
  });

  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Career Development', to: '/app/development' },
          { label: 'Learning Roadmap' },
        ]}
        title="Learning Roadmap"
        subtitle="Connect long-term career goals with active learning steps."
        subnav={subnav}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-3">
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
            <h2 className="font-display text-base font-semibold">
              Target Goals
            </h2>
            <Link
              to="/app/career/goals"
              className="text-xs font-semibold text-[var(--emerald)] hover:underline"
            >
              Manage goals →
            </Link>
          </div>
          {!data?.goals.length ? (
            <p className="text-sm text-[var(--ink-secondary)]">
              Add career goals in My Career to anchor your roadmap.
            </p>
          ) : (
            <div className="space-y-2.5">
              {data.goals.map((g) => (
                <div
                  key={g.id}
                  className="rounded-xl border border-[var(--border)] p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">{g.title}</span>
                    <Badge tone={g.status === 'done' ? 'emerald' : 'forest'}>
                      {g.status}
                    </Badge>
                  </div>
                  {g.targetRole ? (
                    <p className="text-xs text-[var(--ink-secondary)] mt-1">
                      Target role: {g.targetRole}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
            <h2 className="font-display text-base font-semibold">
              Learning Sequence
            </h2>
            <Link
              to="/app/development/resources"
              className="text-xs font-semibold text-[var(--emerald)] hover:underline"
            >
              Manage resources →
            </Link>
          </div>
          <div className="space-y-2.5 border-l-2 border-[var(--sage)] pl-4">
            {data?.learningSteps.map((step) => (
              <div
                key={step.id}
                className="rounded-xl border border-[var(--border)] p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <a
                    href={step.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm font-semibold hover:text-[var(--emerald)]"
                  >
                    {step.title}
                  </a>
                  <Badge
                    tone={
                      step.status === 'completed'
                        ? 'emerald'
                        : step.status === 'in_progress'
                          ? 'amber'
                          : 'neutral'
                    }
                  >
                    {step.status.replace('_', ' ')}
                  </Badge>
                </div>
                <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                  {step.skillName || 'General'} · {step.kind}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

export function LearningResourcesPage() {
  const subnav = useDevSubnav();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    url: '',
    skillName: '',
    kind: 'article',
  });
  const { data = [], isLoading } = useQuery<
    {
      id: string;
      title: string;
      url: string;
      skillName: string;
      kind: string;
      origin: string;
      progress: { status: string };
    }[]
  >({
    queryKey: ['development', 'resources'],
    queryFn: () => api('/development/resources'),
  });

  const add = async () => {
    await api('/development/resources', { method: 'POST', body: form });
    setOpen(false);
    setForm({ title: '', url: '', skillName: '', kind: 'article' });
    qc.invalidateQueries({ queryKey: ['development'] });
    toast('Resource added');
  };

  const setStatus = async (id: string, status: string) => {
    await api(`/development/resources/${id}/progress`, {
      method: 'PUT',
      body: { status, note: '' },
    });
    qc.invalidateQueries({ queryKey: ['development'] });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Career Development', to: '/app/development' },
          { label: 'Resources' },
        ]}
        title="Learning Resources"
        subtitle="Curated references and your own saved courses, books, and guides."
        subnav={subnav}
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> Add resource
          </Button>
        }
      />
      {isLoading ? (
        <LoadingState />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((r) => (
            <Card
              key={r.id}
              className="flex flex-col justify-between space-y-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="neutral">{r.kind}</Badge>
                  <span className="text-xs text-[var(--ink-muted)]">
                    {r.skillName}
                  </span>
                </div>
                <a
                  href={r.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-1 font-display text-base font-semibold hover:text-[var(--emerald)]"
                >
                  {r.title} <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
              <Select
                value={r.progress.status}
                onChange={(e) => setStatus(r.id, e.target.value)}
              >
                <option value="planned">Planned</option>
                <option value="in_progress">In progress</option>
                <option value="completed">Completed</option>
              </Select>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add Learning Resource"
      >
        <div className="space-y-3">
          <Field label="Title">
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </Field>
          <Field label="URL">
            <Input
              value={form.url}
              onChange={(e) => setForm({ ...form, url: e.target.value })}
              placeholder="https://..."
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Skill">
              <Input
                value={form.skillName}
                onChange={(e) =>
                  setForm({ ...form, skillName: e.target.value })
                }
              />
            </Field>
            <Field label="Type">
              <Select
                value={form.kind}
                onChange={(e) => setForm({ ...form, kind: e.target.value })}
              >
                <option value="article">Article</option>
                <option value="course">Course</option>
                <option value="reference">Reference</option>
                <option value="book">Book</option>
                <option value="video">Video</option>
              </Select>
            </Field>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!form.title.trim() || !form.url.trim()}
              onClick={add}
            >
              Save resource
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function MilestonesPage() {
  const subnav = useDevSubnav();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    detail: '',
    occurredOn: new Date().toISOString().slice(0, 10),
  });
  const { data = [], isLoading } = useQuery<
    { id: string; title: string; detail: string; occurredOn: string }[]
  >({
    queryKey: ['development', 'milestones'],
    queryFn: () => api('/development/milestones'),
  });

  const add = async () => {
    await api('/development/milestones', { method: 'POST', body: form });
    setOpen(false);
    setForm({
      title: '',
      detail: '',
      occurredOn: new Date().toISOString().slice(0, 10),
    });
    qc.invalidateQueries({ queryKey: ['development'] });
    toast('Milestone recorded');
  };

  const remove = async (id: string) => {
    await api(`/development/milestones/${id}`, { method: 'DELETE' });
    qc.invalidateQueries({ queryKey: ['development'] });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Career Development', to: '/app/development' },
          { label: 'Milestones' },
        ]}
        title="Career Milestones"
        subtitle="Track meaningful achievements, shipped work, and verified growth moments."
        subnav={subnav}
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> Record milestone
          </Button>
        }
      />
      {isLoading ? (
        <LoadingState />
      ) : data.length === 0 ? (
        <EmptyState
          icon={<Flag className="h-5 w-5" />}
          title="No milestones recorded"
          description="Document meaningful achievements rather than artificial badges."
        />
      ) : (
        <div className="space-y-3">
          {data.map((m) => (
            <Card key={m.id} className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-[var(--emerald)]" />
                  <h3 className="font-display text-base font-semibold">
                    {m.title}
                  </h3>
                  <span className="text-xs text-[var(--ink-muted)]">
                    {formatDate(m.occurredOn)}
                  </span>
                </div>
                {m.detail ? (
                  <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                    {m.detail}
                  </p>
                ) : null}
              </div>
              <Button variant="ghost" size="sm" onClick={() => remove(m.id)}>
                <Trash2 className="h-3.5 w-3.5 text-[#9F3620]" />
              </Button>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Record Career Milestone"
      >
        <div className="space-y-3">
          <Field label="Milestone title">
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </Field>
          <Field label="Date">
            <Input
              type="date"
              value={form.occurredOn}
              onChange={(e) => setForm({ ...form, occurredOn: e.target.value })}
            />
          </Field>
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
            <Button disabled={!form.title.trim()} onClick={add}>
              Save milestone
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
