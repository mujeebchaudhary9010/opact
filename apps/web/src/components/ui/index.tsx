import { AlertCircle, ChevronRight, Loader2, X } from 'lucide-react';
import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';

export function cx(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className,
  children,
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}) {
  const variants: Record<ButtonVariant, string> = {
    primary:
      'bg-[var(--forest)] text-white hover:bg-[var(--forest-hover)] border border-transparent shadow-xs',
    secondary:
      'bg-[var(--bg-surface)] text-[var(--ink-primary)] border border-[var(--border-strong)] hover:bg-[var(--bg-cream)]',
    ghost:
      'bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-cream)] hover:text-[var(--ink-primary)]',
    danger:
      'bg-[var(--coral-soft)] text-[#9F3620] border border-[var(--coral)]/40 hover:bg-[var(--coral)]/20',
  };
  const sizes: Record<ButtonSize, string> = {
    sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
    md: 'h-9.5 px-4 text-sm rounded-lg gap-2',
    lg: 'h-11 px-5 text-sm rounded-xl gap-2',
  };
  return (
    <button
      disabled={disabled || loading}
      className={cx(
        'inline-flex items-center justify-center font-medium transition-colors cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
      {children}
    </button>
  );
}

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="block space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-semibold tracking-wide text-[var(--ink-secondary)] uppercase">
          {label}
        </span>
        {hint ? (
          <span className="text-xs text-[var(--ink-muted)]">{hint}</span>
        ) : null}
      </div>
      {children}
      {error ? <p className="text-xs text-[#B3432B]">{error}</p> : null}
    </div>
  );
}

const inputBase =
  'w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--emerald)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]/15 transition';

export function Input({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx(inputBase, className)} {...props} />;
}

export function Textarea({
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cx(inputBase, 'min-h-[92px] resize-y', className)}
      {...props}
    />
  );
}

export function Select({
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cx(inputBase, 'cursor-pointer', className)} {...props}>
      {children}
    </select>
  );
}

export function Card({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cx(
        'rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)] density-pad',
        className,
      )}
    >
      {children}
    </div>
  );
}

export type BadgeTone =
  | 'neutral'
  | 'forest'
  | 'emerald'
  | 'sage'
  | 'indigo'
  | 'sapphire'
  | 'teal'
  | 'amber'
  | 'coral'
  | 'lavender';

export function Badge({
  tone = 'neutral',
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}) {
  const tones: Record<BadgeTone, string> = {
    neutral:
      'bg-[var(--bg-cream)] text-[var(--ink-secondary)] border-[var(--border)]',
    forest: 'bg-[var(--forest)] text-white border-transparent',
    emerald:
      'bg-[var(--sage-soft)] text-[var(--forest)] border-[var(--sage)]/60',
    sage: 'bg-[var(--sage-soft)] text-[var(--ink-primary)] border-[var(--sage)]',
    indigo:
      'bg-[var(--indigo-soft)] text-[var(--indigo)] border-[var(--indigo)]/30',
    sapphire:
      'bg-[var(--sapphire-soft)] text-[var(--sapphire)] border-[var(--sapphire)]/30',
    teal: 'bg-[var(--teal-soft)] text-[var(--teal)] border-[var(--teal)]/35',
    amber: 'bg-[var(--amber-soft)] text-[#92400E] border-[var(--amber)]/40',
    coral: 'bg-[var(--coral-soft)] text-[#9F1239] border-[var(--coral)]/40',
    lavender:
      'bg-[var(--lavender-soft)] text-[#5B21B6] border-[var(--lavender)]/35',
  };
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatCard({
  label,
  value,
  hint,
  accent,
  to,
}: {
  label: string;
  value: string | number;
  hint?: string;
  accent?: string;
  to?: string;
}) {
  const content = (
    <Card className="h-full transition-colors hover:border-[var(--border-strong)]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
          {label}
        </span>
        {accent ? (
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: accent }}
          />
        ) : null}
      </div>
      <div className="mt-2 font-display text-2xl font-semibold text-[var(--ink-primary)] tabular-nums">
        {value}
      </div>
      {hint ? (
        <p className="mt-1 text-xs text-[var(--ink-secondary)]">{hint}</p>
      ) : null}
    </Card>
  );
  return to ? (
    <Link to={to} className="block">
      {content}
    </Link>
  ) : (
    content
  );
}

