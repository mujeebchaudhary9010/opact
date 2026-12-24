import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  CreditCard,
  HelpCircle,
  KeyRound,
  Link2,
  Palette,
  Shield,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Field,
  Input,
  LoadingState,
  PageHeader,
  Select,
} from '../../components/ui';
import { toast } from '../../components/ui/toast';
import { ApiError, api } from '../../lib/api';
import { formatDate, useInvalidateSession, useSession } from '../../lib/auth';

function useSettingsNav() {
  const { pathname } = useLocation();
  return [
    {
      label: 'Account',
      to: '/app/settings',
      active: pathname === '/app/settings',
      icon: User,
    },
    {
      label: 'Personal Info',
      to: '/app/settings/personal',
      active: pathname === '/app/settings/personal',
      icon: User,
    },
    {
      label: 'Security',
      to: '/app/settings/security',
      active: pathname === '/app/settings/security',
      icon: Shield,
    },
    {
      label: 'Privacy',
      to: '/app/settings/privacy',
      active: pathname === '/app/settings/privacy',
      icon: Shield,
    },
    {
      label: 'Notifications',
      to: '/app/settings/notifications',
      active: pathname === '/app/settings/notifications',
      icon: Bell,
    },
    {
      label: 'AI Provider Keys',
      to: '/app/settings/ai',
      active: pathname === '/app/settings/ai',
      icon: Sparkles,
    },
    {
      label: 'Connected Accounts',
      to: '/app/settings/connections',
      active: pathname === '/app/settings/connections',
      icon: Link2,
    },
    {
      label: 'Subscription',
      to: '/app/settings/subscription',
      active: pathname === '/app/settings/subscription',
      icon: CreditCard,
    },
    {
      label: 'Appearance',
      to: '/app/settings/appearance',
      active: pathname === '/app/settings/appearance',
      icon: Palette,
    },
  ];
}

function SettingsLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const items = useSettingsNav();
  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Overview', to: '/app' },
          { label: 'Settings' },
          { label: title },
        ]}
        title={title}
        subtitle={subtitle}
      />
      <div className="grid gap-6 lg:grid-cols-12">
        <aside className="lg:col-span-3 space-y-1">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  item.active
                    ? 'bg-[var(--forest)] text-white'
                    : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-cream)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </aside>
        <div className="lg:col-span-9">{children}</div>
      </div>
    </div>
  );
}

export function SettingsAccountPage() {
  const { data: session } = useSession();
  const invalidate = useInvalidateSession();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');

  const deleteAcc = async () => {
    try {
      await api('/auth/account', { method: 'DELETE', body: { password } });
      await invalidate();
      toast('Account deleted');
      navigate('/');
    } catch (err) {
      toast(
        'Could not delete account',
        err instanceof ApiError ? err.message : 'Check password.',
        'error',
      );
    }
  };

  return (
    <SettingsLayout
      title="Account Settings"
      subtitle="Review account identity, verification status, and account lifecycle."
    >
      <div className="space-y-6">
        <Card className="space-y-3">
          <h2 className="font-display text-base font-semibold">
            Account Details
          </h2>
          <div className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <span className="text-xs text-[var(--ink-muted)]">Email</span>
              <p className="font-medium">{session?.user?.email}</p>
            </div>
            <div>
              <span className="text-xs text-[var(--ink-muted)]">
                Verification
              </span>
              <p className="font-medium">
                {session?.user?.emailVerified ? 'Verified' : 'Unverified'}
              </p>
            </div>
            <div>
              <span className="text-xs text-[var(--ink-muted)]">
                Member since
              </span>
              <p className="font-medium">
                {formatDate(session?.user?.createdAt)}
              </p>
            </div>
            <div>
              <span className="text-xs text-[var(--ink-muted)]">Plan</span>
              <p className="font-medium">
                {session?.subscription?.name || 'Free'}
              </p>
            </div>
          </div>
        </Card>

        <Card className="border-[var(--coral)]/40 space-y-3">
          <h2 className="font-display text-base font-semibold text-[#9F3620]">
            Delete Account
          </h2>
          <p className="text-xs text-[var(--ink-secondary)]">
            Permanently removes your user account, career records, contacts,
            applications, and encrypted keys.
          </p>
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-64">
              <Field label="Confirm current password">
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Field>
            </div>
            <Button variant="danger" disabled={!password} onClick={deleteAcc}>
              Delete Account Permanently
            </Button>
          </div>
        </Card>
      </div>
    </SettingsLayout>
  );
}

