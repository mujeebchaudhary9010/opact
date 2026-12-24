import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Briefcase,
  Building2,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  Compass,
  FileCheck2,
  Handshake,
  Mail,
  Network,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  User,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card, LoadingState } from '../../components/ui';
import {
  AiCompanionCharacter,
  LegalDocumentIllustration,
  MilestoneCharacter,
  NavigatorCharacter,
  NetworkDuoCharacter,
} from '../../components/ui/Characters';
import { api } from '../../lib/api';

const MODULES = [
  {
    name: 'Overview Briefing',
    desc: 'Daily career snapshot with profile readiness, priority actions, and upcoming schedules.',
    icon: Compass,
    bg: 'var(--sage-soft)',
    color: 'var(--forest)',
  },
  {
    name: 'Full-Access AI Assistant',
    desc: 'Personal AI strategist connected to your career profile, jobs, applications, and CV.',
    icon: Sparkles,
    bg: 'var(--indigo-soft)',
    color: 'var(--indigo)',
  },
  {
    name: 'My Career & Auto-CV',
    desc: 'Upload any PDF, DOCX, or text CV to auto-extract skills, roles, education, and projects.',
    icon: User,
    bg: 'var(--sage-soft)',
    color: 'var(--emerald)',
  },
  {
    name: 'Live & Scored Opportunities',
    desc: 'Sync live authorized job feeds and evaluate explainable 6-dimension compatibility.',
    icon: Briefcase,
    bg: 'var(--sapphire-soft)',
    color: 'var(--sapphire)',
  },
  {
    name: 'Company Intelligence',
    desc: 'Explore company profiles, departments, open roles, and interactive org structures.',
    icon: Building2,
    bg: 'var(--teal-soft)',
    color: 'var(--teal)',
  },
  {
    name: 'Multi-User Network',
    desc: 'Discover real OPACT members, send connection requests, and explore your relationship graph.',
    icon: Network,
    bg: 'var(--amber-soft)',
    color: 'var(--amber)',
  },
  {
    name: 'Relationship CRM',
    desc: 'Maintain mentors and peers with interaction timelines, warmth tiers, and follow-up reminders.',
    icon: Handshake,
    bg: 'var(--coral-soft)',
    color: 'var(--coral)',
  },
  {
    name: 'Application Kanban',
    desc: '7-stage visual pipeline with document attachments, deadlines, and conversion analytics.',
    icon: FileCheck2,
    bg: 'var(--lavender-soft)',
    color: 'var(--lavender)',
  },
  {
    name: 'Inbox & Gmail Sync',
    desc: 'Log outreach, draft messages with AI, and optionally connect Gmail via OAuth.',
    icon: Mail,
    bg: 'var(--sapphire-soft)',
    color: 'var(--sapphire)',
  },
  {
    name: 'Career Development',
    desc: 'Self-assess skills, uncover target-role skill gaps, and follow a structured learning roadmap.',
    icon: TrendingUp,
    bg: 'var(--sage-soft)',
    color: 'var(--emerald)',
  },
  {
    name: 'Interviews & Private Offers',
    desc: 'Prep behavioral and technical questions, practice answers, and compare offers side by side.',
    icon: CalendarCheck,
    bg: 'var(--indigo-soft)',
    color: 'var(--indigo)',
  },
];

const FAQS = [
  {
    q: 'Do I need an AI API key to use OPACT?',
    a: 'No. Every core module — career records, live job discovery, compatibility scoring, company exploration, networking, relationships, Kanban applications, and offer comparison — works completely without an AI key. When you add your own Gemini, Groq, or OpenRouter key, AI chat, automatic CV extraction, and writing assistance activate immediately.',
  },
  {
    q: 'How is OPACT multi-user like a professional network?',
    a: 'Registered members with discoverable profiles appear in the People Directory and Suggested Connections. You can view profiles, send connection requests, receive notifications, and build an interactive network graph alongside your private contacts.',
  },
  {
    q: 'Where do job listings come from?',
    a: 'OPACT brings together verified live public job boards, openings you save from company career pages, and starter sample listings.',
  },
  {
    q: 'How are my AI keys and connected accounts protected?',
    a: 'All personal AI keys and connected email tokens are encrypted privately on the server and are never exposed to other users or browsers.',
  },
];

