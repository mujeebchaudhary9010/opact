import { zodResolver } from '@hookform/resolvers/zod';
import {
  forgotSchema,
  loginSchema,
  registerSchema,
  resetSchema,
} from '@opact/shared';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  KeyRound,
  MailCheck,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import type { z } from 'zod';
import { Button, Card, ErrorBanner, Field, Input } from '../../components/ui';
import { toast } from '../../components/ui/toast';
import { ApiError, api } from '../../lib/api';
import { useInvalidateSession } from '../../lib/auth';

export { WelcomePage } from '../landing/LandingPage';

function GoogleAuthButton({
  label = 'Continue with Google',
}: {
  label?: string;
}) {
  const navigate = useNavigate();
  const invalidate = useInvalidateSession();
  const { data: status } = useQuery({
    queryKey: ['google-auth-status'],
    queryFn: () =>
      api<{ configured: boolean; clientId: string | null }>(
        '/auth/google/status',
      ),
    staleTime: 60_000,
  });

  useEffect(() => {
    if (!status?.configured || !status.clientId) return;
    let cancelled = false;
    const initOneTap = () => {
      const g = (
        window as unknown as {
          google?: {
            accounts?: {
              id?: {
                initialize: (cfg: Record<string, unknown>) => void;
                prompt: () => void;
              };
            };
          };
        }
      ).google;
      if (!g?.accounts?.id || cancelled) return;
      g.accounts.id.initialize({
        client_id: status.clientId,
        auto_select: true,
        callback: async (response: { credential?: string }) => {
          if (!response?.credential) return;
          try {
            const res = await api<{ onboarded?: boolean }>(
              '/auth/google/onetap',
              {
                method: 'POST',
                body: { credential: response.credential },
              },
            );
            await invalidate();
            toast('Signed in with Google');
            navigate(res.onboarded ? '/app' : '/onboarding');
          } catch {
            // Fall back to standard Google button flow
          }
        },
      });
      g.accounts.id.prompt();
    };

    const existing = document.getElementById('google-gsi-client');
    if (existing) {
      initOneTap();
    } else {
      const script = document.createElement('script');
      script.id = 'google-gsi-client';
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = initOneTap;
      document.head.appendChild(script);
    }
    return () => {
      cancelled = true;
    };
  }, [status?.configured, status?.clientId, invalidate, navigate]);

  return (
    <a
      href="/api/auth/google/start"
      className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-cream)] transition-colors"
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5c-.3 1.5-1.1 2.8-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.8-5H1.2v3.1C3.2 21.4 7.3 24 12 24z"
        />
        <path
          fill="#FBBC05"
          d="M5.2 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3V6.6H1.2C.4 8.2 0 10.1 0 12s.4 3.8 1.2 5.4l4-3.1z"
        />
        <path
          fill="#EA4335"
          d="M12 4.7c1.8 0 3.3.6 4.6 1.8l3.4-3.4C18 1.2 15.2 0 12 0 7.3 0 3.2 2.6 1.2 6.6l4 3.1c1-2.9 3.7-5 6.8-5z"
        />
      </svg>
      <span>{label}</span>
    </a>
  );
}