export function SettingsPersonalPage() {
  const { data: session } = useSession();
  const invalidate = useInvalidateSession();
  const [fullName, setFullName] = useState(session?.profile?.fullName || '');
  const [location, setLocation] = useState(session?.profile?.location || '');
  const [phone, setPhone] = useState(session?.profile?.phone || '');
  const [website, setWebsite] = useState(session?.profile?.website || '');
  const [discoverable, setDiscoverable] = useState(
    session?.profile?.discoverable ?? true,
  );

  useEffect(() => {
    if (!session?.profile) return;
    setFullName(session.profile.fullName);
    setLocation(session.profile.location);
    setPhone(session.profile.phone);
    setWebsite(session.profile.website);
    setDiscoverable(session.profile.discoverable ?? true);
  }, [session?.profile]);

  const save = async () => {
    if (!session?.profile) return;
    await api('/career/profile', {
      method: 'PATCH',
      body: {
        ...session.profile,
        fullName,
        location,
        phone,
        website,
        discoverable,
      },
    });
    await invalidate();
    toast('Personal information saved');
  };

  return (
    <SettingsLayout
      title="Personal Information"
      subtitle="Basic contact details shared across your workspace."
    >
      <Card className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name">
            <Input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </Field>
          <Field label="Location">
            <Input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </Field>
          <Field label="Phone">
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
          </Field>
          <Field label="Website">
            <Input
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm text-[var(--ink-primary)] cursor-pointer">
          <input
            type="checkbox"
            checked={discoverable}
            onChange={(e) => setDiscoverable(e.target.checked)}
            className="h-4 w-4 accent-[var(--forest)]"
          />
          Discoverable in OPACT multi-user People Directory &amp; Suggested
          Connections
        </label>
        <Button onClick={save}>Save changes</Button>
      </Card>
    </SettingsLayout>
  );
}

export function SettingsSecurityPage() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [nextPassword, setNextPassword] = useState('');
  const [error, setError] = useState('');

  const updatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api('/auth/password', {
        method: 'POST',
        body: { currentPassword, nextPassword },
      });
      setCurrentPassword('');
      setNextPassword('');
      toast('Password updated');
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to update password.',
      );
    }
  };

  return (
    <SettingsLayout
      title="Security"
      subtitle="Change your password and inspect session protections."
    >
      <Card className="space-y-4">
        <h2 className="font-display text-base font-semibold">
          Change Password
        </h2>
        {error ? <ErrorBanner message={error} /> : null}
        <form onSubmit={updatePassword} className="space-y-3 max-w-md">
          <Field label="Current password">
            <Input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </Field>
          <Field label="New password" hint="Min 10 characters">
            <Input
              type="password"
              value={nextPassword}
              onChange={(e) => setNextPassword(e.target.value)}
            />
          </Field>
          <Button type="submit">Update password</Button>
        </form>
      </Card>
    </SettingsLayout>
  );
}

