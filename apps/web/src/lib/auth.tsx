import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { ApiError, api } from './api';

export type AccountSession = {
  user: {
    id: string;
    email: string;
    emailVerified: boolean;
    role: 'user' | 'admin';
    status: 'active' | 'suspended';
    createdAt: string;
  } | null;
  profile: {
    userId: string;
    fullName: string;
    headline: string;
    location: string;
    summary: string;
    identityType: string | null;
    phone: string;
    website: string;
    avatarFileId: string | null;
    onboardingCompleted: boolean;
    openToWork: boolean;
    discoverable?: boolean;
    updatedAt: string;
  } | null;
  settings: {
    theme: 'ivory' | 'dusk';
    density: 'comfortable' | 'compact';
    timezone: string;
  } | null;
  consents: {
    aiProfile: boolean;
    aiCv: boolean;
    aiApplications: boolean;
    productUpdates: boolean;
  } | null;
  subscription: {
    planId: string;
    name: string;
    status: string;
    priceCents: number;
  } | null;
  impersonating?: boolean;
};

export function useSession() {
  const query = useQuery<AccountSession | null>({
    queryKey: ['auth', 'me'],
    queryFn: async () => {
      try {
        return await api<AccountSession>('/auth/me');
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) return null;
        throw err;
      }
    },
    staleTime: 60_000,
    retry: false,
  });

  useEffect(() => {
    const theme = query.data?.settings?.theme || 'ivory';
    const density = query.data?.settings?.density || 'comfortable';
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-density', density);
  }, [query.data?.settings?.theme, query.data?.settings?.density]);

  return query;
}

export function useInvalidateSession() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ['auth', 'me'] });
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) return value;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(parsed);
}

export function formatCurrency(
  amount: number | null | undefined,
  currency = 'USD',
): string {
  if (amount == null) return 'Unpublished';
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
}
