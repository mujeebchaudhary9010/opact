import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  LayoutGrid,
  List,
  Network as NetworkIcon,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  LoadingState,
  Monogram,
  PageHeader,
  Select,
  StatCard,
} from '../../components/ui';
import { NetworkDuoCharacter } from '../../components/ui/Characters';
import { toast } from '../../components/ui/toast';
import { api } from '../../lib/api';

type NetworkOverview = {
  connectionsCount: number;
  pendingRequestsCount: number;
  contactsCount: number;
  suggested: {
    id: string;
    fullName: string;
    title: string;
    companyName: string;
    sharedSkills: string[];
  }[];
};

type NetworkPerson = {
  id: string;
  companyId: string;
  companyName: string;
  departmentName: string;
  fullName: string;
  title: string;
  location: string;
  skills: string[];
  origin?: string;
  sharedSkills?: string[];
  reasons?: string[];
};

function useNetworkSubnav() {
  const { pathname } = useLocation();
  return [
    {
      label: 'Overview',
      to: '/app/network',
      active: pathname === '/app/network',
    },
    {
      label: 'People Directory',
      to: '/app/network/people',
      active: pathname === '/app/network/people',
    },
    {
      label: 'Requests',
      to: '/app/network/requests',
      active: pathname === '/app/network/requests',
    },
    {
      label: 'Suggested',
      to: '/app/network/suggested',
      active: pathname === '/app/network/suggested',
    },
    {
      label: 'Network Graph',
      to: '/app/network/graph',
      active: pathname === '/app/network/graph',
    },
  ];
}