export function SettingsPrivacyPage() {
  const invalidate = useInvalidateSession();
  const { data } = useQuery<{
    aiProfile: boolean;
    aiCv: boolean;
    aiApplications: boolean;
    productUpdates: boolean;
  }>({
    queryKey: ['settings', 'privacy'],
    queryFn: () => api('/settings/privacy'),
  });
  const [form, setForm] = useState({
    aiProfile: false,
    aiCv: false,
    aiApplications: false,
    productUpdates: false,
  });

  useEffect(() => {
    if (data) setForm(data);
  }, [data]);

  const save = async () => {
    await api('/settings/privacy', { method: 'PUT', body: form });
    await invalidate();
    toast('Privacy preferences saved');
  };

  return (
    <SettingsLayout
      title="Privacy & AI Context Controls"
      subtitle="Choose exactly what workspace data your AI Assistant may inspect."
    >
      <Card className="space-y-4">
        {[
          {
            key: 'aiProfile' as const,
            label:
              'Share career profile, skills & active goals with AI Assistant',
            desc: 'Only concise relevant snippets are sent during prompts.',
          },
          {
            key: 'aiCv' as const,
            label: 'Allow AI Assistant to read attached CV text',
            desc: 'Used when you explicitly attach a CV in a conversation.',
          },
          {
            key: 'aiApplications' as const,
            label: 'Allow AI Assistant to read application pipeline status',
            desc: 'Helps prioritize prep and interview questions.',
          },
          {
            key: 'productUpdates' as const,
            label: 'Product updates preference',
            desc: 'Stored locally in your account preferences.',
          },
        ].map((item) => (
          <label
            key={item.key}
            className="flex items-start gap-3 rounded-xl border border-[var(--border)] p-3.5 cursor-pointer"
          >
            <input
              type="checkbox"
              checked={form[item.key]}
              onChange={(e) =>
                setForm({ ...form, [item.key]: e.target.checked })
              }
              className="mt-1 h-4 w-4 accent-[var(--forest)]"
            />
            <div>
              <p className="text-sm font-medium">{item.label}</p>
              <p className="text-xs text-[var(--ink-secondary)]">{item.desc}</p>
            </div>
          </label>
        ))}
        <Button onClick={save}>Save privacy controls</Button>
      </Card>
    </SettingsLayout>
  );
}

export function SettingsNotificationsPage() {
  const { data } = useQuery<Record<string, boolean>>({
    queryKey: ['settings', 'notifications'],
    queryFn: () => api('/settings/notifications'),
  });
  const [prefs, setPrefs] = useState<Record<string, boolean>>({
    opportunities: true,
    applications: true,
    networking: true,
    relationships: true,
    interviews: true,
    ai: true,
    system: true,
  });

  useEffect(() => {
    if (data) setPrefs(data);
  }, [data]);

  const save = async () => {
    await api('/settings/notifications', { method: 'PUT', body: prefs });
    toast('Notification preferences updated');
  };

  return (
    <SettingsLayout
      title="Notification Preferences"
      subtitle="Control which in-app activity categories trigger notifications."
    >
      <Card className="space-y-3">
        {Object.keys(prefs).map((key) => (
          <label
            key={key}
            className="flex items-center justify-between rounded-lg border border-[var(--border)] px-4 py-3 cursor-pointer"
          >
            <span className="text-sm font-medium capitalize">{key}</span>
            <input
              type="checkbox"
              checked={Boolean(prefs[key])}
              onChange={(e) => setPrefs({ ...prefs, [key]: e.target.checked })}
              className="h-4 w-4 accent-[var(--forest)]"
            />
          </label>
        ))}
        <Button onClick={save}>Save preferences</Button>
      </Card>
    </SettingsLayout>
  );
}