function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-md">
        <Link to="/" className="mb-8 inline-flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--forest)] text-white">
            <Compass className="h-4.5 w-4.5" />
          </div>
          <span className="font-display text-lg font-bold text-[var(--ink-primary)]">
            OPACT
          </span>
        </Link>
        <Card className="p-6 sm:p-7">
          <h1 className="font-display text-2xl font-semibold text-[var(--ink-primary)]">
            {title}
          </h1>
          <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
            {subtitle}
          </p>
          <div className="mt-6">{children}</div>
        </Card>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const [error, setError] = useState('');
  const [devResult, setDevResult] = useState<{
    devUrl: string | null;
    message: string;
  } | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = handleSubmit(async (values) => {
    setError('');
    try {
      const res = await api<{ devUrl: string | null; message: string }>(
        '/auth/register',
        {
          method: 'POST',
          body: values,
        },
      );
      setDevResult(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to register.');
    }
  });

  if (devResult) {
    return (
      <AuthShell title="Verify your email" subtitle={devResult.message}>
        <div className="space-y-4">
          <div className="rounded-xl border border-[var(--sage)] bg-[var(--sage-soft)] p-4 text-sm text-[var(--forest)]">
            <div className="flex items-center gap-2 font-semibold">
              <MailCheck className="h-4 w-4" />
              Account created
            </div>
            {devResult.devUrl ? (
              <div className="mt-3 space-y-2">
                <p className="text-xs">
                  Development verification link (shown once):
                </p>
                <Link
                  to={
                    new URL(devResult.devUrl).pathname +
                    new URL(devResult.devUrl).search
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--forest)] px-3 py-2 text-xs font-medium text-white hover:bg-[var(--forest-hover)]"
                >
                  Confirm email &amp; enter workspace
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : null}
          </div>
          <Link
            to="/login"
            className="block text-center text-xs font-medium text-[var(--emerald)] hover:underline"
          >
            Return to sign in
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create your OPACT account"
      subtitle="Set up your personal career operating system."
    >
      <div className="space-y-4">
        <GoogleAuthButton label="Sign up with Google" />
        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-[var(--border)]" />
          <span className="mx-3 text-[11px] font-medium uppercase tracking-wider text-[var(--ink-muted)]">
            or with email
          </span>
          <div className="flex-grow border-t border-[var(--border)]" />
        </div>
      </div>
      <form onSubmit={onSubmit} className="mt-4 space-y-4">
        {error ? <ErrorBanner message={error} /> : null}
        <Field label="Full name" error={errors.fullName?.message}>
          <Input placeholder="Maya Lin" {...register('fullName')} />
        </Field>
        <Field label="Email" error={errors.email?.message}>
          <Input
            type="email"
            placeholder="maya@example.com"
            {...register('email')}
          />
        </Field>
        <Field
          label="Password"
          hint="Minimum 10 characters"
          error={errors.password?.message}
        >
          <Input
            type="password"
            placeholder="At least 10 characters"
            {...register('password')}
          />
        </Field>
        <Button type="submit" className="w-full" loading={isSubmitting}>
          Create account
        </Button>
        <p className="text-center text-xs text-[var(--ink-secondary)]">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-[var(--emerald)] hover:underline"
          >
            Sign in
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}

export function LoginPage() {
  const [params] = useSearchParams();
  const [error, setError] = useState(() => {
    const oauthErr = params.get('oauth_error');
    if (oauthErr === 'not_configured') {
      return 'Google Sign-In is currently unavailable on this workspace.';
    }
    if (oauthErr === 'suspended') {
      return 'This account is suspended. Please contact an administrator.';
    }
    if (oauthErr) {
      return 'Google Sign-In could not be completed. Please try again.';
    }
    return '';
  });
  const [verifyLink, setVerifyLink] = useState<string | null>(null);
  const navigate = useNavigate();
  const invalidate = useInvalidateSession();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = handleSubmit(async (values) => {
    setError('');
    setVerifyLink(null);
    try {
      const res = await api<{ profile?: { onboardingCompleted: boolean } }>(
        '/auth/login',
        {
          method: 'POST',
          body: values,
        },
      );
      await invalidate();
      toast('Signed in', 'Welcome back to OPACT.');
      navigate(res.profile?.onboardingCompleted ? '/app' : '/onboarding');
    } catch (err) {
      if (err instanceof ApiError) {
        const match = err.message.match(/https?:\/\/[^\s]+/);
        if (match) setVerifyLink(match[0]);
        setError(err.message);
      } else {
        setError('Unable to sign in.');
      }
    }
  });

  return (
    <AuthShell
      title="Sign in to OPACT"
      subtitle="Continue managing your career, opportunities, and network."
    >
      <div className="space-y-4">
        <GoogleAuthButton label="Continue with Google" />
        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-[var(--border)]" />
          <span className="mx-3 text-[11px] font-medium uppercase tracking-wider text-[var(--ink-muted)]">
            or with email
          </span>
          <div className="flex-grow border-t border-[var(--border)]" />
        </div>
      </div>
      <form onSubmit={onSubmit} className="mt-4 space-y-4">
        {error ? <ErrorBanner message={error} /> : null}
        {verifyLink ? (
          <Link
            to={new URL(verifyLink).pathname + new URL(verifyLink).search}
            className="block rounded-lg border border-[var(--sage)] bg-[var(--sage-soft)] p-3 text-xs font-medium text-[var(--forest)] hover:underline"
          >
            Open verification link to confirm your email →
          </Link>
        ) : null}
        <Field label="Email" error={errors.email?.message}>
          <Input
            type="email"
            placeholder="you@example.com"
            {...register('email')}
          />
        </Field>
        <Field label="Password" error={errors.password?.message}>
          <Input
            type="password"
            placeholder="Your password"
            {...register('password')}
          />
        </Field>
        <div className="flex justify-end">
          <Link
            to="/forgot-password"
            className="text-xs font-medium text-[var(--emerald)] hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        <Button type="submit" className="w-full" loading={isSubmitting}>
          Sign in
        </Button>
        <p className="text-center text-xs text-[var(--ink-secondary)]">
          New to OPACT?{' '}
          <Link
            to="/register"
            className="font-semibold text-[var(--emerald)] hover:underline"
          >
            Create an account
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const invalidate = useInvalidateSession();
  const [status, setStatus] = useState<'verifying' | 'ok' | 'error'>(
    'verifying',
  );
  const [message, setMessage] = useState(
    'Confirming your verification token...',
  );

  useEffect(() => {
    const token = params.get('token');
    if (!token) {
      setStatus('error');
      setMessage('Verification token is missing from this link.');
      return;
    }
    api<{ profile?: { onboardingCompleted: boolean } }>('/auth/verify-email', {
      method: 'POST',
      body: { token },
    })
      .then(async (res) => {
        await invalidate();
        setStatus('ok');
        setMessage('Email confirmed. Preparing your workspace...');
        setTimeout(
          () =>
            navigate(res.profile?.onboardingCompleted ? '/app' : '/onboarding'),
          650,
        );
      })
      .catch((err) => {
        setStatus('error');
        setMessage(
          err instanceof ApiError
            ? err.message
            : 'Invalid or expired verification link.',
        );
      });
  }, [params, navigate, invalidate]);

  return (
    <AuthShell
      title="Email verification"
      subtitle="Confirming your account address."
    >
      {status === 'error' ? (
        <div className="space-y-4">
          <ErrorBanner message={message} />
          <Link to="/login">
            <Button variant="secondary" className="w-full">
              Go to sign in
            </Button>
          </Link>
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-xl border border-[var(--sage)] bg-[var(--sage-soft)] p-4 text-sm text-[var(--forest)]">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>{message}</span>
        </div>
      )}
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const [devUrl, setDevUrl] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<z.infer<typeof forgotSchema>>({
    resolver: zodResolver(forgotSchema),
  });

  const onSubmit = handleSubmit(async (values) => {
    setError('');
    try {
      const res = await api<{ devUrl: string | null }>(
        '/auth/forgot-password',
        { method: 'POST', body: values },
      );
      setDevUrl(res.devUrl);
      setSent(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Request failed.');
    }
  });

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter your email address to prepare a reset link."
    >
      {sent ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-[var(--sage)] bg-[var(--sage-soft)] p-4 text-sm text-[var(--forest)]">
            If an account exists for that email, reset instructions have been
            prepared.
            {devUrl ? (
              <Link
                to={new URL(devUrl).pathname + new URL(devUrl).search}
                className="mt-3 block font-semibold underline"
              >
                Open development password reset link →
              </Link>
            ) : null}
          </div>
          <Link
            to="/login"
            className="block text-center text-xs text-[var(--emerald)] hover:underline"
          >
            Back to sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          {error ? <ErrorBanner message={error} /> : null}
          <Field label="Account email">
            <Input
              type="email"
              placeholder="you@example.com"
              {...register('email')}
            />
          </Field>
          <Button type="submit" className="w-full" loading={isSubmitting}>
            <KeyRound className="h-4 w-4" />
            Prepare reset link
          </Button>
        </form>
      )}
    </AuthShell>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const token = params.get('token') || '';
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof resetSchema>>({
    resolver: zodResolver(resetSchema),
    defaultValues: { token, password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setError('');
    try {
      await api('/auth/reset-password', { method: 'POST', body: values });
      toast('Password updated', 'You can now sign in with your new password.');
      navigate('/login');
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to reset password.',
      );
    }
  });

  return (
    <AuthShell
      title="Choose a new password"
      subtitle="Enter a strong password of at least 10 characters."
    >
      <form onSubmit={onSubmit} className="space-y-4">
        {error ? <ErrorBanner message={error} /> : null}
        <input type="hidden" {...register('token')} />
        <Field label="New password" error={errors.password?.message}>
          <Input
            type="password"
            placeholder="At least 10 characters"
            {...register('password')}
          />
        </Field>
        <Button type="submit" className="w-full" loading={isSubmitting}>
          Update password
        </Button>
      </form>
    </AuthShell>
  );
}
