import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Briefcase,
  Building2,
  Compass,
  Search,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../lib/api';

type SearchItem = { id: string; title: string; subtitle: string; href: string };
type SearchResults = {
  jobs: SearchItem[];
  companies: SearchItem[];
  people: SearchItem[];
  contacts: SearchItem[];
  applications: SearchItem[];
};

const QUICK_ROUTES = [
  { label: 'Overview Dashboard', href: '/app', group: 'Workspace' },
  { label: 'AI Assistant', href: '/app/ai', group: 'Workspace' },
  { label: 'Career Profile', href: '/app/career/profile', group: 'My Career' },
  {
    label: 'Job Discovery',
    href: '/app/opportunities/discover',
    group: 'Opportunities',
  },
  {
    label: 'Company Directory',
    href: '/app/companies/directory',
    group: 'Companies',
  },
  { label: 'Network Graph', href: '/app/network/graph', group: 'Network' },
  {
    label: 'Follow-ups',
    href: '/app/relationships/follow-ups',
    group: 'Relationships',
  },
  {
    label: 'Application Kanban Board',
    href: '/app/applications/board',
    group: 'Applications',
  },
  { label: 'Inbox & Drafts', href: '/app/inbox', group: 'Inbox' },
  {
    label: 'Skill Gap Analysis',
    href: '/app/development/gaps',
    group: 'Development',
  },
  {
    label: 'Interview Practice',
    href: '/app/interviews/practice',
    group: 'Interviews',
  },
  {
    label: 'AI Provider Keys',
    href: '/app/settings/ai',
    group: 'Settings',
  },
];

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) setQuery('');
    else inputRef.current?.focus();
  }, [open]);

  const { data } = useQuery<SearchResults>({
    queryKey: ['global-search', query],
    queryFn: () => api<SearchResults>(`/search?q=${encodeURIComponent(query)}`),
    enabled: open && query.trim().length >= 2,
  });

  if (!open) return null;

  const filteredQuick = QUICK_ROUTES.filter(
    (item) =>
      !query.trim() ||
      item.label.toLowerCase().includes(query.toLowerCase()) ||
      item.group.toLowerCase().includes(query.toLowerCase()),
  ).slice(0, 6);

  const go = (href: string) => {
    navigate(href);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-16 sm:pt-24">
      <button
        type="button"
        aria-label="Close search"
        className="fixed inset-0 bg-black/40"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 animate-enter w-full max-w-2xl overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3">
          <Search className="h-4 w-4 text-[var(--ink-muted)]" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search jobs, companies, people, contacts, applications, or jump to a screen..."
            className="w-full bg-transparent text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-3 space-y-4">
          {query.trim().length >= 2 && data ? (
            <>
              <ResultGroup
                icon={<Briefcase className="h-3.5 w-3.5" />}
                title="Opportunities"
                items={data.jobs}
                onPick={go}
              />
              <ResultGroup
                icon={<Building2 className="h-3.5 w-3.5" />}
                title="Companies"
                items={data.companies}
                onPick={go}
              />
              <ResultGroup
                icon={<Users className="h-3.5 w-3.5" />}
                title="People"
                items={data.people}
                onPick={go}
              />
              <ResultGroup
                icon={<UserCheck className="h-3.5 w-3.5" />}
                title="Contacts"
                items={data.contacts}
                onPick={go}
              />
              <ResultGroup
                icon={<Compass className="h-3.5 w-3.5" />}
                title="Applications"
                items={data.applications}
                onPick={go}
              />
            </>
          ) : null}

          <div>
            <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Screens &amp; Workspaces
            </p>
            <div className="space-y-0.5">
              {filteredQuick.map((item) => (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => go(item.href)}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm hover:bg-[var(--bg-cream)]"
                >
                  <div>
                    <span className="font-medium text-[var(--ink-primary)]">
                      {item.label}
                    </span>
                    <span className="ml-2 text-xs text-[var(--ink-muted)]">
                      {item.group}
                    </span>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ResultGroup({
  title,
  icon,
  items,
  onPick,
}: {
  title: string;
  icon: React.ReactNode;
  items: SearchItem[];
  onPick: (href: string) => void;
}) {
  if (items.length === 0) return null;
  return (
    <div>
      <p className="flex items-center gap-1.5 px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
        {icon}
        {title}
      </p>
      <div className="space-y-0.5">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onPick(item.href)}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left hover:bg-[var(--bg-cream)]"
          >
            <div>
              <div className="text-sm font-medium text-[var(--ink-primary)]">
                {item.title}
              </div>
              <div className="text-xs text-[var(--ink-secondary)]">
                {item.subtitle}
              </div>
            </div>
            <ArrowRight className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
          </button>
        ))}
      </div>
    </div>
  );
}