export function SettingsAiPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery<{
    encryptionAvailable: boolean;
    providers: {
      id: 'gemini' | 'groq' | 'openrouter';
      name: string;
      defaultModel: string;
      models: string[];
      billingNote: string;
      configured: boolean;
      keyLast4: string | null;
      selectedModel: string;
    }[];
  }>({
    queryKey: ['ai', 'providers'],
    queryFn: () => api('/ai/providers'),
  });

  const { data: prefs } = useQuery<{
    defaultProvider: string | null;
    fallbackProvider: string | null;
    temperature: number;
  }>({
    queryKey: ['ai', 'preferences'],
    queryFn: () => api('/ai/preferences'),
  });

  const [keys, setKeys] = useState<Record<string, string>>({});
  const [models, setModels] = useState<Record<string, string>>({});
  const [liveModels, setLiveModels] = useState<Record<string, string[]>>({});
  const [defaultProvider, setDefaultProvider] = useState('');
  const [fallbackProvider, setFallbackProvider] = useState('');
  const [temperature, setTemperature] = useState(0.4);
  const [testResults, setTestResults] = useState<
    Record<string, { ok: boolean; detail: string }>
  >({});

  useEffect(() => {
    if (data) {
      const m: Record<string, string> = {};
      for (const p of data.providers) m[p.id] = p.selectedModel;
      setModels(m);
    }
  }, [data]);

  useEffect(() => {
    if (prefs) {
      setDefaultProvider(prefs.defaultProvider || '');
      setFallbackProvider(prefs.fallbackProvider || '');
      setTemperature(prefs.temperature ?? 0.4);
    }
  }, [prefs]);

  const saveKey = async (
    providerId: 'gemini' | 'groq' | 'openrouter',
    configured: boolean,
  ) => {
    const apiKey = (keys[providerId] || '').trim();
    const model = (models[providerId] || '').trim();
    if (!apiKey && !configured) return;
    try {
      if (apiKey) {
        await api('/ai/providers', {
          method: 'POST',
          body: { provider: providerId, apiKey, model },
        });
        setKeys({ ...keys, [providerId]: '' });
        toast(`${providerId} key encrypted & saved`);
      } else {
        await api(`/ai/providers/${providerId}`, {
          method: 'PATCH',
          body: { model },
        });
        toast(`${providerId} model updated to ${model}`);
      }
      qc.invalidateQueries({ queryKey: ['ai', 'providers'] });
    } catch (err) {
      toast(
        'Error',
        err instanceof ApiError ? err.message : 'Unable to save key',
        'error',
      );
    }
  };

  const refreshModels = async (providerId: string) => {
    try {
      const list = await api<string[]>(`/ai/providers/${providerId}/models`);
      setLiveModels((prev) => ({ ...prev, [providerId]: list }));
      toast(`Loaded ${list.length} models from ${providerId}`);
    } catch {
      toast('Could not refresh models', 'Using built-in model list.', 'info');
    }
  };

  const testKey = async (providerId: string) => {
    try {
      const res = await api<{ ok: boolean; detail: string }>(
        `/ai/providers/${providerId}/test`,
        { method: 'POST' },
      );
      setTestResults({ ...testResults, [providerId]: res });
      toast(
        res.ok ? 'Connection verified' : 'Provider declined key',
        res.detail,
        res.ok ? 'success' : 'error',
      );
    } catch (err) {
      toast(
        'Test failed',
        err instanceof ApiError ? err.message : 'Request failed',
        'error',
      );
    }
  };

  const removeKey = async (providerId: string) => {
    await api(`/ai/providers/${providerId}`, { method: 'DELETE' });
    qc.invalidateQueries({ queryKey: ['ai', 'providers'] });
    toast(`${providerId} key removed`);
  };

  const savePrefs = async () => {
    await api('/ai/preferences', {
      method: 'PUT',
      body: {
        defaultProvider: defaultProvider || null,
        fallbackProvider: fallbackProvider || null,
        temperature,
      },
    });
    toast('AI routing preferences saved');
  };

  if (isLoading) return <LoadingState />;

  return (
    <SettingsLayout
      title="AI Provider Keys"
      subtitle="Your personal AI keys are stored securely on the server and never visible in the browser. All non-AI features work without a key."
    >
      <div className="space-y-6">
        {data && !data.encryptionAvailable ? (
          <ErrorBanner message="Secure key storage is currently unavailable. Please contact your administrator." />
        ) : null}

        <div className="space-y-4">
          {data?.providers.map((p) => (
            <Card key={p.id} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-base font-semibold">
                      {p.name}
                    </h3>
                    {p.configured ? (
                      <Badge tone="emerald">
                        Configured (••••{p.keyLast4})
                      </Badge>
                    ) : (
                      <Badge tone="neutral">Not configured</Badge>
                    )}
                  </div>
                  <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
                    {p.billingNote}
                  </p>
                </div>
                {p.configured ? (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => refreshModels(p.id)}
                    >
                      Refresh models
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => testKey(p.id)}
                    >
                      Test connection
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => removeKey(p.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ) : null}
              </div>

              {testResults[p.id] ? (
                <p
                  className={`text-xs ${testResults[p.id].ok ? 'text-[var(--emerald)]' : 'text-[#9F3620]'}`}
                >
                  {testResults[p.id].detail}
                </p>
              ) : null}

              <div className="grid gap-3 sm:grid-cols-12 items-end">
                <div className="sm:col-span-5">
                  <Field label="API Key">
                    <Input
                      type="password"
                      value={keys[p.id] || ''}
                      onChange={(e) =>
                        setKeys({ ...keys, [p.id]: e.target.value })
                      }
                      placeholder={
                        p.configured
                          ? 'Enter new key to replace'
                          : 'Paste API key...'
                      }
                    />
                  </Field>
                </div>
                <div className="sm:col-span-5">
                  <Field label="Model" hint="Pick or type a model ID">
                    <Input
                      list={`models-${p.id}`}
                      value={models[p.id] ?? p.defaultModel}
                      onChange={(e) =>
                        setModels({ ...models, [p.id]: e.target.value })
                      }
                      placeholder={p.defaultModel}
                    />
                    <datalist id={`models-${p.id}`}>
                      {Array.from(
                        new Set([...(liveModels[p.id] || []), ...p.models]),
                      ).map((m) => (
                        <option key={m} value={m} />
                      ))}
                    </datalist>
                  </Field>
                </div>
                <div className="sm:col-span-2">
                  <Button
                    className="w-full"
                    disabled={!(keys[p.id] || '').trim() && !p.configured}
                    onClick={() => saveKey(p.id, p.configured)}
                  >
                    <KeyRound className="h-3.5 w-3.5" /> Save
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>

        <Card className="space-y-4">
          <h3 className="font-display text-base font-semibold">
            Routing &amp; Temperature
          </h3>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Primary provider">
              <Select
                value={defaultProvider}
                onChange={(e) => setDefaultProvider(e.target.value)}
              >
                <option value="">Auto (first configured)</option>
                <option value="gemini">Google Gemini</option>
                <option value="groq">Groq</option>
                <option value="openrouter">OpenRouter</option>
              </Select>
            </Field>
            <Field label="Fallback provider">
              <Select
                value={fallbackProvider}
                onChange={(e) => setFallbackProvider(e.target.value)}
              >
                <option value="">None</option>
                <option value="gemini">Google Gemini</option>
                <option value="groq">Groq</option>
                <option value="openrouter">OpenRouter</option>
              </Select>
            </Field>
            <Field label={`Temperature (${temperature})`}>
              <input
                type="range"
                min={0}
                max={1}
                step={0.1}
                value={temperature}
                onChange={(e) => setTemperature(Number(e.target.value))}
                className="w-full accent-[var(--forest)] mt-2"
              />
            </Field>
          </div>
          <Button variant="secondary" onClick={savePrefs}>
            Save AI Preferences
          </Button>
        </Card>
      </div>
    </SettingsLayout>
  );
}

export function SettingsConnectionsPage() {
  const qc = useQueryClient();
  const { data } = useQuery<{
    availableProviders: {
      id: string;
      name: string;
      configured: boolean;
      note: string;
    }[];
    accounts: {
      id: string;
      provider: string;
      accountLabel: string;
      status: string;
    }[];
  }>({
    queryKey: ['settings', 'connections'],
    queryFn: () => api('/settings/connections'),
  });

  const startGoogle = async () => {
    try {
      const res = await api<{ authUrl: string }>(
        '/settings/connections/google/start',
        { method: 'POST' },
      );
      window.location.href = res.authUrl;
    } catch (err) {
      toast(
        'Integration requires server setup',
        err instanceof ApiError ? err.message : 'Not configured.',
        'info',
      );
    }
  };

  const disconnect = async (id: string) => {
    await api(`/settings/connections/${id}`, { method: 'DELETE' });
    qc.invalidateQueries({ queryKey: ['settings', 'connections'] });
    toast('Account disconnected');
  };

  return (
    <SettingsLayout
      title="Connected Accounts"
      subtitle="Authorized OAuth connections. LinkedIn remains optional and never uses scraping."
    >
      <div className="space-y-4">
        {data?.availableProviders.map((prov) => (
          <Card
            key={prov.id}
            className="flex flex-wrap items-center justify-between gap-4"
          >
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-display text-base font-semibold">
                  {prov.name}
                </h3>
                <Badge tone={prov.configured ? 'emerald' : 'amber'}>
                  {prov.configured ? 'Ready' : 'Needs env config'}
                </Badge>
              </div>
              <p className="text-xs text-[var(--ink-secondary)] mt-1">
                {prov.note}
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={startGoogle}>
              Connect OAuth
            </Button>
          </Card>
        ))}

        {data?.accounts.length ? (
          <Card className="space-y-2">
            <h3 className="font-display text-sm font-semibold">
              Active Connections
            </h3>
            {data.accounts.map((acc) => (
              <div
                key={acc.id}
                className="flex items-center justify-between border-t border-[var(--border)] pt-2"
              >
                <span className="text-sm">
                  {acc.accountLabel || acc.provider}
                </span>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => disconnect(acc.id)}
                >
                  Disconnect
                </Button>
              </div>
            ))}
          </Card>
        ) : null}
      </div>
    </SettingsLayout>
  );
}

