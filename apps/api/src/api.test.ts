import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from './app';
import { randomToken } from './crypto';
import { type Db, migrate, openSqlite } from './db';
import { seedSample } from './seed';

describe('OPACT API integration', () => {
  let db: Db;
  let app: ReturnType<typeof createApp>;
  let cookie = '';
  let userId = '';

  const headers = (extra: Record<string, string> = {}) => ({
    'content-type': 'application/json',
    'x-opact-client': 'web',
    ...(cookie ? { cookie } : {}),
    ...extra,
  });

  beforeAll(async () => {
    db = openSqlite(':memory:');
    await migrate(db);
    await seedSample(db);
    app = createApp({
      db,
      encryptionKey: randomToken(32),
      webOrigin: 'http://localhost:5173',
      isProd: false,
      driver: 'local',
    });
  });

  afterAll(async () => {
    // in-memory sqlite closes automatically
  });

  it('reports healthy database connection', async () => {
    const res = await app.request('/api/health');
    expect(res.status).toBe(200);
    const body = (await res.json()) as { data: { ok: boolean } };
    expect(body.data.ok).toBe(true);
  });

  it('rejects state-changing calls without x-opact-client header', async () => {
    const res = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'a@example.com',
        password: 'password1234',
      }),
    });
    expect(res.status).toBe(403);
  });

  it('registers, verifies email, logs in, and completes onboarding', async () => {
    const reg = await app.request('/api/auth/register', {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({
        email: 'maya@opact.test',
        password: 'StrongPassword123!',
        fullName: 'Maya Lin',
      }),
    });
    expect(reg.status).toBe(200);
    const regJson = (await reg.json()) as { data: { devUrl: string } };
    const token = new URL(regJson.data.devUrl).searchParams.get('token');
    expect(token).toBeTruthy();

    const verify = await app.request('/api/auth/verify-email', {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ token }),
    });
    expect(verify.status).toBe(200);
    const setCookie = verify.headers.get('set-cookie');
    expect(setCookie).toContain('opact_session=');
    cookie = setCookie!.split(';')[0];
    const verifyJson = (await verify.json()) as {
      data: { user: { id: string } };
    };
    userId = verifyJson.data.user.id;
    expect(userId).toBeTruthy();

    const onboarding = await app.request('/api/career/onboarding', {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({
        identityType: 'seeker',
        fullName: 'Maya Lin',
        location: 'Lisbon',
        headline: 'Senior TypeScript & React Engineer',
        educationSummary: 'B.S. Computer Science',
        experienceSummary: '6 years building web products',
        skills: ['TypeScript', 'React', 'Accessibility'],
        desiredRoles: ['Product engineer'],
        industries: ['Software'],
        locations: ['Lisbon'],
        salaryMin: 70000,
        salaryMax: 95000,
        currency: 'USD',
        employmentTypes: ['full_time'],
        arrangements: ['hybrid'],
        goals: ['Lead front-end architecture at a mission-driven studio'],
        aiProfileConsent: true,
      }),
    });
    expect(onboarding.status).toBe(200);
  });

  it('computes dashboard, job compatibility scores, and saved jobs', async () => {
    const dash = await app.request('/api/dashboard', { headers: { cookie } });
    expect(dash.status).toBe(200);
    const dashJson = (await dash.json()) as {
      data: { onboardingCompleted: boolean; opportunities: { id: string }[] };
    };
    expect(dashJson.data.onboardingCompleted).toBe(true);
    expect(dashJson.data.opportunities.length).toBeGreaterThan(0);

    const jobs = await app.request('/api/jobs?q=Product', {
      headers: { cookie },
    });
    expect(jobs.status).toBe(200);
    const jobsJson = (await jobs.json()) as {
      data: { items: { id: string; score: number | null }[] };
    };
    expect(jobsJson.data.items.length).toBeGreaterThan(0);
    const firstJob = jobsJson.data.items[0];
    expect(firstJob.score).not.toBeNull();

    const save = await app.request(`/api/jobs/${firstJob.id}/save`, {
      method: 'POST',
      headers: headers(),
    });
    expect(save.status).toBe(200);
    const saved = await app.request('/api/jobs/saved', { headers: { cookie } });
    const savedJson = (await saved.json()) as { data: { id: string }[] };
    expect(savedJson.data.some((j) => j.id === firstJob.id)).toBe(true);
  });

  it('explores companies, departments, org chart, and individual people', async () => {
    const list = await app.request('/api/companies', { headers: { cookie } });
    expect(list.status).toBe(200);
    const org = await app.request('/api/companies/co_northwind/org', {
      headers: { cookie },
    });
    expect(org.status).toBe(200);
    const orgJson = (await org.json()) as {
      data: {
        departments: unknown[];
        people: unknown[];
        relationships: { verification: string }[];
      };
    };
    expect(orgJson.data.departments.length).toBe(2);
    expect(orgJson.data.people.length).toBe(2);
    expect(orgJson.data.relationships[0].verification).toBe('illustrated');

    const person = await app.request('/api/people/pe_nw_rafa', {
      headers: { cookie },
    });
    expect(person.status).toBe(200);
  });

  it('manages contacts, interactions, follow-ups, and network graph', async () => {
    const fromPerson = await app.request(
      '/api/relationships/contacts/from-person',
      {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ personId: 'pe_nw_rafa' }),
      },
    );
    expect(fromPerson.status).toBe(201);
    const { data: created } = (await fromPerson.json()) as {
      data: { id: string };
    };

    const interaction = await app.request(
      `/api/relationships/contacts/${created.id}/interactions`,
      {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({
          channel: 'coffee',
          summary: 'Wait — schema checks enum',
          occurredAt: '2026-12-10',
        }),
      },
    );
    expect(interaction.status).toBe(422);

    const validInteraction = await app.request(
      `/api/relationships/contacts/${created.id}/interactions`,
      {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({
          channel: 'meeting',
          summary: 'Discussed museum collection UI architecture.',
          occurredAt: '2026-12-10',
        }),
      },
    );
    expect(validInteraction.status).toBe(201);

    const followUp = await app.request('/api/relationships/follow-ups', {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({
        contactId: created.id,
        dueOn: '2026-12-18',
        note: 'Share TypeScript accessibility notes',
      }),
    });
    expect(followUp.status).toBe(201);

    const graph = await app.request('/api/network/graph', {
      headers: { cookie },
    });
    expect(graph.status).toBe(200);
    const graphJson = (await graph.json()) as {
      data: { nodes: unknown[]; edges: unknown[] };
    };
    expect(graphJson.data.nodes.length).toBeGreaterThanOrEqual(2);
  });

  it('tracks applications, Kanban stage changes, interviews, and offers', async () => {
    const appCreate = await app.request('/api/applications', {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({
        jobId: 'job_nw_engineer',
        companyName: 'Northwind Atelier',
        roleTitle: 'Product engineer',
        location: 'Lisbon',
        status: 'preparing',
        notes: 'Tailoring portfolio cases',
        deadline: '2026-12-22',
        nextAction: 'Submit application',
      }),
    });
    expect(appCreate.status).toBe(201);
    const { data: appCreated } = (await appCreate.json()) as {
      data: { id: string };
    };

    const stageMove = await app.request(
      `/api/applications/${appCreated.id}/status`,
      {
        method: 'PATCH',
        headers: headers(),
        body: JSON.stringify({
          status: 'interview',
          note: 'Invited to technical conversation',
        }),
      },
    );
    expect(stageMove.status).toBe(200);

    const iv = await app.request('/api/interviews', {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({
        applicationId: appCreated.id,
        companyName: 'Northwind Atelier',
        roleTitle: 'Product engineer',
        scheduledAt: '2026-12-24T14:00:00Z',
        durationMin: 60,
        format: 'video',
        location: 'Video room',
        notes: 'Focus on design systems',
      }),
    });
    expect(iv.status).toBe(201);

    const offer = await app.request('/api/offers', {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({
        applicationId: appCreated.id,
        companyName: 'Northwind Atelier',
        roleTitle: 'Product engineer',
        baseSalary: 88000,
        currency: 'USD',
        arrangement: 'hybrid',
        location: 'Lisbon',
      }),
    });
    expect(offer.status).toBe(201);
  });

  it('encrypts BYOK AI keys without exposing them and handles unconfigured email sending honestly', async () => {
    const saveKey = await app.request('/api/ai/providers', {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({
        provider: 'gemini',
        apiKey: 'AIzaSyDummyKeyForEncryptionTest9999',
        model: 'gemini-2.0-flash',
      }),
    });
    expect(saveKey.status).toBe(200);

    const listKeys = await app.request('/api/ai/providers', {
      headers: { cookie },
    });
    const listText = await listKeys.text();
    expect(listText).not.toContain('AIzaSyDummyKeyForEncryptionTest9999');
    expect(listText).toContain('9999');

    const draft = await app.request('/api/inbox/drafts', {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({
        toLabel: 'hiring@northwind.example',
        subject: 'Thank you',
        body: 'Appreciate the conversation today.',
      }),
    });
    expect(draft.status).toBe(201);
    const { data: draftData } = (await draft.json()) as {
      data: { id: string };
    };

    const sendDraft = await app.request(
      `/api/inbox/drafts/${draftData.id}/send`,
      {
        method: 'POST',
        headers: headers(),
      },
    );
    expect(sendDraft.status).toBe(503);
  });

  it('auto-extracts structured CV sections into user career records', async () => {
    const form = new FormData();
    form.append(
      'text',
      `Alex Rivera
Senior Full-Stack Engineer | TypeScript, React, PostgreSQL

Experience
Staff Engineer — CloudScale Inc (2022 - Present)
Built multi-tenant analytics APIs.

Education
B.S. Computer Science, State University (2016 - 2020)

Projects
OpenTrace — Distributed tracing CLI in Go

Certifications
AWS Solutions Architect Associate

Skills: TypeScript, React, PostgreSQL, Docker, Kubernetes`,
    );

    const res = await app.request('/api/career/cv/extract-and-save', {
      method: 'POST',
      headers: {
        'x-opact-client': 'web',
        cookie,
      },
      body: form,
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      data: {
        added: {
          skillsAdded: number;
          experiencesAdded: number;
          educationAdded: number;
          projectsAdded: number;
        };
      };
    };
    expect(body.data.added.skillsAdded).toBeGreaterThan(0);
    expect(body.data.added.experiencesAdded).toBeGreaterThan(0);
    expect(body.data.added.educationAdded).toBeGreaterThan(0);
    expect(body.data.added.projectsAdded).toBeGreaterThan(0);
  });

  it('supports public legal docs, admin controls, and multi-user peer connections', async () => {
    const termsRes = await app.request('/api/public/legal/terms');
    expect(termsRes.status).toBe(200);

    // Non-admin user must be blocked from admin endpoints
    const nonAdmin = await app.request('/api/admin/overview', {
      headers: { cookie },
    });
    expect(nonAdmin.status).toBe(403);

    // Register and verify a second regular OPACT user to test multi-user discovery & peer request
    const reg2 = await app.request('/api/auth/register', {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({
        email: 'peer@example.com',
        password: 'PeerPassword123!',
        fullName: 'Jordan Peer',
      }),
    });
    expect(reg2.status).toBe(200);
    const reg2Json = (await reg2.json()) as {
      data: { devUrl: string };
    };
    const token2 = new URL(reg2Json.data.devUrl).searchParams.get('token');
    const ver2 = await app.request('/api/auth/verify-email', {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ token: token2 }),
    });
    expect(ver2.status).toBe(200);

    // Non-admin can discover other OPACT members and send connection request
    const peopleRes = await app.request('/api/people', {
      headers: { cookie },
    });
    expect(peopleRes.status).toBe(200);
    const peopleJson = (await peopleRes.json()) as {
      data: { id: string; origin?: string }[];
    };
    const member = peopleJson.data.find((p) => p.id.startsWith('user:'));
    expect(member).toBeTruthy();

    if (member) {
      const peerReq = await app.request('/api/network/requests', {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({
          toUserId: member.id.slice(5),
          note: 'Hello from integration test',
        }),
      });
      expect(peerReq.status).toBe(201);
    }

    // Seeded dev admin signs in and uses admin controls
    const adminLogin = await app.request('/api/auth/login', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-opact-client': 'web',
      },
      body: JSON.stringify({
        email: 'admin@opact.local',
        password: 'OpactAdmin!2026',
      }),
    });
    expect(adminLogin.status).toBe(200);
    const adminCookie = (adminLogin.headers.get('set-cookie') || '').split(
      ';',
    )[0];
    expect(adminCookie).toBeTruthy();

    const adminOverview = await app.request('/api/admin/overview', {
      headers: { cookie: adminCookie },
    });
    expect(adminOverview.status).toBe(200);

    const updateTerms = await app.request('/api/admin/legal/terms', {
      method: 'PUT',
      headers: {
        'content-type': 'application/json',
        'x-opact-client': 'web',
        cookie: adminCookie,
      },
      body: JSON.stringify({
        title: 'OPACT Terms of Service (Updated)',
        content: 'Updated transparent terms for multi-user OPACT workspace.',
      }),
    });
    expect(updateTerms.status).toBe(200);

    const broadcast = await app.request('/api/admin/notifications/broadcast', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-opact-client': 'web',
        cookie: adminCookie,
      },
      body: JSON.stringify({
        title: 'Maintenance Notice',
        body: 'All OPACT workspaces synced smoothly.',
      }),
    });
    expect(broadcast.status).toBe(200);

    // Admin overview includes full application funnel & analytics
    const overviewJson = (await adminOverview.json()) as {
      data: {
        applicationFunnel: { stage: string; count: number }[];
        topSkills: { name: string; count: number }[];
      };
    };
    expect(overviewJson.data.applicationFunnel.length).toBe(7);

    // Admin can inspect and manage target user's full workspace
    const wsRes = await app.request(`/api/admin/users/${userId}/workspace`, {
      headers: { cookie: adminCookie },
    });
    expect(wsRes.status).toBe(200);
    const wsJson = (await wsRes.json()) as {
      data: {
        skills: { id: string }[];
        applications: { id: string }[];
      };
    };
    expect(wsJson.data.skills.length).toBeGreaterThan(0);

    const editProfile = await app.request(
      `/api/admin/users/${userId}/profile`,
      {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          'x-opact-client': 'web',
          cookie: adminCookie,
        },
        body: JSON.stringify({ headline: 'Staff Architect (Admin Verified)' }),
      },
    );
    expect(editProfile.status).toBe(200);

    // Second CV auto-extraction works repeatedly without failing
    const secondCvForm = new FormData();
    secondCvForm.append(
      'text',
      `Alex Rivera\nWork Experience:\nPrincipal Engineer — Horizon Systems (2024 - Present)\nTechnical Skills: Rust, GraphQL, Kubernetes`,
    );
    secondCvForm.append('refreshProfile', 'true');
    const secondCvRes = await app.request('/api/career/cv/extract-and-save', {
      method: 'POST',
      headers: {
        'x-opact-client': 'web',
        cookie,
      },
      body: secondCvForm,
    });
    expect(secondCvRes.status).toBe(200);
    const secondCvJson = (await secondCvRes.json()) as {
      data: { added: { skillsAdded: number; experiencesAdded: number } };
    };
    expect(secondCvJson.data.added.skillsAdded).toBeGreaterThan(0);
    expect(secondCvJson.data.added.experiencesAdded).toBeGreaterThan(0);

    // Admin impersonation & safe return
    const impRes = await app.request(`/api/admin/users/${userId}/impersonate`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-opact-client': 'web',
        cookie: adminCookie,
      },
    });
    expect(impRes.status).toBe(200);
    const impCookies = impRes.headers.get('set-cookie') || '';
    expect(impCookies).toContain('opact_admin_origin=');
  });
});
