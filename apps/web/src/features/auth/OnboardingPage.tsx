import { Check, FileUp, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  cx,
  ErrorBanner,
  Field,
  Input,
  Textarea,
} from '../../components/ui';
import { toast } from '../../components/ui/toast';
import { ApiError, api } from '../../lib/api';
import { useInvalidateSession, useSession } from '../../lib/auth';

const IDENTITIES = [
  {
    id: 'student',
    label: 'University Student',
    desc: 'Preparing internships, projects, and early career clarity.',
  },
  {
    id: 'graduate',
    label: 'Recent Graduate',
    desc: 'Transitioning from study into your first full-time roles.',
  },
  {
    id: 'seeker',
    label: 'Job Seeker',
    desc: 'Actively evaluating roles, companies, and applications.',
  },
  {
    id: 'employed',
    label: 'Employed Professional',
    desc: 'Tracking growth, relationships, and selective opportunities.',
  },
  {
    id: 'explorer',
    label: 'Career Explorer',
    desc: 'Mapping new industries, skill gaps, and long-term options.',
  },
] as const;

export function OnboardingPage() {
  const { data: session } = useSession();
  const invalidate = useInvalidateSession();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [identityType, setIdentityType] = useState<string>('seeker');
  const [fullName, setFullName] = useState(session?.profile?.fullName || '');
  const [location, setLocation] = useState(session?.profile?.location || '');
  const [headline, setHeadline] = useState(session?.profile?.headline || '');
  const [educationSummary, setEducationSummary] = useState('');
  const [experienceSummary, setExperienceSummary] = useState('');
  const [skillsText, setSkillsText] = useState('');

  const [desiredRolesText, setDesiredRolesText] = useState('');
  const [industriesText, setIndustriesText] = useState('');
  const [locationsText, setLocationsText] = useState('');
  const [salaryMin, setSalaryMin] = useState('');
  const [salaryMax, setSalaryMax] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [employmentTypes, setEmploymentTypes] = useState<string[]>([
    'full_time',
  ]);
  const [arrangements, setArrangements] = useState<string[]>([
    'hybrid',
    'remote',
  ]);

  const [cvText, setCvText] = useState('');
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [cvPreview, setCvPreview] = useState<{
    fileId: string | null;
    hints: {
      possibleName: string;
      possibleHeadline: string;
      skills: string[];
      excerpt: string;
    };
  } | null>(null);
  const [cvReviewAccepted, setCvReviewAccepted] = useState(false);
  const [autoExtracting, setAutoExtracting] = useState(false);

  const handleAutoExtractFull = async () => {
    if (!cvFile && !cvText.trim()) {
      setError('Select a CV file or paste CV text first.');
      return;
    }
    setError('');
    setAutoExtracting(true);
    try {
      const form = new FormData();
      if (cvFile) form.append('file', cvFile);
      if (cvText.trim()) form.append('text', cvText.trim());
      const res = await api<{
        method: 'ai' | 'parser';
        added: {
          skillsAdded: number;
          experiencesAdded: number;
          educationAdded: number;
          projectsAdded: number;
          certificationsAdded: number;
        };
      }>('/career/cv/extract-and-save', { method: 'POST', body: form });
      setCvReviewAccepted(true);
      toast(
        'CV auto-extracted to your profile',
        `Saved ${res.added.skillsAdded} skills, ${res.added.experiencesAdded} experiences, ${res.added.educationAdded} education, ${res.added.projectsAdded} projects (${res.method === 'ai' ? 'AI Extraction' : 'Smart Parser'}).`,
      );
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to auto-extract CV.',
      );
    } finally {
      setAutoExtracting(false);
    }
  };

  const [goalsText, setGoalsText] = useState('');
  const [aiProfileConsent, setAiProfileConsent] = useState(true);

  const parseCsv = (val: string) =>
    val
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

  const toggleItem = (
    list: string[],
    setter: (next: string[]) => void,
    value: string,
  ) => {
    setter(
      list.includes(value) ? list.filter((i) => i !== value) : [...list, value],
    );
  };

  const handleCvPreview = async () => {
    setError('');
    try {
      const form = new FormData();
      if (cvFile) form.append('file', cvFile);
      if (cvText.trim()) form.append('text', cvText.trim());
      const res = await api<{
        fileId: string | null;
        hints: {
          possibleName: string;
          possibleHeadline: string;
          skills: string[];
          excerpt: string;
        };
      }>('/career/cv/preview', { method: 'POST', body: form });
      setCvPreview(res);
      setCvReviewAccepted(false);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to extract CV suggestions.',
      );
    }
  };

  const applyCvSuggestions = async () => {
    if (!cvPreview) return;
    if (!fullName && cvPreview.hints.possibleName)
      setFullName(cvPreview.hints.possibleName);
    if (!headline && cvPreview.hints.possibleHeadline)
      setHeadline(cvPreview.hints.possibleHeadline);
    const mergedSkills = Array.from(
      new Set([...parseCsv(skillsText), ...cvPreview.hints.skills]),
    );
    setSkillsText(mergedSkills.join(', '));
    await api('/career/cv/apply', {
      method: 'POST',
      body: {
        fullName: !fullName ? cvPreview.hints.possibleName : undefined,
        headline: !headline ? cvPreview.hints.possibleHeadline : undefined,
        skills: cvPreview.hints.skills,
        fileId: cvPreview.fileId,
      },
    });
    setCvReviewAccepted(true);
    toast(
      'CV suggestions applied',
      'Existing fields were preserved where already filled.',
    );
  };

  const finishOnboarding = async () => {
    setError('');
    setSubmitting(true);
    try {
      await api('/career/onboarding', {
        method: 'POST',
        body: {
          identityType,
          fullName:
            fullName.trim() || session?.profile?.fullName || 'OPACT Member',
          location: location.trim(),
          headline: headline.trim(),
          educationSummary: educationSummary.trim(),
          experienceSummary: experienceSummary.trim(),
          skills: parseCsv(skillsText),
          desiredRoles: parseCsv(desiredRolesText),
          industries: parseCsv(industriesText),
          locations: parseCsv(locationsText),
          salaryMin: salaryMin ? Number(salaryMin) : null,
          salaryMax: salaryMax ? Number(salaryMax) : null,
          currency,
          employmentTypes,
          arrangements,
          goals: goalsText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
          aiProfileConsent,
        },
      });
      await invalidate();
      toast(
        'Workspace ready',
        'Your personalized OPACT career workspace is live.',
      );
      navigate('/app');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Failed to save onboarding details.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--emerald)]">
              Step {step} of 6
            </p>
            <h1 className="font-display text-2xl font-semibold text-[var(--ink-primary)]">
              Initial Career Setup
            </h1>
          </div>
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <span
                key={n}
                className={cx(
                  'h-2 rounded-full transition-all',
                  n === step
                    ? 'w-7 bg-[var(--forest)]'
                    : n < step
                      ? 'w-3 bg-[var(--emerald)]'
                      : 'w-3 bg-[var(--border-strong)]',
                )}
              />
            ))}
          </div>
        </div>

        {error ? <ErrorBanner message={error} /> : null}

        <Card className="p-6 sm:p-8 space-y-6">
          {step === 1 ? (
            <div className="space-y-4">
              <h2 className="font-display text-lg font-semibold">
                1. Select your professional identity
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {IDENTITIES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setIdentityType(item.id)}
                    className={cx(
                      'rounded-xl border p-4 text-left transition-all',
                      identityType === item.id
                        ? 'border-[var(--forest)] bg-[var(--sage-soft)]/50 ring-1 ring-[var(--forest)]'
                        : 'border-[var(--border)] hover:border-[var(--border-strong)]',
                    )}
                  >
                    <p className="text-sm font-semibold text-[var(--ink-primary)]">
                      {item.label}
                    </p>
                    <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                      {item.desc}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="space-y-4">
              <h2 className="font-display text-lg font-semibold">
                2. Profile information
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name">
                  <Input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Maya Lin"
                  />
                </Field>
                <Field label="Location">
                  <Input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Lisbon, Portugal"
                  />
                </Field>
              </div>
              <Field label="Professional headline">
                <Input
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="Product Engineer · TypeScript & Design Systems"
                />
              </Field>
              <Field label="Skills (comma-separated)">
                <Input
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  placeholder="TypeScript, React, Accessibility, Product Strategy"
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Education summary">
                  <Textarea
                    value={educationSummary}
                    onChange={(e) => setEducationSummary(e.target.value)}
                    placeholder="B.S. Computer Science, University of..."
                  />
                </Field>
                <Field label="Experience summary">
                  <Textarea
                    value={experienceSummary}
                    onChange={(e) => setExperienceSummary(e.target.value)}
                    placeholder="6 years building collaborative web applications..."
                  />
                </Field>
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="space-y-4">
              <h2 className="font-display text-lg font-semibold">
                3. Career preferences
              </h2>
              <Field label="Desired roles (comma-separated)">
                <Input
                  value={desiredRolesText}
                  onChange={(e) => setDesiredRolesText(e.target.value)}
                  placeholder="Product engineer, Frontend architect"
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Industries (comma-separated)">
                  <Input
                    value={industriesText}
                    onChange={(e) => setIndustriesText(e.target.value)}
                    placeholder="Software, Climate"
                  />
                </Field>
                <Field label="Preferred locations (comma-separated)">
                  <Input
                    value={locationsText}
                    onChange={(e) => setLocationsText(e.target.value)}
                    placeholder="Lisbon, Remote"
                  />
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Min salary">
                  <Input
                    type="number"
                    value={salaryMin}
                    onChange={(e) => setSalaryMin(e.target.value)}
                    placeholder="75000"
                  />
                </Field>
                <Field label="Max salary">
                  <Input
                    type="number"
                    value={salaryMax}
                    onChange={(e) => setSalaryMax(e.target.value)}
                    placeholder="110000"
                  />
                </Field>
                <Field label="Currency">
                  <Input
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    placeholder="USD"
                  />
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--ink-secondary)]">
                    Employment type
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {['full_time', 'part_time', 'contract', 'internship'].map(
                      (item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() =>
                            toggleItem(
                              employmentTypes,
                              setEmploymentTypes,
                              item,
                            )
                          }
                          className={cx(
                            'rounded-lg border px-3 py-1.5 text-xs font-medium capitalize',
                            employmentTypes.includes(item)
                              ? 'border-[var(--forest)] bg-[var(--forest)] text-white'
                              : 'border-[var(--border)] bg-[var(--bg-cream)] text-[var(--ink-secondary)]',
                          )}
                        >
                          {item.replace('_', ' ')}
                        </button>
                      ),
                    )}
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--ink-secondary)]">
                    Work arrangement
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {['remote', 'hybrid', 'onsite'].map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() =>
                          toggleItem(arrangements, setArrangements, item)
                        }
                        className={cx(
                          'rounded-lg border px-3 py-1.5 text-xs font-medium capitalize',
                          arrangements.includes(item)
                            ? 'border-[var(--forest)] bg-[var(--forest)] text-white'
                            : 'border-[var(--border)] bg-[var(--bg-cream)] text-[var(--ink-secondary)]',
                        )}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {step === 4 ? (
            <div className="space-y-4">
              <h2 className="font-display text-lg font-semibold">
                4. CV import &amp; review (optional)
              </h2>
              <p className="text-sm text-[var(--ink-secondary)]">
                Upload a PDF, Markdown, or text CV — or paste text below. You
                will review extracted hints before applying anything.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-cream)] px-3 py-2 text-xs font-medium hover:bg-[var(--bg-surface)]">
                  <FileUp className="h-4 w-4 text-[var(--forest)]" />
                  <span>{cvFile ? cvFile.name : 'Choose CV file'}</span>
                  <input
                    type="file"
                    accept=".pdf,.txt,.md,.docx"
                    className="hidden"
                    onChange={(e) => setCvFile(e.target.files?.[0] || null)}
                  />
                </label>
                <Button
                  size="sm"
                  onClick={handleAutoExtractFull}
                  loading={autoExtracting}
                >
                  Auto-Extract &amp; Save Full Profile
                </Button>
                <Button variant="secondary" size="sm" onClick={handleCvPreview}>
                  Preview Hints
                </Button>
              </div>
              <Field label="Or paste CV text">
                <Textarea
                  value={cvText}
                  onChange={(e) => setCvText(e.target.value)}
                  placeholder="Paste plain text from your CV (e.g. Skills: TypeScript, React, SQL)"
                />
              </Field>
              {cvPreview ? (
                <div className="rounded-xl border border-[var(--sage)] bg-[var(--sage-soft)]/50 p-4 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[var(--forest)]">
                    Extracted Review (Nothing saved yet)
                  </p>
                  <p className="text-xs text-[var(--ink-primary)]">
                    <strong>Possible name:</strong>{' '}
                    {cvPreview.hints.possibleName || 'None detected'}
                  </p>
                  <p className="text-xs text-[var(--ink-primary)]">
                    <strong>Possible headline:</strong>{' '}
                    {cvPreview.hints.possibleHeadline || 'None detected'}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {cvPreview.hints.skills.map((s) => (
                      <Badge key={s} tone="emerald">
                        {s}
                      </Badge>
                    ))}
                  </div>
                  <div className="pt-2">
                    <Button
                      size="sm"
                      onClick={applyCvSuggestions}
                      disabled={cvReviewAccepted}
                    >
                      {cvReviewAccepted
                        ? 'Applied safely'
                        : 'Apply suggestions to empty fields'}
                    </Button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {step === 5 ? (
            <div className="space-y-4">
              <h2 className="font-display text-lg font-semibold">
                5. Career goals &amp; AI privacy
              </h2>
              <Field label="Career goals (one per line)">
                <Textarea
                  value={goalsText}
                  onChange={(e) => setGoalsText(e.target.value)}
                  placeholder={
                    'Transition into senior product engineering\nBuild 3 strong relationships in climate tech'
                  }
                />
              </Field>
              <label className="flex items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg-cream)]/60 p-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={aiProfileConsent}
                  onChange={(e) => setAiProfileConsent(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[var(--forest)]"
                />
                <div className="text-xs text-[var(--ink-secondary)]">
                  <p className="font-semibold text-[var(--ink-primary)]">
                    Allow AI Assistant to read selected profile context
                    (optional)
                  </p>
                  <p className="mt-1">
                    Only relevant profile context is shared when you connect a
                    personal AI key. You can change this anytime in Privacy
                    Settings.
                  </p>
                </div>
              </label>
            </div>
          ) : null}

          {step === 6 ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-[var(--emerald)]">
                <Sparkles className="h-5 w-5" />
                <h2 className="font-display text-lg font-semibold text-[var(--ink-primary)]">
                  6. Ready to generate your OPACT workspace
                </h2>
              </div>
              <div className="grid gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg-cream)]/60 p-4 text-sm sm:grid-cols-2">
                <div>
                  <span className="text-xs text-[var(--ink-muted)]">
                    Identity
                  </span>
                  <p className="font-medium capitalize">{identityType}</p>
                </div>
                <div>
                  <span className="text-xs text-[var(--ink-muted)]">
                    Name &amp; Location
                  </span>
                  <p className="font-medium">
                    {fullName || 'Not set'} · {location || 'Unspecified'}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-[var(--ink-muted)]">
                    Skills captured
                  </span>
                  <p className="font-medium">
                    {parseCsv(skillsText).length} skills
                  </p>
                </div>
                <div>
                  <span className="text-xs text-[var(--ink-muted)]">
                    Target roles
                  </span>
                  <p className="font-medium">{desiredRolesText || 'Open'}</p>
                </div>
              </div>
              <p className="text-xs text-[var(--ink-secondary)]">
                Everything here can be edited anytime inside{' '}
                <strong>My Career</strong>.
              </p>
            </div>
          ) : null}

          <div className="flex items-center justify-between border-t border-[var(--border)] pt-4">
            <Button
              variant="ghost"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
            >
              Back
            </Button>
            {step < 6 ? (
              <Button onClick={() => setStep((s) => Math.min(6, s + 1))}>
                Continue
              </Button>
            ) : (
              <Button onClick={finishOnboarding} loading={submitting}>
                <Check className="h-4 w-4" />
                Launch workspace
              </Button>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