export function SettingsSubscriptionPage() {
  const { data } = useQuery<{
    currentPlanId: string;
    plans: {
      id: string;
      name: string;
      priceCents: number;
      summary: string;
      features: string[];
    }[];
  }>({
    queryKey: ['settings', 'subscription'],
    queryFn: () => api('/settings/subscription'),
  });

  const recordIntent = async (planId: string) => {
    const res = await api<{ message?: string }>(
      '/settings/subscription/intent',
      { method: 'POST', body: { planId } },
    );
    toast('Plan preference recorded', res.message || 'Active plan updated.');
  };

  return (
    <SettingsLayout
      title="Subscription & Plans"
      subtitle="Freemium plan architecture with BYOK AI access included on Free."
    >
      <div className="grid gap-4 sm:grid-cols-3">
        {data?.plans.map((plan) => (
          <Card
            key={plan.id}
            className="flex flex-col justify-between space-y-4"
          >
            <div>
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-semibold">
                  {plan.name}
                </h3>
                {data.currentPlanId === plan.id ? (
                  <Badge tone="emerald">Current</Badge>
                ) : null}
              </div>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums">
                {plan.priceCents === 0 ? '$0' : `$${plan.priceCents / 100}/mo`}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                {plan.summary}
              </p>
              <ul className="mt-4 space-y-1.5 text-xs text-[var(--ink-primary)]">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-1.5">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--emerald)]" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Button
              variant={data.currentPlanId === plan.id ? 'secondary' : 'primary'}
              size="sm"
              onClick={() => recordIntent(plan.id)}
            >
              {data.currentPlanId === plan.id
                ? 'Active plan'
                : 'Record plan interest'}
            </Button>
          </Card>
        ))}
      </div>
    </SettingsLayout>
  );
}

