import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Calendar,
  CalendarCheck,
  Columns3,
  MessageSquare,
  Plus,
  Scale,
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
import { formatCurrency, formatDate } from '../../lib/auth';

type Interview = {
  id: string;
  applicationId: string | null;
  companyName: string;
  roleTitle: string;
  scheduledAt: string;
  durationMin: number;
  format: string;
  location: string;
  notes: string;
};

type Offer = {
  id: string;
  companyName: string;
  roleTitle: string;
  baseSalary: number | null;
  currency: string;
  bonus: string;
  equity: string;
  benefits: string;
  location: string;
  arrangement: string;
  growthNotes: string;
  prioritiesNote: string;
};

function useInterviewSubnav() {
  const { pathname } = useLocation();
  return [
    {
      label: 'Overview',
      to: '/app/interviews',
      active: pathname === '/app/interviews',
    },
    {
      label: 'Calendar',
      to: '/app/interviews/calendar',
      active: pathname === '/app/interviews/calendar',
    },
    {
      label: 'Practice',
      to: '/app/interviews/practice',
      active: pathname === '/app/interviews/practice',
    },
    { label: 'Offers', to: '/app/offers', active: pathname === '/app/offers' },
    {
      label: 'Offer Comparison',
      to: '/app/offers/compare',
      active: pathname === '/app/offers/compare',
    },
  ];
}

function useCreateInterviewModal() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    companyName: '',
    roleTitle: '',
    scheduledAt: new Date(Date.now() + 86400_000 * 2)
      .toISOString()
      .slice(0, 16),
    durationMin: 45,
    format: 'video',
    location: '',
    notes: '',
  });

  const create = useMutation({
    mutationFn: () =>
      api<{ id: string }>('/interviews', { method: 'POST', body: form }),
    onSuccess: (res) => {
      setOpen(false);
      qc.invalidateQueries({ queryKey: ['interviews'] });
      toast('Interview scheduled');
      navigate(`/app/interviews/${res.id}`);
    },
  });

  const modal = (
    <Modal
      open={open}
      onClose={() => setOpen(false)}
      title="Schedule Interview"
    >
      <div className="space-y-3">
        <Field label="Company">
          <Input
            value={form.companyName}
            onChange={(e) => setForm({ ...form, companyName: e.target.value })}
          />
        </Field>
        <Field label="Role">
          <Input
            value={form.roleTitle}
            onChange={(e) => setForm({ ...form, roleTitle: e.target.value })}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date & time">
            <Input
              type="datetime-local"
              value={form.scheduledAt}
              onChange={(e) =>
                setForm({ ...form, scheduledAt: e.target.value })
              }
            />
          </Field>
          <Field label="Format">
            <Select
              value={form.format}
              onChange={(e) => setForm({ ...form, format: e.target.value })}
            >
              <option value="video">Video</option>
              <option value="phone">Phone</option>
              <option value="onsite">Onsite</option>
              <option value="other">Other</option>
            </Select>
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Duration (minutes)">
            <Input
              type="number"
              value={form.durationMin}
              onChange={(e) =>
                setForm({ ...form, durationMin: Number(e.target.value) })
              }
            />
          </Field>
          <Field label="Link or address">
            <Input
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </Field>
        </div>
        <Field label="Prep notes">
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
            Schedule
          </Button>
        </div>
      </div>
    </Modal>
  );

  return { openModal: () => setOpen(true), modal };
}