export function NetworkOverviewPage() {
  const subnav = useNetworkSubnav();
  const { data, isLoading } = useQuery<NetworkOverview>({
    queryKey: ['network', 'overview'],
    queryFn: () => api('/network/overview'),
  });
  const { data: connections = [] } = useQuery<
    {
      id: string;
      fullName: string;
      title: string;
      companyName: string;
      personId: string | null;
      contactId: string | null;
    }[]
  >({
    queryKey: ['network', 'connections'],
    queryFn: () => api('/network/connections'),
  });

  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Overview', to: '/app' }, { label: 'Network' }]}
        title="Network"
        subtitle="Explore professionals, manage connections, and visualize your professional ecosystem."
        subnav={subnav}
        actions={
          <div className="flex items-center gap-3">
            <NetworkDuoCharacter className="hidden h-24 w-32 sm:block" />
            <Link to="/app/network/graph">
              <Button size="sm">
                <NetworkIcon className="h-3.5 w-3.5" /> Open Graph
              </Button>
            </Link>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Connections"
          value={data?.connectionsCount ?? 0}
          accent="var(--forest)"
          to="/app/network/graph"
        />
        <StatCard
          label="Pending Requests"
          value={data?.pendingRequestsCount ?? 0}
          accent="var(--amber)"
          to="/app/network/requests"
        />
        <StatCard
          label="Saved Contacts"
          value={data?.contactsCount ?? 0}
          accent="var(--emerald)"
          to="/app/relationships/contacts"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-3">
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
            <h2 className="font-display text-base font-semibold">
              Recent Connections
            </h2>
            <Link
              to="/app/network/people"
              className="text-xs font-semibold text-[var(--emerald)] hover:underline"
            >
              People Directory →
            </Link>
          </div>
          {connections.length === 0 ? (
            <p className="text-sm text-[var(--ink-secondary)]">
              Connect with professionals from companies or suggested matches.
            </p>
          ) : (
            <div className="space-y-2">
              {connections.slice(0, 5).map((c) => (
                <Link
                  key={c.id}
                  to={
                    c.personId
                      ? `/app/people/${c.personId}`
                      : c.contactId
                        ? `/app/relationships/contacts/${c.contactId}`
                        : '/app/network'
                  }
                  className="flex items-center gap-3 rounded-lg p-2 hover:bg-[var(--bg-cream)]"
                >
                  <Monogram name={c.fullName} size="sm" />
                  <div>
                    <p className="text-sm font-semibold">{c.fullName}</p>
                    <p className="text-xs text-[var(--ink-secondary)]">
                      {c.title} · {c.companyName}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
            <h2 className="font-display text-base font-semibold">
              Suggested Connections
            </h2>
            <Link
              to="/app/network/suggested"
              className="text-xs font-semibold text-[var(--emerald)] hover:underline"
            >
              See all →
            </Link>
          </div>
          <div className="space-y-2">
            {(data?.suggested || []).map((p) => (
              <Link
                key={p.id}
                to={`/app/people/${p.id}`}
                className="flex items-center justify-between rounded-lg p-2 hover:bg-[var(--bg-cream)]"
              >
                <div className="flex items-center gap-3">
                  <Monogram name={p.fullName} size="sm" color="#26745C" />
                  <div>
                    <p className="text-sm font-semibold">{p.fullName}</p>
                    <p className="text-xs text-[var(--ink-secondary)]">
                      {p.title} at {p.companyName}
                    </p>
                  </div>
                </div>
                {p.sharedSkills.length ? (
                  <Badge tone="emerald">
                    {p.sharedSkills.length} shared skills
                  </Badge>
                ) : null}
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

export function NetworkPeopleDirectoryPage() {
  const subnav = useNetworkSubnav();
  const [q, setQ] = useState('');
  const [location, setLocation] = useState('');
  const [sort, setSort] = useState('name_asc');
  const [view, setView] = useState<'grid' | 'list'>('grid');

  const qs = new URLSearchParams({
    ...(q ? { q } : {}),
    ...(location ? { location } : {}),
  }).toString();

  const { data = [], isLoading } = useQuery<NetworkPerson[]>({
    queryKey: ['people', 'directory', qs],
    queryFn: () => api(`/people?${qs}`),
  });

  const sorted = [...data].sort((a, b) =>
    sort === 'name_desc'
      ? b.fullName.localeCompare(a.fullName)
      : a.fullName.localeCompare(b.fullName),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Network', to: '/app/network' },
          { label: 'People Directory' },
        ]}
        title="People Directory"
        subtitle="Browse professionals across organizations."
        subnav={subnav}
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setView(view === 'grid' ? 'list' : 'grid')}
          >
            {view === 'grid' ? (
              <List className="h-3.5 w-3.5" />
            ) : (
              <LayoutGrid className="h-3.5 w-3.5" />
            )}
            {view === 'grid' ? 'List view' : 'Card view'}
          </Button>
        }
      />

      <Card>
        <div className="grid gap-3 sm:grid-cols-3">
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, role, company, skill..."
          />
          <Input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Filter location..."
          />
          <Select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="name_asc">Name A–Z</option>
            <option value="name_desc">Name Z–A</option>
          </Select>
        </div>
      </Card>

      {isLoading ? (
        <LoadingState />
      ) : sorted.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="No profiles match"
          description="Adjust your search query or location filter."
        />
      ) : (
        <div
          className={
            view === 'grid'
              ? 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3'
              : 'space-y-3'
          }
        >
          {sorted.map((person) => (
            <Card key={person.id} className="space-y-3">
              <div className="flex items-center gap-3">
                <Monogram name={person.fullName} color="#26745C" />
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Link
                      to={`/app/people/${person.id}`}
                      className="font-display text-base font-semibold hover:text-[var(--emerald)]"
                    >
                      {person.fullName}
                    </Link>
                    {person.origin === 'member' ? (
                      <Badge tone="indigo">OPACT Member</Badge>
                    ) : null}
                  </div>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    {person.title} · {person.companyName}
                  </p>
                </div>
              </div>
              <p className="text-xs text-[var(--ink-muted)]">
                {person.location}
              </p>
              <div className="flex flex-wrap gap-1">
                {person.skills.slice(0, 4).map((s) => (
                  <Badge key={s} tone="neutral">
                    {s}
                  </Badge>
                ))}
              </div>
              <Link
                to={`/app/people/${person.id}`}
                className="block text-xs font-semibold text-[var(--emerald)] hover:underline"
              >
                View profile →
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function NetworkRequestsPage() {
  const subnav = useNetworkSubnav();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery<{
    incoming: {
      id: string;
      fullName: string;
      headline: string;
      note: string;
      status: string;
    }[];
    outgoing: {
      id: string;
      fullName: string;
      headline: string;
      note: string;
      status: string;
    }[];
  }>({
    queryKey: ['network', 'requests'],
    queryFn: () => api('/network/requests'),
  });

  const respond = async (id: string, action: 'accept' | 'decline') => {
    await api(`/network/requests/${id}/respond`, {
      method: 'POST',
      body: { action },
    });
    qc.invalidateQueries({ queryKey: ['network'] });
    toast(action === 'accept' ? 'Connection accepted' : 'Request declined');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Network', to: '/app/network' },
          { label: 'Requests' },
        ]}
        title="Connection Requests"
        subtitle="Manage incoming and outgoing connection requests."
        subnav={subnav}
      />
      {isLoading ? (
        <LoadingState />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="space-y-3">
            <h2 className="font-display text-base font-semibold">
              Incoming Requests
            </h2>
            {!data?.incoming.length ? (
              <p className="text-sm text-[var(--ink-secondary)]">
                No incoming requests right now.
              </p>
            ) : (
              data.incoming.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] p-3"
                >
                  <div>
                    <p className="text-sm font-semibold">{r.fullName}</p>
                    <p className="text-xs text-[var(--ink-secondary)]">
                      {r.headline}
                    </p>
                    {r.note ? (
                      <p className="mt-1 text-xs italic">“{r.note}”</p>
                    ) : null}
                  </div>
                  {r.status === 'pending' ? (
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => respond(r.id, 'accept')}>
                        Accept
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => respond(r.id, 'decline')}
                      >
                        Decline
                      </Button>
                    </div>
                  ) : (
                    <Badge>{r.status}</Badge>
                  )}
                </div>
              ))
            )}
          </Card>

          <Card className="space-y-3">
            <h2 className="font-display text-base font-semibold">
              Outgoing Requests
            </h2>
            {!data?.outgoing.length ? (
              <p className="text-sm text-[var(--ink-secondary)]">
                No outgoing connection requests.
              </p>
            ) : (
              data.outgoing.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-xl border border-[var(--border)] p-3"
                >
                  <div>
                    <p className="text-sm font-semibold">{r.fullName}</p>
                    <p className="text-xs text-[var(--ink-secondary)]">
                      {r.headline}
                    </p>
                  </div>
                  <Badge>{r.status}</Badge>
                </div>
              ))
            )}
          </Card>
        </div>
      )}
    </div>
  );
}

export function NetworkSuggestedPage() {
  const subnav = useNetworkSubnav();
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery<NetworkPerson[]>({
    queryKey: ['network', 'suggested'],
    queryFn: () => api('/network/suggested'),
  });

  const connect = async (personId: string) => {
    if (personId.startsWith('user:')) {
      await api('/network/requests', {
        method: 'POST',
        body: {
          toUserId: personId.slice(5),
          note: 'Connecting via OPACT Suggested Connections',
        },
      });
      qc.invalidateQueries({ queryKey: ['network'] });
      toast('Connection request sent');
      return;
    }
    await api('/network/connections', { method: 'POST', body: { personId } });
    qc.invalidateQueries({ queryKey: ['network'] });
    toast('Added to your network');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Network', to: '/app/network' },
          { label: 'Suggested' },
        ]}
        title="Suggested Connections"
        subtitle="Recommended professionals matched against your recorded skills and preferred industries."
        subnav={subnav}
      />
      {isLoading ? (
        <LoadingState />
      ) : data.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="h-5 w-5" />}
          title="No new suggestions"
          description="You are connected with everyone in your current catalog."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((person) => (
            <Card
              key={person.id}
              className="flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <Monogram name={person.fullName} color="#26745C" />
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Link
                        to={`/app/people/${person.id}`}
                        className="font-display text-base font-semibold hover:text-[var(--emerald)]"
                      >
                        {person.fullName}
                      </Link>
                      {person.origin === 'member' ? (
                        <Badge tone="indigo">OPACT Member</Badge>
                      ) : null}
                    </div>
                    <p className="text-xs text-[var(--ink-secondary)]">
                      {person.title} · {person.companyName}
                    </p>
                  </div>
                </div>
                <ul className="space-y-1 text-xs text-[var(--ink-secondary)]">
                  {(person.reasons || []).map((r) => (
                    <li key={r}>• {r}</li>
                  ))}
                </ul>
              </div>
              <div className="flex gap-2">
                <Button size="sm" onClick={() => connect(person.id)}>
                  <UserPlus className="h-3.5 w-3.5" />
                  {person.id.startsWith('user:') ? 'Send Request' : 'Connect'}
                </Button>
                <Link to={`/app/people/${person.id}`}>
                  <Button variant="secondary" size="sm">
                    Profile
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function NetworkGraphPage() {
  const subnav = useNetworkSubnav();
  const navigate = useNavigate();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { data, isLoading } = useQuery<{
    nodes: {
      id: string;
      kind: 'self' | 'company' | 'person' | 'contact';
      label: string;
      subtitle: string;
      href?: string;
      warmth?: string;
    }[];
    edges: { from: string; to: string; kind: string }[];
  }>({
    queryKey: ['network', 'graph'],
    queryFn: () => api('/network/graph'),
  });

  if (isLoading) return <LoadingState />;

  const nodes = data?.nodes || [];
  const edges = data?.edges || [];
  const cxCenter = 360;
  const cyCenter = 220;

  const positioned = nodes.map((node) => {
    if (node.kind === 'self') return { ...node, x: cxCenter, y: cyCenter };
    const ring = node.kind === 'company' ? 175 : 112;
    const peers = nodes.filter((n) => n.kind !== 'self');
    const peerIdx = peers.findIndex((p) => p.id === node.id);
    const angle =
      (peerIdx / Math.max(1, peers.length)) * Math.PI * 2 - Math.PI / 2;
    return {
      ...node,
      x: cxCenter + Math.cos(angle) * ring,
      y: cyCenter + Math.sin(angle) * ring,
    };
  });
  const posMap = new Map(positioned.map((n) => [n.id, n]));
  const selected = positioned.find((n) => n.id === selectedId) || positioned[0];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Network', to: '/app/network' },
          { label: 'Network Graph' },
        ]}
        title="Network Visualization"
        subtitle="Explore connected people, contacts, and organizations interactively. Select any node to inspect or open its profile."
        subnav={subnav}
      />

      {nodes.length <= 1 ? (
        <EmptyState
          icon={<UserCheck className="h-5 w-5" />}
          title="Your network graph starts with your first connection"
          description="Connect with professionals or add contacts in Relationships to populate your interactive map."
          action={
            <Link to="/app/network/suggested">
              <Button size="sm">Explore Suggested Connections</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-8 overflow-hidden p-3">
            <svg
              viewBox="0 0 720 440"
              className="w-full h-auto rounded-xl bg-[var(--bg-cream)]/55"
            >
              <title>Interactive Professional Network Graph</title>
              {edges.map((edge) => {
                const from = posMap.get(edge.from);
                const to = posMap.get(edge.to);
                if (!from || !to) return null;
                const highlighted =
                  selected?.id === from.id || selected?.id === to.id;
                return (
                  <line
                    key={`${edge.from}-${edge.to}-${edge.kind}`}
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    stroke={highlighted ? '#26745C' : '#C9C0AE'}
                    strokeWidth={highlighted ? 2.2 : 1.2}
                    strokeDasharray={edge.kind === 'member' ? '4 4' : undefined}
                  />
                );
              })}

              {positioned.map((node) => {
                const fill =
                  node.kind === 'self'
                    ? '#183F35'
                    : node.kind === 'company'
                      ? '#E9A94B'
                      : node.kind === 'person'
                        ? '#26745C'
                        : '#B9A9D5';
                const radius =
                  node.kind === 'self' ? 24 : node.kind === 'company' ? 16 : 14;
                const isSelected = selected?.id === node.id;
                return (
                  <a
                    key={node.id}
                    href={`#${node.id}`}
                    className="cursor-pointer focus:outline-none"
                    onClick={(e) => {
                      e.preventDefault();
                      setSelectedId(node.id);
                    }}
                    onDoubleClick={() => {
                      if (node.href) navigate(node.href);
                    }}
                  >
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={radius + (isSelected ? 4 : 0)}
                      fill={fill}
                      stroke={isSelected ? '#16231F' : '#FFFFFF'}
                      strokeWidth={isSelected ? 2.5 : 2}
                    />
                    <text
                      x={node.x}
                      y={node.y + radius + 14}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="600"
                      fill="#16231F"
                    >
                      {node.label.slice(0, 18)}
                    </text>
                  </a>
                );
              })}
            </svg>
          </Card>

          <Card className="lg:col-span-4 space-y-4">
            <h2 className="font-display text-base font-semibold">
              Selected Node
            </h2>
            {selected ? (
              <div className="space-y-3">
                <Badge tone="emerald">{selected.kind}</Badge>
                <div>
                  <p className="font-display text-lg font-semibold">
                    {selected.label}
                  </p>
                  <p className="text-sm text-[var(--ink-secondary)]">
                    {selected.subtitle}
                  </p>
                </div>
                {selected.href ? (
                  <Button size="sm" onClick={() => navigate(selected.href!)}>
                    Open Profile
                  </Button>
                ) : null}
              </div>
            ) : null}
            <div className="border-t border-[var(--border)] pt-3 text-xs text-[var(--ink-muted)] space-y-1">
              <p>• Dark Green: You</p>
              <p>• Emerald: Connected professionals</p>
              <p>• Lavender: Saved contacts</p>
              <p>• Amber: Organizations</p>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