export function SettingsAppearancePage() {
  const { data: session } = useSession();
  const invalidate = useInvalidateSession();
  const [theme, setTheme] = useState<'ivory' | 'dusk'>(
    session?.settings?.theme || 'ivory',
  );
  const [density, setDensity] = useState<'comfortable' | 'compact'>(
    session?.settings?.density || 'comfortable',
  );
  const [timezone, setTimezone] = useState(
    session?.settings?.timezone || 'UTC',
  );

  const save = async () => {
    await api('/settings/general', {
      method: 'PUT',
      body: { theme, density, timezone },
    });
    await invalidate();
    toast('Appearance updated');
  };

  return (
    <SettingsLayout
      title="Appearance & Locale"
      subtitle="Choose between Warm Ivory and Dusk themes and interface density."
    >
      <Card className="space-y-4 max-w-lg">
        <Field label="Theme">
          <Select
            value={theme}
            onChange={(e) => setTheme(e.target.value as 'ivory' | 'dusk')}
          >
            <option value="ivory">Warm Ivory (Editorial Light)</option>
            <option value="dusk">Dusk (Deep Forest Dark)</option>
          </Select>
        </Field>
        <Field label="Density">
          <Select
            value={density}
            onChange={(e) =>
              setDensity(e.target.value as 'comfortable' | 'compact')
            }
          >
            <option value="comfortable">Comfortable</option>
            <option value="compact">Compact</option>
          </Select>
        </Field>
        <Field label="Timezone">
          <Input
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
          />
        </Field>
        <Button onClick={save}>Apply appearance</Button>
      </Card>
    </SettingsLayout>
  );
}