export function InterviewOverviewPage() {
  const subnav = useInterviewSubnav();
  const { openModal, modal } = useCreateInterviewModal();
  const { data, isLoading } = useQuery<{
    upcoming: Interview[];
    past: Interview[];
    practiceCount: number;
    offersCount: number;
  }>({
    queryKey: ['interviews', 'overview'],
    queryFn: () => api('/interviews/overview'),
  });

  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Overview', to: '/app' },
          { label: 'Interviews & Offers' },
        ]}
        title="Interviews & Offers"
        subtitle="Schedule sessions, structure preparation, practice responses, and compare private offers."
        subnav={subnav}
        actions={
          <Button size="sm" onClick={openModal}>
            <Plus className="h-3.5 w-3.5" /> Schedule interview
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Upcoming Interviews"
          value={data?.upcoming.length ?? 0}
          accent="var(--forest)"
          to="/app/interviews/calendar"
        />
        <StatCard
          label="Practice Answers"
          value={data?.practiceCount ?? 0}
          accent="var(--emerald)"
          to="/app/interviews/practice"
        />
        <StatCard
          label="Recorded Offers"
          value={data?.offersCount ?? 0}
          accent="var(--amber)"
          to="/app/offers"
        />
      </div>

      <Card className="space-y-3">
        <h2 className="font-display text-base font-semibold border-b border-[var(--border)] pb-2.5">
          Upcoming Interviews
        </h2>
        {!data?.upcoming.length ? (
          <EmptyState
            icon={<CalendarCheck className="h-5 w-5" />}
            title="No upcoming interviews scheduled"
            description="Schedule an interview to unlock dedicated prep notes and question banks."
            action={
              <Button size="sm" onClick={openModal}>
                Schedule first interview
              </Button>
            }
          />
        ) : (
          <div className="space-y-2.5">
            {data.upcoming.map((iv) => (
              <div
                key={iv.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] p-3"
              >
                <div>
                  <Link
                    to={`/app/interviews/${iv.id}`}
                    className="font-display text-base font-semibold hover:text-[var(--emerald)]"
                  >
                    {iv.roleTitle} — {iv.companyName}
                  </Link>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    {formatDate(iv.scheduledAt)} · {iv.durationMin} min ·{' '}
                    {iv.format}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Link to={`/app/interviews/${iv.id}/prep`}>
                    <Button variant="secondary" size="sm">
                      Prep workspace
                    </Button>
                  </Link>
                  <Link to={`/app/interviews/${iv.id}`}>
                    <Button size="sm">Details</Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
      {modal}
    </div>
  );
}

export function InterviewCalendarPage() {
  const subnav = useInterviewSubnav();
  const { openModal, modal } = useCreateInterviewModal();
  const { data = [], isLoading } = useQuery<Interview[]>({
    queryKey: ['interviews', 'all'],
    queryFn: () => api('/interviews'),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Interviews', to: '/app/interviews' },
          { label: 'Calendar' },
        ]}
        title="Interview Calendar"
        subtitle="Chronological schedule of past and upcoming interviews."
        subnav={subnav}
        actions={
          <Button size="sm" onClick={openModal}>
            <Plus className="h-3.5 w-3.5" /> Schedule
          </Button>
        }
      />
      {isLoading ? (
        <LoadingState />
      ) : data.length === 0 ? (
        <EmptyState
          icon={<Calendar className="h-5 w-5" />}
          title="No interviews scheduled"
          description="Add an interview to track times, formats, and preparation."
        />
      ) : (
        <div className="space-y-2.5">
          {data.map((iv) => (
            <Card
              key={iv.id}
              className="flex items-center justify-between gap-4"
            >
              <div>
                <Link
                  to={`/app/interviews/${iv.id}`}
                  className="font-display text-base font-semibold hover:text-[var(--emerald)]"
                >
                  {iv.companyName} — {iv.roleTitle}
                </Link>
                <p className="text-xs text-[var(--ink-secondary)]">
                  {iv.scheduledAt.replace('T', ' ').slice(0, 16)} ·{' '}
                  {iv.durationMin} min · {iv.format}{' '}
                  {iv.location ? `· ${iv.location}` : ''}
                </p>
              </div>
              <Link to={`/app/interviews/${iv.id}/prep`}>
                <Button variant="secondary" size="sm">
                  Prepare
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

export function InterviewDetailsPage() {
  const { interviewId = '' } = useParams();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data: iv, isLoading } = useQuery<
    Interview & {
      questions: {
        id: string;
        prompt: string;
        category: string;
        notes: string;
      }[];
    }
  >({
    queryKey: ['interviews', 'detail', interviewId],
    queryFn: () => api(`/interviews/${interviewId}`),
    enabled: Boolean(interviewId),
  });

  if (isLoading) return <LoadingState />;
  if (!iv)
    return (
      <EmptyState
        title="Interview not found"
        description="Return to interviews."
      />
    );

  const remove = async () => {
    await api(`/interviews/${iv.id}`, { method: 'DELETE' });
    qc.invalidateQueries({ queryKey: ['interviews'] });
    navigate('/app/interviews');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Interviews', to: '/app/interviews' },
          { label: `${iv.companyName} — ${iv.roleTitle}` },
        ]}
        title={`${iv.roleTitle} at ${iv.companyName}`}
        subtitle={`${iv.scheduledAt.replace('T', ' ').slice(0, 16)} · ${iv.durationMin} min · ${iv.format}`}
        actions={
          <>
            <Link to={`/app/interviews/${iv.id}/prep`}>
              <Button size="sm">Open Preparation</Button>
            </Link>
            <Button variant="danger" size="sm" onClick={remove}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </>
        }
      />

      <Card className="space-y-3">
        <p className="text-sm">
          <strong>Location / Link:</strong> {iv.location || 'Not specified'}
        </p>
        <p className="text-sm whitespace-pre-line">
          <strong>Notes:</strong> {iv.notes || 'No notes recorded.'}
        </p>
        <div className="pt-2">
          <h2 className="font-display text-sm font-semibold">
            Prepared Questions ({iv.questions.length})
          </h2>
          {iv.questions.length === 0 ? (
            <p className="text-xs text-[var(--ink-muted)] mt-1">
              Add role-specific and behavioral questions in Interview
              Preparation.
            </p>
          ) : (
            <ul className="mt-2 space-y-2 text-sm">
              {iv.questions.map((q) => (
                <li
                  key={q.id}
                  className="rounded-lg bg-[var(--bg-cream)]/50 p-2.5"
                >
                  <Badge tone="neutral">{q.category}</Badge>
                  <p className="mt-1 font-medium">{q.prompt}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>
    </div>
  );
}

export function InterviewPrepPage() {
  const { interviewId = '' } = useParams();
  const qc = useQueryClient();
  const [prompt, setPrompt] = useState('');
  const [category, setCategory] = useState<
    'behavioral' | 'technical' | 'role_specific' | 'questions_for_them'
  >('behavioral');
  const [notes, setNotes] = useState('');

  const { data: iv, isLoading } = useQuery<
    Interview & {
      questions: {
        id: string;
        prompt: string;
        category: string;
        notes: string;
      }[];
    }
  >({
    queryKey: ['interviews', 'detail', interviewId],
    queryFn: () => api(`/interviews/${interviewId}`),
    enabled: Boolean(interviewId),
  });

  if (isLoading) return <LoadingState />;
  if (!iv)
    return (
      <EmptyState
        title="Interview not found"
        description="Return to interviews."
      />
    );

  const addQuestion = async () => {
    if (!prompt.trim()) return;
    await api(`/interviews/${iv.id}/questions`, {
      method: 'POST',
      body: { prompt, category, notes },
    });
    setPrompt('');
    setNotes('');
    qc.invalidateQueries({ queryKey: ['interviews', 'detail', interviewId] });
    toast('Question added to prep');
  };

  const removeQ = async (qid: string) => {
    await api(`/interviews/${iv.id}/questions/${qid}`, { method: 'DELETE' });
    qc.invalidateQueries({ queryKey: ['interviews', 'detail', interviewId] });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Interviews', to: '/app/interviews' },
          { label: iv.companyName, to: `/app/interviews/${iv.id}` },
          { label: 'Preparation' },
        ]}
        title={`Interview Preparation: ${iv.companyName}`}
        subtitle={`${iv.roleTitle} · Organize behavioral, technical, and reverse-interview questions.`}
      />

      <Card className="space-y-3">
        <h2 className="font-display text-base font-semibold">
          Add Question or Talking Point
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <Field label="Question">
              <Input
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Tell me about a time you resolved a difficult tradeoff..."
              />
            </Field>
          </div>
          <Field label="Category">
            <Select
              value={category}
              onChange={(e) => setCategory(e.target.value as typeof category)}
            >
              <option value="behavioral">Behavioral</option>
              <option value="technical">Technical</option>
              <option value="role_specific">Role specific</option>
              <option value="questions_for_them">Questions for them</option>
            </Select>
          </Field>
        </div>
        <Field label="Outline / STAR notes">
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
        <Button size="sm" disabled={!prompt.trim()} onClick={addQuestion}>
          Add to Prep
        </Button>
      </Card>

      <div className="space-y-2.5">
        {iv.questions.map((q) => (
          <Card key={q.id} className="flex items-start justify-between gap-4">
            <div>
              <Badge tone="sage">{q.category.replace('_', ' ')}</Badge>
              <p className="mt-1 font-medium text-sm">{q.prompt}</p>
              {q.notes ? (
                <p className="mt-1 text-xs text-[var(--ink-secondary)] whitespace-pre-line">
                  {q.notes}
                </p>
              ) : null}
            </div>
            <Button variant="ghost" size="sm" onClick={() => removeQ(q.id)}>
              <Trash2 className="h-3.5 w-3.5 text-[#9F3620]" />
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function InterviewPracticePage() {
  const subnav = useInterviewSubnav();
  const qc = useQueryClient();
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [requestAiFeedback, setRequestAiFeedback] = useState(false);

  const { data = [], isLoading } = useQuery<
    {
      id: string;
      question: string;
      answer: string;
      feedback: string | null;
      createdAt: string;
    }[]
  >({
    queryKey: ['interviews', 'practice'],
    queryFn: () => api('/interviews/practice'),
  });

  const submit = useMutation({
    mutationFn: () =>
      api('/interviews/practice', {
        method: 'POST',
        body: { question, answer, requestAiFeedback },
      }),
    onSuccess: () => {
      setQuestion('');
      setAnswer('');
      qc.invalidateQueries({ queryKey: ['interviews', 'practice'] });
      toast('Practice response saved');
    },
    onError: (err) =>
      toast(
        'AI feedback unavailable',
        err instanceof ApiError ? err.message : 'Save without AI or add key.',
        'info',
      ),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Interviews', to: '/app/interviews' },
          { label: 'Practice' },
        ]}
        title="Interview Practice"
        subtitle="Rehearse structured responses and optionally request coaching feedback from your configured AI assistant."
        subnav={subnav}
      />

      <Card className="space-y-4">
        <Field label="Practice prompt">
          <Input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Describe a project where you led technical direction under ambiguity."
          />
        </Field>
        <Field label="Your response">
          <Textarea
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            rows={4}
          />
        </Field>
        <label className="flex items-center gap-2 text-xs text-[var(--ink-secondary)] cursor-pointer">
          <input
            type="checkbox"
            checked={requestAiFeedback}
            onChange={(e) => setRequestAiFeedback(e.target.checked)}
            className="h-4 w-4 accent-[var(--forest)]"
          />
          Request constructive feedback via your AI assistant
        </label>
        <Button
          disabled={!question.trim() || !answer.trim()}
          onClick={() => submit.mutate()}
          loading={submit.isPending}
        >
          <Sparkles className="h-4 w-4" /> Save Practice Entry
        </Button>
      </Card>

      {isLoading ? (
        <LoadingState />
      ) : data.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="h-5 w-5" />}
          title="No practice entries yet"
          description="Draft and refine your core stories above."
        />
      ) : (
        <div className="space-y-3">
          {data.map((item) => (
            <Card key={item.id} className="space-y-2">
              <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
                <span>Practice log</span>
                <span>{formatDate(item.createdAt)}</span>
              </div>
              <p className="font-display text-sm font-semibold">
                {item.question}
              </p>
              <p className="text-sm text-[var(--ink-secondary)] whitespace-pre-wrap">
                {item.answer}
              </p>
              {item.feedback ? (
                <div className="rounded-xl border border-[var(--lavender)] bg-[var(--lavender-soft)]/45 p-3 text-xs">
                  <p className="font-semibold text-[#514073]">
                    AI Coaching Feedback
                  </p>
                  <p className="mt-1 whitespace-pre-wrap">{item.feedback}</p>
                </div>
              ) : null}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function OffersPage() {
  const subnav = useInterviewSubnav();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    companyName: '',
    roleTitle: '',
    baseSalary: '',
    currency: 'USD',
    bonus: '',
    equity: '',
    benefits: '',
    location: '',
    arrangement: 'hybrid',
    growthNotes: '',
    prioritiesNote: '',
  });

  const { data = [], isLoading } = useQuery<Offer[]>({
    queryKey: ['offers', 'all'],
    queryFn: () => api('/offers'),
  });

  const create = useMutation({
    mutationFn: () =>
      api('/offers', {
        method: 'POST',
        body: {
          ...form,
          baseSalary: form.baseSalary ? Number(form.baseSalary) : null,
        },
      }),
    onSuccess: () => {
      setOpen(false);
      qc.invalidateQueries({ queryKey: ['offers'] });
      toast('Offer recorded privately');
    },
  });

  const remove = async (id: string) => {
    await api(`/offers/${id}`, { method: 'DELETE' });
    qc.invalidateQueries({ queryKey: ['offers'] });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Interviews', to: '/app/interviews' },
          { label: 'Offers' },
        ]}
        title="Offers"
        subtitle="All entered compensation and offer details remain strictly private to your account."
        subnav={subnav}
        actions={
          <>
            {data.length >= 2 ? (
              <Link to="/app/offers/compare">
                <Button variant="secondary" size="sm">
                  <Columns3 className="h-3.5 w-3.5" /> Compare offers
                </Button>
              </Link>
            ) : null}
            <Button size="sm" onClick={() => setOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Add offer
            </Button>
          </>
        }
      />

      {isLoading ? (
        <LoadingState />
      ) : data.length === 0 ? (
        <EmptyState
          icon={<Scale className="h-5 w-5" />}
          title="No offers recorded"
          description="Add received offers to evaluate compensation, growth, and priorities."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {data.map((offer) => (
            <Card key={offer.id} className="space-y-2">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-display text-base font-semibold">
                    {offer.roleTitle}
                  </h3>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    {offer.companyName} · {offer.location} · {offer.arrangement}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => remove(offer.id)}
                >
                  <Trash2 className="h-3.5 w-3.5 text-[#9F3620]" />
                </Button>
              </div>
              <p className="font-display text-xl font-bold text-[var(--forest)] tabular-nums">
                {formatCurrency(offer.baseSalary, offer.currency)}
              </p>
              <p className="text-xs text-[var(--ink-secondary)]">
                {[
                  offer.bonus ? `Bonus: ${offer.bonus}` : '',
                  offer.equity ? `Equity: ${offer.equity}` : '',
                ]
                  .filter(Boolean)
                  .join(' · ') || 'No bonus/equity entered'}
              </p>
              {offer.growthNotes ? (
                <p className="text-xs text-[var(--ink-secondary)]">
                  {offer.growthNotes}
                </p>
              ) : null}
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Record Job Offer"
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Company">
              <Input
                value={form.companyName}
                onChange={(e) =>
                  setForm({ ...form, companyName: e.target.value })
                }
              />
            </Field>
            <Field label="Role">
              <Input
                value={form.roleTitle}
                onChange={(e) =>
                  setForm({ ...form, roleTitle: e.target.value })
                }
              />
            </Field>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Field label="Base salary">
              <Input
                type="number"
                value={form.baseSalary}
                onChange={(e) =>
                  setForm({ ...form, baseSalary: e.target.value })
                }
              />
            </Field>
            <Field label="Currency">
              <Input
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value })}
              />
            </Field>
            <Field label="Arrangement">
              <Select
                value={form.arrangement}
                onChange={(e) =>
                  setForm({ ...form, arrangement: e.target.value })
                }
              >
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
                <option value="onsite">Onsite</option>
              </Select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Bonus">
              <Input
                value={form.bonus}
                onChange={(e) => setForm({ ...form, bonus: e.target.value })}
              />
            </Field>
            <Field label="Equity">
              <Input
                value={form.equity}
                onChange={(e) => setForm({ ...form, equity: e.target.value })}
              />
            </Field>
          </div>
          <Field label="Location">
            <Input
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </Field>
          <Field label="Benefits">
            <Textarea
              value={form.benefits}
              onChange={(e) => setForm({ ...form, benefits: e.target.value })}
            />
          </Field>
          <Field label="Growth opportunities">
            <Textarea
              value={form.growthNotes}
              onChange={(e) =>
                setForm({ ...form, growthNotes: e.target.value })
              }
            />
          </Field>
          <Field label="Personal priorities fit">
            <Textarea
              value={form.prioritiesNote}
              onChange={(e) =>
                setForm({ ...form, prioritiesNote: e.target.value })
              }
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
              Save privately
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function OfferComparisonPage() {
  const subnav = useInterviewSubnav();
  const { data = [], isLoading } = useQuery<Offer[]>({
    queryKey: ['offers', 'compare'],
    queryFn: () => api('/offers/compare'),
  });

  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Offers', to: '/app/offers' },
          { label: 'Compare' },
        ]}
        title="Offer Comparison"
        subtitle="Compare compensation, benefits, arrangement, growth, and personal priorities side by side."
        subnav={subnav}
      />
      {data.length === 0 ? (
        <EmptyState
          icon={<Scale className="h-5 w-5" />}
          title="No offers to compare"
          description="Add offers first to compare them side by side."
          action={
            <Link to="/app/offers">
              <Button size="sm">Add offer</Button>
            </Link>
          }
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--bg-cream)]">
                <th className="p-3 text-left text-xs font-semibold uppercase text-[var(--ink-muted)]">
                  Dimension
                </th>
                {data.map((o) => (
                  <th
                    key={o.id}
                    className="p-3 text-left font-display font-semibold"
                  >
                    {o.roleTitle}
                    <div className="text-xs font-normal text-[var(--ink-secondary)]">
                      {o.companyName}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              <tr>
                <td className="p-3 font-medium text-[var(--ink-secondary)]">
                  Base Salary
                </td>
                {data.map((o) => (
                  <td
                    key={o.id}
                    className="p-3 font-semibold text-[var(--forest)] tabular-nums"
                  >
                    {formatCurrency(o.baseSalary, o.currency)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3 font-medium text-[var(--ink-secondary)]">
                  Bonus &amp; Equity
                </td>
                {data.map((o) => (
                  <td key={o.id} className="p-3 text-xs">
                    {[o.bonus, o.equity].filter(Boolean).join(' · ') || '—'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3 font-medium text-[var(--ink-secondary)]">
                  Location &amp; Arrangement
                </td>
                {data.map((o) => (
                  <td key={o.id} className="p-3 text-xs capitalize">
                    {[o.location, o.arrangement].filter(Boolean).join(' · ') ||
                      '—'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3 font-medium text-[var(--ink-secondary)]">
                  Benefits
                </td>
                {data.map((o) => (
                  <td key={o.id} className="p-3 text-xs">
                    {o.benefits || '—'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3 font-medium text-[var(--ink-secondary)]">
                  Growth Opportunities
                </td>
                {data.map((o) => (
                  <td key={o.id} className="p-3 text-xs">
                    {o.growthNotes || '—'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3 font-medium text-[var(--ink-secondary)]">
                  Personal Priorities
                </td>
                {data.map((o) => (
                  <td key={o.id} className="p-3 text-xs">
                    {o.prioritiesNote || '—'}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