export function PageHeader({
  breadcrumbs,
  title,
  subtitle,
  actions,
  subnav,
}: {
  breadcrumbs?: { label: string; to?: string }[];
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  subnav?: { label: string; to: string; active?: boolean }[];
}) {
  return (
    <header className="mb-6 space-y-4 border-b border-[var(--border)] pb-5">
      {breadcrumbs && breadcrumbs.length > 0 ? (
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--ink-muted)]"
        >
          {breadcrumbs.map((crumb, idx) => (
            <span
              key={crumb.to || crumb.label}
              className="inline-flex items-center gap-1.5"
            >
              {idx > 0 ? <ChevronRight className="h-3.5 w-3.5" /> : null}
              {crumb.to ? (
                <Link
                  to={crumb.to}
                  className="hover:text-[var(--ink-primary)] transition-colors"
                >
                  {crumb.label}
                </Link>
              ) : (
                <span className="font-medium text-[var(--ink-secondary)]">
                  {crumb.label}
                </span>
              )}
            </span>
          ))}
        </nav>
      ) : null}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-semibold text-[var(--ink-primary)] sm:text-[28px]">
            {title}
          </h1>
          {subtitle ? (
            <p className="max-w-2xl text-sm text-[var(--ink-secondary)]">
              {subtitle}
            </p>
          ) : null}
        </div>
        {actions ? (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </div>

      {subnav && subnav.length > 0 ? (
        <nav className="flex flex-wrap items-center gap-1.5 pt-1">
          {subnav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={cx(
                'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                item.active
                  ? 'bg-[var(--forest)] text-white'
                  : 'bg-[var(--bg-cream)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]',
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      ) : null}
    </header>
  );
}

export function ProgressRing({
  value,
  size = 64,
  label,
}: {
  value: number;
  size?: number;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const stroke = 6;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <title>Progress {clamped}%</title>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--bg-cream)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--emerald)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 450ms ease' }}
        />
      </svg>
      <span className="absolute text-xs font-semibold text-[var(--ink-primary)] tabular-nums">
        {label ?? `${clamped}%`}
      </span>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <Card className="flex flex-col items-center justify-center py-12 text-center">
      {icon ? (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--bg-cream)] text-[var(--forest)]">
          {icon}
        </div>
      ) : null}
      <h3 className="font-display text-base font-semibold text-[var(--ink-primary)]">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-sm text-[var(--ink-secondary)]">
        {description}
      </p>
      {action ? <div className="mt-4">{action}</div> : null}
    </Card>
  );
}

export function LoadingState({
  label = 'Loading workspace...',
}: {
  label?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3.5 py-16 text-sm text-[var(--ink-secondary)]">
      <svg
        viewBox="0 0 120 120"
        className="h-24 w-24"
        role="img"
        aria-label={label}
      >
        <title>{label}</title>
        <defs>
          <linearGradient id="opactLoadGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0F5132" />
            <stop offset="50%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#4F46E5" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r="50" fill="#EEF2FF" fillOpacity="0.6" />
        <g className="animate-spin-slow">
          <circle
            cx="60"
            cy="60"
            r="44"
            fill="none"
            stroke="url(#opactLoadGrad)"
            strokeWidth="3"
            strokeDasharray="18 10 6 10"
            strokeLinecap="round"
          />
          <circle cx="60" cy="16" r="4.5" fill="#10B981" />
          <circle cx="104" cy="60" r="4.5" fill="#4F46E5" />
        </g>
        <g className="animate-spin-reverse">
          <circle
            cx="60"
            cy="60"
            r="31"
            fill="none"
            stroke="#0D9488"
            strokeWidth="2.5"
            strokeDasharray="12 10"
            strokeLinecap="round"
          />
          <circle cx="60" cy="29" r="3.5" fill="#F59E0B" />
        </g>
        <circle
          cx="60"
          cy="60"
          r="17"
          fill="#FFFFFF"
          stroke="#E2E8F0"
          strokeWidth="2"
        />
        <polygon
          points="60,47 65,60 60,73 55,60"
          fill="#4F46E5"
          className="animate-ai-dot"
        />
      </svg>
      <div className="flex items-center gap-2 font-medium text-[var(--ink-primary)]">
        <span>{label}</span>
        <span className="inline-flex gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--emerald)] animate-ai-dot" />
          <span
            className="h-1.5 w-1.5 rounded-full bg-[var(--indigo)] animate-ai-dot"
            style={{ animationDelay: '0.25s' }}
          />
          <span
            className="h-1.5 w-1.5 rounded-full bg-[var(--sapphire)] animate-ai-dot"
            style={{ animationDelay: '0.5s' }}
          />
        </span>
      </div>
    </div>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-[var(--coral)]/50 bg-[var(--coral-soft)] p-3.5 text-sm text-[#8F2F1B]">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close modal"
        className="fixed inset-0 bg-black/40"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 animate-enter max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-6 shadow-2xl"
      >
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
          <h2 className="font-display text-lg font-semibold text-[var(--ink-primary)]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-cream)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Monogram({
  name,
  color = '#183F35',
  size = 'md',
}: {
  name: string;
  color?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
  const dims =
    size === 'sm'
      ? 'h-8 w-8 text-xs rounded-lg'
      : size === 'lg'
        ? 'h-14 w-14 text-lg rounded-2xl'
        : 'h-10 w-10 text-sm rounded-xl';
  return (
    <div
      className={cx(
        'inline-flex shrink-0 items-center justify-center font-display font-semibold text-white',
        dims,
      )}
      style={{ backgroundColor: color || '#183F35' }}
    >
      {initials || 'OP'}
    </div>
  );
}