export function NotificationsPage() {
  const qc = useQueryClient();
  const [category, setCategory] = useState('');
  const { data, isLoading } = useQuery<{
    items: {
      id: string;
      category: string;
      title: string;
      body: string;
      href: string;
      readAt: string | null;
      createdAt: string;
    }[];
    unreadCount: number;
  }>({
    queryKey: ['notifications', 'list', category],
    queryFn: () =>
      api(`/notifications${category ? `?category=${category}` : ''}`),
  });

  const markRead = async (id: string) => {
    await api(`/notifications/${id}/read`, { method: 'POST' });
    qc.invalidateQueries({ queryKey: ['notifications'] });
  };

  const markAll = async () => {
    await api('/notifications/read-all', { method: 'POST' });
    qc.invalidateQueries({ queryKey: ['notifications'] });
    toast('All notifications marked read');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Overview', to: '/app' },
          { label: 'Notifications' },
        ]}
        title="Notifications"
        subtitle="Real workspace alerts for opportunities, applications, follow-ups, and interviews."
        actions={
          <>
            <Select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-40"
            >
              <option value="">All categories</option>
              <option value="opportunities">Opportunities</option>
              <option value="applications">Applications</option>
              <option value="relationships">Relationships</option>
              <option value="networking">Networking</option>
              <option value="interviews">Interviews</option>
              <option value="system">System</option>
            </Select>
            <Button variant="secondary" size="sm" onClick={markAll}>
              <CheckCheck className="h-4 w-4" /> Mark all read
            </Button>
          </>
        }
      />
      {isLoading ? (
        <LoadingState />
      ) : !data?.items.length ? (
        <EmptyState
          icon={<Bell className="h-5 w-5" />}
          title="All caught up"
          description="No notifications in this view."
        />
      ) : (
        <div className="space-y-2.5">
          {data.items.map((n) => (
            <Card
              key={n.id}
              className={`flex items-start justify-between gap-4 ${!n.readAt ? 'border-l-4 border-l-[var(--emerald)]' : ''}`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <Badge tone="neutral">{n.category}</Badge>
                  <span className="text-xs text-[var(--ink-muted)]">
                    {formatDate(n.createdAt)}
                  </span>
                </div>
                <p className="mt-1 font-medium text-sm">{n.title}</p>
                {n.body ? (
                  <p className="text-xs text-[var(--ink-secondary)]">
                    {n.body}
                  </p>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                {!n.readAt ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => markRead(n.id)}
                  >
                    Mark read
                  </Button>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function HelpPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Overview', to: '/app' },
          { label: 'Help & Guides' },
        ]}
        title="OPACT Help & Transparency"
        subtitle="How compatibility scoring, sample catalog data, and personal AI connections work."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="space-y-2">
          <div className="flex items-center gap-2 font-display text-base font-semibold">
            <HelpCircle className="h-4 w-4 text-[var(--emerald)]" />
            Sample Data vs. Real Records
          </div>
          <p className="text-sm text-[var(--ink-secondary)]">
            Fictional companies, people, and sample job listings are clearly
            marked with a <strong>Sample</strong> badge. Organizational
            reporting lines in the sample catalog are marked{' '}
            <strong>Illustrated</strong> so verified relationships are never
            confused with guesses.
          </p>
        </Card>
        <Card className="space-y-2">
          <div className="flex items-center gap-2 font-display text-base font-semibold">
            <KeyRound className="h-4 w-4 text-[var(--emerald)]" />
            Personal AI Key Connections
          </div>
          <p className="text-sm text-[var(--ink-secondary)]">
            Configure Gemini, Groq, or OpenRouter in{' '}
            <Link
              to="/app/settings/ai"
              className="text-[var(--emerald)] underline"
            >
              AI Settings
            </Link>
            . Usage is billed directly by your chosen provider and keys remain
            encrypted privately on the server.
          </p>
        </Card>
      </div>
    </div>
  );
}