export function WelcomePage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      {/* Sticky Navigation */}
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg-surface)]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--forest)] to-[var(--teal)] text-white shadow-sm">
              <Compass className="h-5 w-5" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight">
              OPACT
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-[var(--ink-secondary)] md:flex">
            <a href="#modules" className="hover:text-[var(--ink-primary)]">
              Modules
            </a>
            <a href="#ai-cv" className="hover:text-[var(--ink-primary)]">
              AI &amp; Auto-CV
            </a>
            <a href="#network" className="hover:text-[var(--ink-primary)]">
              Multi-User Network
            </a>
            <a href="#pricing" className="hover:text-[var(--ink-primary)]">
              Plans
            </a>
            <a href="#faq" className="hover:text-[var(--ink-primary)]">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link to="/login">
              <Button variant="ghost" size="sm">
                Sign in
              </Button>
            </Link>
            <Link to="/register">
              <Button size="sm">Create workspace</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[var(--border)] bg-gradient-to-br from-[#EEF2FF] via-[#F6F8FC] to-[#ECFDF5] animate-gradient">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-8 sm:py-20">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-6 animate-enter">
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--indigo)]/25 bg-[var(--indigo-soft)] px-3.5 py-1 text-xs font-semibold text-[var(--indigo)]">
                <Sparkles className="h-3.5 w-3.5" />
                Multi-User Career &amp; Professional Network Operating System
              </div>
              <h1 className="font-display text-4xl font-bold leading-[1.12] tracking-tight sm:text-5xl">
                Build your career identity, explore live roles, and grow real
                connections.
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-[var(--ink-secondary)]">
                OPACT unifies auto-extracted CV profiles, live job feeds with
                transparent compatibility scoring, company org intelligence,
                multi-user networking, Kanban applications, Gmail sync, and an
                unrestricted Bring-Your-Own-Key AI strategist — all in one calm,
                colorful workspace.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link to="/register">
                  <Button size="lg">
                    Get started free <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/login">
                  <Button variant="secondary" size="lg">
                    Sign in with Google or Email
                  </Button>
                </Link>
              </div>
              <div className="grid gap-3 pt-4 sm:grid-cols-3">
                {[
                  {
                    label: 'Auto-CV Extraction',
                    detail:
                      'Upload PDF/DOCX to populate skills, roles & projects.',
                    tone: 'emerald' as const,
                  },
                  {
                    label: 'Full-Access AI',
                    detail: 'Personal career advisor with full context.',
                    tone: 'indigo' as const,
                  },
                  {
                    label: 'Live Job Sync',
                    detail: 'Fresh roles synced directly into your workspace.',
                    tone: 'sapphire' as const,
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl border border-[var(--border)] bg-[var(--bg-surface)]/90 p-3.5 shadow-xs card-lift"
                  >
                    <Badge tone={item.tone}>{item.label}</Badge>
                    <p className="mt-1.5 text-xs text-[var(--ink-secondary)]">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-[var(--border)] bg-[var(--bg-surface)] p-5 shadow-xl card-lift">
                <NavigatorCharacter />
                <div className="mt-3 flex items-center justify-between border-t border-[var(--border)] pt-3 text-xs text-[var(--ink-secondary)]">
                  <span className="flex items-center gap-1.5 font-medium text-[var(--forest)]">
                    <ShieldCheck className="h-4 w-4 text-[var(--emerald)]" />
                    Private Encrypted Workspace
                  </span>
                  <span>11 Dedicated Workspaces</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Complete 11 Modules Grid */}
      <section id="modules" className="mx-auto max-w-6xl px-4 py-16 sm:px-8">
        <div className="max-w-2xl space-y-2 mb-10">
          <Badge tone="teal">One Screen = One Purpose</Badge>
          <h2 className="font-display text-3xl font-bold">
            Every career workflow in its own dedicated workspace
          </h2>
          <p className="text-sm text-[var(--ink-secondary)]">
            No cluttered mega-dashboards. Navigate cleanly from overview
            snapshots into deep, focused screens.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <Card key={mod.name} className="card-lift space-y-3">
                <div
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl"
                  style={{ backgroundColor: mod.bg, color: mod.color }}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-base font-semibold">
                  {mod.name}
                </h3>
                <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {mod.desc}
                </p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* AI & Auto-CV Showcase */}
      <section
        id="ai-cv"
        className="border-y border-[var(--border)] bg-[var(--bg-surface)] py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-8 grid gap-10 lg:grid-cols-2 items-center">
          <Card className="bg-gradient-to-br from-[#EEF2FF] to-[#F5F3FF] border-[var(--indigo)]/20 p-6 flex flex-col sm:flex-row items-center gap-6">
            <AiCompanionCharacter className="w-44 h-44 shrink-0 animate-float" />
            <div className="space-y-2">
              <Badge tone="indigo">Unrestricted AI Access</Badge>
              <h3 className="font-display text-xl font-semibold">
                Your AI strategist sees your full career picture
              </h3>
              <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                Ask anything freely — role fit, salary negotiation, CV
                positioning, interview coaching, or networking strategy —
                without rigid category locks. Connect your preferred AI provider
                anytime.
              </p>
            </div>
          </Card>

          <Card className="bg-gradient-to-br from-[#ECFDF5] to-[#F0FDFA] border-[var(--emerald)]/20 p-6 flex flex-col sm:flex-row items-center gap-6">
            <MilestoneCharacter className="w-48 h-40 shrink-0 animate-float-gentle" />
            <div className="space-y-2">
              <Badge tone="emerald">Instant CV Auto-Extraction</Badge>
              <h3 className="font-display text-xl font-semibold">
                Drop a CV, populate your whole profile
              </h3>
              <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                Upload a PDF, DOCX, Markdown, or text CV. OPACT extracts your
                contact details, headline, summary, skills, experience,
                education, and projects directly into your structured career
                profile.
              </p>
            </div>
          </Card>
        </div>
      </section>

      {/* Multi-User Network Showcase */}
      <section id="network" className="mx-auto max-w-6xl px-4 py-16 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-12 items-center">
          <div className="lg:col-span-5 flex justify-center">
            <NetworkDuoCharacter className="w-80 h-56 animate-float" />
          </div>
          <div className="lg:col-span-7 space-y-4">
            <Badge tone="amber">Multi-User Professional Network</Badge>
            <h2 className="font-display text-3xl font-bold">
              Connect with real members, track relationships, and sync email
            </h2>
            <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
              Discover other professionals on OPACT, send connection requests,
              map your interactive network graph, schedule follow-ups in your
              Relationship CRM, and connect your Google inbox cleanly.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link to="/register">
                <Button>Join the network</Button>
              </Link>
              <Link to="/login">
                <Button variant="secondary">Sign in</Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section
        id="pricing"
        className="border-t border-[var(--border)] bg-[var(--bg-cream)]/60 py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-8">
          <div className="text-center max-w-xl mx-auto mb-10 space-y-2">
            <Badge tone="lavender">Simple Freemium Model</Badge>
            <h2 className="font-display text-3xl font-bold">
              Start completely free with your own AI key
            </h2>
          </div>
          <div className="grid gap-5 sm:grid-cols-3">
            {[
              {
                name: 'Free',
                price: '$0',
                desc: 'Full individual workspace with personal AI integration.',
                items: [
                  'Full Career Profile & Auto-CV',
                  'Live Job Feeds & Scoring',
                  'Multi-User Network & CRM',
                  'Kanban, Interviews & Offers',
                  'Personal AI Assistant Access',
                ],
                featured: true,
              },
              {
                name: 'Plus',
                price: '$12/mo',
                desc: 'Reserved for upcoming collaborative workspaces.',
                items: [
                  'Everything in Free',
                  'Shared mentor spaces',
                  'Extended cloud storage',
                ],
                featured: false,
              },
              {
                name: 'Pro',
                price: '$29/mo',
                desc: 'Reserved for teams and career coaching cohorts.',
                items: [
                  'Everything in Plus',
                  'Organization charts',
                  'Admin seat controls',
                ],
                featured: false,
              },
            ].map((plan) => (
              <Card
                key={plan.name}
                className={`flex flex-col justify-between space-y-5 ${plan.featured ? 'border-2 border-[var(--forest)] shadow-md' : ''}`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-lg font-bold">
                      {plan.name}
                    </h3>
                    {plan.featured ? (
                      <Badge tone="emerald">Available Now</Badge>
                    ) : null}
                  </div>
                  <p className="mt-2 font-display text-3xl font-bold tabular-nums">
                    {plan.price}
                  </p>
                  <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                    {plan.desc}
                  </p>
                  <ul className="mt-4 space-y-2 text-xs">
                    {plan.items.map((item) => (
                      <li key={item} className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-[var(--emerald)] shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link to="/register">
                  <Button
                    variant={plan.featured ? 'primary' : 'secondary'}
                    className="w-full"
                  >
                    Create Free Account
                  </Button>
                </Link>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-4 py-16 sm:px-8">
        <h2 className="font-display text-2xl font-bold text-center mb-8">
          Frequently Asked Questions
        </h2>
        <div className="space-y-3">
          {FAQS.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <Card key={faq.q} className="p-0 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between px-5 py-4 text-left font-display text-sm font-semibold"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                {isOpen ? (
                  <p className="border-t border-[var(--border)] px-5 py-3.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {faq.a}
                  </p>
                ) : null}
              </Card>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[var(--border)] bg-[var(--bg-surface)] py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-[var(--ink-secondary)] sm:flex-row sm:px-8">
          <div className="flex items-center gap-2 font-semibold text-[var(--ink-primary)]">
            <Compass className="h-4 w-4 text-[var(--forest)]" />
            <span>
              OPACT — Career &amp; Professional Network Operating System
            </span>
          </div>
          <div className="flex items-center gap-5">
            <Link
              to="/terms"
              className="hover:text-[var(--ink-primary)] hover:underline"
            >
              Terms &amp; Conditions
            </Link>
            <Link
              to="/privacy"
              className="hover:text-[var(--ink-primary)] hover:underline"
            >
              Privacy Policy
            </Link>
            <Link
              to="/login"
              className="hover:text-[var(--ink-primary)] hover:underline"
            >
              Sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function parseLegalSections(raw: string) {
  const lines = raw.split(/\r?\n/);
  const blocks: { heading: string; paragraphs: string[] }[] = [];
  let current: { heading: string; paragraphs: string[] } | null = null;
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith('# ')) continue; // Main title shown in hero banner
    if (trimmed.startsWith('## ')) {
      if (current) blocks.push(current);
      current = { heading: trimmed.replace(/^##\s+/, ''), paragraphs: [] };
    } else if (/^Last updated:/i.test(trimmed)) {
    } else {
      if (!current) current = { heading: 'Overview', paragraphs: [] };
      current.paragraphs.push(trimmed);
    }
  }
  if (current) blocks.push(current);
  return blocks;
}

export function LegalDocumentPage({ slug }: { slug: 'terms' | 'privacy' }) {
  const { data, isLoading } = useQuery<{
    title: string;
    content: string;
    updatedAt: string;
  }>({
    queryKey: ['public', 'legal', slug],
    queryFn: () => api(`/public/legal/${slug}`),
  });

  const sections = parseLegalSections(data?.content || '');

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] px-4 py-10 sm:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 font-display text-lg font-bold text-[var(--ink-primary)]"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--forest)] to-[var(--teal)] text-white">
              <Compass className="h-4 w-4" />
            </div>
            OPACT
          </Link>
          <div className="flex items-center gap-2">
            <Link
              to={slug === 'terms' ? '/privacy' : '/terms'}
              className="text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] px-3 py-1.5"
            >
              {slug === 'terms' ? 'Privacy Policy' : 'Terms & Conditions'}
            </Link>
            <Link to="/register">
              <Button size="sm">Create workspace</Button>
            </Link>
          </div>
        </div>

        {isLoading ? (
          <Card className="p-8">
            <LoadingState label="Loading document..." />
          </Card>
        ) : (
          <div className="space-y-6 animate-enter">
            {/* Visual Banner */}
            <Card className="overflow-hidden border-[var(--border)] bg-gradient-to-br from-[#EEF2FF] via-[#FFFFFF] to-[#ECFDF5] p-6 sm:p-8">
              <div className="flex flex-col-reverse items-center justify-between gap-6 sm:flex-row">
                <div className="space-y-2.5">
                  <Badge tone={slug === 'privacy' ? 'indigo' : 'emerald'}>
                    {slug === 'privacy'
                      ? 'Trust & Data Protection'
                      : 'Platform Agreement'}
                  </Badge>
                  <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--ink-primary)]">
                    {data?.title}
                  </h1>
                  <p className="text-sm text-[var(--ink-secondary)] max-w-lg">
                    {slug === 'privacy'
                      ? 'Clear explanation of how your career records, private notes, and connected services stay under your control.'
                      : 'Clear guidelines on using OPACT workspaces, career profiles, and multi-user networking responsibly.'}
                  </p>
                  <div className="pt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--ink-muted)]">
                    <span className="rounded-full bg-[var(--bg-surface)] border border-[var(--border)] px-3 py-1 font-medium">
                      Effective Date: {data?.updatedAt?.slice(0, 10)}
                    </span>
                    <span className="rounded-full bg-[var(--bg-surface)] border border-[var(--border)] px-3 py-1 font-medium">
                      {sections.length} Sections
                    </span>
                  </div>
                </div>
                <LegalDocumentIllustration
                  kind={slug}
                  className="w-52 h-40 shrink-0"
                />
              </div>
            </Card>

            {/* Quick Section Pills */}
            {sections.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {sections.map((sec, idx) => (
                  <a
                    key={sec.heading}
                    href={`#legal-sec-${idx}`}
                    className="rounded-full border border-[var(--border)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--indigo)] hover:text-[var(--indigo)] transition-colors"
                  >
                    {sec.heading}
                  </a>
                ))}
              </div>
            ) : null}

            {/* Formatted Section Cards */}
            <div className="space-y-4">
              {sections.map((sec, idx) => (
                <div key={sec.heading} id={`legal-sec-${idx}`}>
                  <Card className="p-6 space-y-3 card-lift">
                    <div className="flex items-center gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--indigo-soft)] font-display text-xs font-bold text-[var(--indigo)]">
                        {idx + 1}
                      </span>
                      <h2 className="font-display text-lg font-semibold text-[var(--ink-primary)]">
                        {sec.heading}
                      </h2>
                    </div>
                    <div className="space-y-2.5 pl-10 text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {sec.paragraphs.map((p) => {
                        const pKey = `${sec.heading}-${p.slice(0, 32)}`;
                        return p.startsWith('- ') || p.startsWith('* ') ? (
                          <div key={pKey} className="flex items-start gap-2">
                            <CheckCircle2 className="mt-1 h-3.5 w-3.5 shrink-0 text-[var(--emerald)]" />
                            <span>{p.slice(2)}</span>
                          </div>
                        ) : (
                          <p key={pKey}>{p}</p>
                        );
                      })}
                    </div>
                  </Card>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
