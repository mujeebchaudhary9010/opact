import { Hono } from 'hono';
import { z } from 'zod';
import {
  type AppVariables,
  notify,
  recordActivity,
  requireUser,
} from '../auth';
import { id, now, parseJson, type Row, str } from '../db';
import { HttpError } from '../http';
import { personOf } from '../present';

export const networkRoutes = new Hono<{ Variables: AppVariables }>();

const addConnectionSchema = z.object({
  personId: z.string().nullable().default(null),
  contactId: z.string().nullable().default(null),
  peerUserId: z.string().nullable().default(null),
});

const requestRespondSchema = z.object({
  action: z.enum(['accept', 'decline']),
});

networkRoutes.get('/overview', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const [connectionsCount, pendingRequests, contactsCount, skillsRows] =
    await Promise.all([
      db.get<{ count: number }>(
        'select count(*) as count from connections where user_id = ?',
        [userId],
      ),
      db.get<{ count: number }>(
        "select count(*) as count from connection_requests where to_user_id = ? and status = 'pending'",
        [userId],
      ),
      db.get<{ count: number }>(
        'select count(*) as count from contacts where user_id = ?',
        [userId],
      ),
      db.all<Row>('select name from skills where user_id = ?', [userId]),
    ]);

  const userSkills = new Set(
    skillsRows.map((r) => str(r, 'name').toLowerCase()),
  );
  const people = await db.all<Row>(
    `select p.*, c.name as company_name, d.name as department_name
     from people p join companies c on c.id = p.company_id
     left join company_departments d on d.id = p.department_id
     where c.origin = 'sample' or c.created_by = ?`,
    [userId],
  );
  const connectedIds = new Set(
    (
      await db.all<Row>(
        'select person_id from connections where user_id = ? and person_id is not null',
        [userId],
      )
    ).map((r) => str(r, 'person_id')),
  );

  const suggested = people
    .filter((p) => !connectedIds.has(str(p, 'id')))
    .map((row) => {
      const person = personOf(row);
      const sharedSkills = person.skills.filter((s) =>
        userSkills.has(s.toLowerCase()),
      );
      return { ...person, sharedSkills };
    })
    .sort((a, b) => b.sharedSkills.length - a.sharedSkills.length)
    .slice(0, 4);

  return c.json({
    data: {
      connectionsCount: Number(connectionsCount?.count ?? 0),
      pendingRequestsCount: Number(pendingRequests?.count ?? 0),
      contactsCount: Number(contactsCount?.count ?? 0),
      suggested,
    },
  });
});

networkRoutes.get('/connections', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const rows = await db.all<Row>(
    `select cn.id as connection_id, cn.created_at as connected_at, cn.peer_user_id,
            p.id as p_id, p.full_name as p_name, p.title as p_title, p.location as p_location,
            co.name as p_company, co.id as p_company_id,
            ct.id as c_id, ct.full_name as c_name, ct.title as c_title, ct.company_name as c_company, ct.location as c_location,
            up.full_name as u_name, up.headline as u_headline, up.location as u_location
     from connections cn
     left join people p on p.id = cn.person_id
     left join companies co on co.id = p.company_id
     left join contacts ct on ct.id = cn.contact_id
     left join profiles up on up.user_id = cn.peer_user_id
     where cn.user_id = ?
     order by cn.created_at desc`,
    [userId],
  );

  return c.json({
    data: rows.map((r) => ({
      id: str(r, 'connection_id'),
      connectedAt: str(r, 'connected_at'),
      personId: r.p_id
        ? str(r, 'p_id')
        : r.peer_user_id
          ? `user:${str(r, 'peer_user_id')}`
          : null,
      contactId: r.c_id ? str(r, 'c_id') : null,
      peerUserId: r.peer_user_id ? str(r, 'peer_user_id') : null,
      fullName:
        str(r, 'p_name') ||
        str(r, 'c_name') ||
        str(r, 'u_name') ||
        'Connection',
      title: str(r, 'p_title') || str(r, 'c_title') || str(r, 'u_headline'),
      companyName:
        str(r, 'p_company') ||
        str(r, 'c_company') ||
        (r.peer_user_id ? 'OPACT Member' : ''),
      companyId: r.p_company_id ? str(r, 'p_company_id') : null,
      location:
        str(r, 'p_location') || str(r, 'c_location') || str(r, 'u_location'),
    })),
  });
});

networkRoutes.post('/requests', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const input = z
    .object({
      toUserId: z.string().min(1),
      note: z.string().trim().max(500).default(''),
    })
    .parse(await c.req.json());

  if (input.toUserId === userId) {
    throw new HttpError(400, 'invalid', 'You cannot connect with yourself.');
  }
  const target = await db.get<Row>(
    "select id from users where id = ? and status = 'active'",
    [input.toUserId],
  );
  if (!target) throw new HttpError(404, 'not_found', 'OPACT member not found.');

  const already = await db.get(
    'select id from connections where user_id = ? and peer_user_id = ?',
    [userId, input.toUserId],
  );
  if (already) {
    return c.json({ data: { alreadyConnected: true } });
  }
  const existingReq = await db.get<Row>(
    "select id from connection_requests where from_user_id = ? and to_user_id = ? and status = 'pending'",
    [userId, input.toUserId],
  );
  if (existingReq) {
    return c.json({
      data: { id: str(existingReq, 'id'), alreadyPending: true },
    });
  }

  const reqId = id();
  const senderProfile = await db.get<Row>(
    'select full_name from profiles where user_id = ?',
    [userId],
  );
  await db.run(
    "insert into connection_requests (id, from_user_id, to_user_id, note, status, created_at) values (?, ?, ?, ?, 'pending', ?)",
    [reqId, userId, input.toUserId, input.note, now()],
  );
  await notify(
    db,
    input.toUserId,
    'networking',
    `New connection request from ${str(senderProfile, 'full_name') || 'an OPACT member'}`,
    input.note || 'Review and accept in Network Requests.',
    '/app/network/requests',
    `connreq:${reqId}`,
  );
  return c.json({ data: { id: reqId } }, 201);
});

networkRoutes.post('/connections', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const input = addConnectionSchema.parse(await c.req.json());
  if (!input.personId && !input.contactId && !input.peerUserId) {
    throw new HttpError(
      422,
      'invalid',
      'Specify a person, contact, or peer to connect.',
    );
  }
  if (input.personId) {
    const existing = await db.get(
      'select id from connections where user_id = ? and person_id = ?',
      [userId, input.personId],
    );
    if (existing)
      return c.json({
        data: { id: str(existing, 'id'), alreadyConnected: true },
      });
    const person = await db.get<Row>(
      'select id, full_name from people where id = ?',
      [input.personId],
    );
    if (!person) throw new HttpError(404, 'not_found', 'Person not found.');
    const connId = id();
    await db.run(
      'insert into connections (id, user_id, person_id, contact_id, peer_user_id, created_at) values (?, ?, ?, null, null, ?)',
      [connId, userId, input.personId, now()],
    );
    await recordActivity(
      db,
      userId,
      'network',
      `Added ${str(person, 'full_name')} to your network`,
      `/app/people/${input.personId}`,
    );
    return c.json({ data: { id: connId } }, 201);
  }
  if (input.contactId) {
    const contact = await db.get<Row>(
      'select id, full_name from contacts where id = ? and user_id = ?',
      [input.contactId, userId],
    );
    if (!contact) throw new HttpError(404, 'not_found', 'Contact not found.');
    const existing = await db.get(
      'select id from connections where user_id = ? and contact_id = ?',
      [userId, input.contactId],
    );
    if (existing)
      return c.json({
        data: { id: str(existing, 'id'), alreadyConnected: true },
      });
    const connId = id();
    await db.run(
      'insert into connections (id, user_id, person_id, contact_id, peer_user_id, created_at) values (?, ?, null, ?, null, ?)',
      [connId, userId, input.contactId, now()],
    );
    return c.json({ data: { id: connId } }, 201);
  }
  throw new HttpError(422, 'invalid', 'Unsupported connection target.');
});

networkRoutes.delete('/connections/:connectionId', async (c) => {
  const userId = requireUser(c);
  const result = await c
    .get('db')
    .run('delete from connections where id = ? and user_id = ?', [
      c.req.param('connectionId'),
      userId,
    ]);
  if (!result.changes)
    throw new HttpError(404, 'not_found', 'Connection not found.');
  return c.json({ data: { ok: true } });
});

networkRoutes.get('/requests', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const [incoming, outgoing] = await Promise.all([
    db.all<Row>(
      `select r.*, p.full_name, p.headline
       from connection_requests r
       left join profiles p on p.user_id = r.from_user_id
       where r.to_user_id = ?
       order by r.created_at desc`,
      [userId],
    ),
    db.all<Row>(
      `select r.*, p.full_name, p.headline
       from connection_requests r
       left join profiles p on p.user_id = r.to_user_id
       where r.from_user_id = ?
       order by r.created_at desc`,
      [userId],
    ),
  ]);
  return c.json({
    data: {
      incoming: incoming.map((r) => ({
        id: str(r, 'id'),
        fromUserId: str(r, 'from_user_id'),
        fullName: str(r, 'full_name') || 'OPACT member',
        headline: str(r, 'headline'),
        note: str(r, 'note'),
        status: str(r, 'status'),
        createdAt: str(r, 'created_at'),
      })),
      outgoing: outgoing.map((r) => ({
        id: str(r, 'id'),
        toUserId: str(r, 'to_user_id'),
        fullName: str(r, 'full_name') || 'OPACT member',
        headline: str(r, 'headline'),
        note: str(r, 'note'),
        status: str(r, 'status'),
        createdAt: str(r, 'created_at'),
      })),
    },
  });
});

networkRoutes.post('/requests/:requestId/respond', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const input = requestRespondSchema.parse(await c.req.json());
  const reqId = c.req.param('requestId');
  const row = await db.get<Row>(
    'select * from connection_requests where id = ? and to_user_id = ? and status = ?',
    [reqId, userId, 'pending'],
  );
  if (!row) throw new HttpError(404, 'not_found', 'Pending request not found.');
  const nextStatus = input.action === 'accept' ? 'accepted' : 'declined';
  await db.run('update connection_requests set status = ? where id = ?', [
    nextStatus,
    reqId,
  ]);
  if (input.action === 'accept') {
    const stamp = now();
    await db.run(
      'insert into connections (id, user_id, person_id, contact_id, peer_user_id, created_at) values (?, ?, null, null, ?, ?)',
      [id(), userId, str(row, 'from_user_id'), stamp],
    );
    await db.run(
      'insert into connections (id, user_id, person_id, contact_id, peer_user_id, created_at) values (?, ?, null, null, ?, ?)',
      [id(), str(row, 'from_user_id'), userId, stamp],
    );
    await notify(
      db,
      userId,
      'networking',
      'Connection accepted',
      'Added new connection to your network.',
      '/app/network',
    );
  }
  return c.json({ data: { status: nextStatus } });
});

networkRoutes.get('/suggested', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const [skillsRows, prefsRow, peopleRows, memberRows, connectedRows] =
    await Promise.all([
      db.all<Row>('select name from skills where user_id = ?', [userId]),
      db.get<Row>(
        'select industries from career_preferences where user_id = ?',
        [userId],
      ),
      db.all<Row>(
        `select p.*, c.name as company_name, c.industry as company_industry, d.name as department_name
         from people p join companies c on c.id = p.company_id
         left join company_departments d on d.id = p.department_id
         where c.origin in ('sample', 'live_api') or c.created_by = ?`,
        [userId],
      ),
      db.all<Row>(
        `select u.id as user_id, p.full_name, p.headline, p.location, p.summary, p.identity_type
         from users u join profiles p on p.user_id = u.id
         where u.id != ? and u.status = 'active' and p.discoverable = 1`,
        [userId],
      ),
      db.all<Row>(
        'select person_id, peer_user_id from connections where user_id = ?',
        [userId],
      ),
    ]);

  const userSkills = new Set(
    skillsRows.map((r) => str(r, 'name').toLowerCase()),
  );
  const industries = new Set(
    parseJson<string[]>(prefsRow?.industries, []).map((s) => s.toLowerCase()),
  );
  const connectedPeople = new Set(
    connectedRows.map((r) => str(r, 'person_id')).filter(Boolean),
  );
  const connectedPeers = new Set(
    connectedRows.map((r) => str(r, 'peer_user_id')).filter(Boolean),
  );

  const memberItems = await Promise.all(
    memberRows
      .filter((m) => !connectedPeers.has(str(m, 'user_id')))
      .map(async (m) => {
        const uid = str(m, 'user_id');
        const mSkills = (
          await db.all<Row>('select name from skills where user_id = ?', [uid])
        ).map((s) => str(s, 'name'));
        const sharedSkills = mSkills.filter((s) =>
          userSkills.has(s.toLowerCase()),
        );
        const reasons = [
          'Active OPACT member',
          ...(sharedSkills.length
            ? [`Shared skills: ${sharedSkills.join(', ')}`]
            : []),
        ];
        return {
          id: `user:${uid}`,
          userId: uid,
          companyId: '',
          companyName: 'OPACT Member',
          departmentId: null,
          departmentName: str(m, 'identity_type') || 'Member',
          fullName: str(m, 'full_name') || 'OPACT Member',
          headline: str(m, 'headline'),
          title: str(m, 'headline') || 'Member',
          location: str(m, 'location'),
          summary: str(m, 'summary'),
          skills: mSkills,
          experience: [],
          education: [],
          links: [],
          origin: 'member',
          sharedSkills,
          industryMatch: false,
          reasons,
          relevance: 3 + sharedSkills.length * 2,
        };
      }),
  );

  const catalogItems = peopleRows
    .filter((row) => !connectedPeople.has(str(row, 'id')))
    .map((row) => {
      const person = personOf(row);
      const sharedSkills = person.skills.filter((s) =>
        userSkills.has(s.toLowerCase()),
      );
      const industryMatch = industries.has(
        str(row, 'company_industry').toLowerCase(),
      );
      const reasons: string[] = [];
      if (sharedSkills.length)
        reasons.push(`Shared skills: ${sharedSkills.join(', ')}`);
      if (industryMatch)
        reasons.push(
          `Matches preferred industry (${str(row, 'company_industry')})`,
        );
      if (reasons.length === 0) reasons.push(`Active in ${person.companyName}`);
      return {
        ...person,
        userId: null as string | null,
        sharedSkills,
        industryMatch,
        reasons,
        relevance: sharedSkills.length * 2 + (industryMatch ? 1 : 0),
      };
    });

  return c.json({
    data: [...memberItems, ...catalogItems].sort(
      (a, b) => b.relevance - a.relevance,
    ),
  });
});

networkRoutes.get('/graph', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const [profile, connections, contacts] = await Promise.all([
    db.get<Row>('select full_name, headline from profiles where user_id = ?', [
      userId,
    ]),
    db.all<Row>(
      `select cn.id, cn.person_id, cn.contact_id, cn.peer_user_id,
              p.full_name as p_name, p.title as p_title, co.name as p_company,
              ct.full_name as c_name, ct.title as c_title, ct.company_name as c_company, ct.warmth as c_warmth,
              up.full_name as u_name, up.headline as u_headline
       from connections cn
       left join people p on p.id = cn.person_id
       left join companies co on co.id = p.company_id
       left join contacts ct on ct.id = cn.contact_id
       left join profiles up on up.user_id = cn.peer_user_id
       where cn.user_id = ?`,
      [userId],
    ),
    db.all<Row>(
      'select id, full_name, title, company_name, warmth from contacts where user_id = ?',
      [userId],
    ),
  ]);

  const nodes: {
    id: string;
    kind: 'self' | 'company' | 'person' | 'contact';
    label: string;
    subtitle: string;
    href?: string;
    warmth?: string;
  }[] = [
    {
      id: 'self',
      kind: 'self',
      label: str(profile, 'full_name') || 'You',
      subtitle: str(profile, 'headline') || 'Workspace owner',
      href: '/app/career/profile',
    },
  ];
  const edges: { from: string; to: string; kind: string }[] = [];
  const companyNodeIds = new Map<string, string>();

  const ensureCompany = (name: string) => {
    const clean = name.trim();
    if (!clean) return null;
    const key = clean.toLowerCase();
    const existing = companyNodeIds.get(key);
    if (existing) return existing;
    const nodeId = `org:${key}`;
    companyNodeIds.set(key, nodeId);
    nodes.push({
      id: nodeId,
      kind: 'company',
      label: clean,
      subtitle: 'Organization',
    });
    return nodeId;
  };

  for (const conn of connections) {
    if (conn.peer_user_id) {
      const nodeId = `member:${str(conn, 'peer_user_id')}`;
      nodes.push({
        id: nodeId,
        kind: 'person',
        label: str(conn, 'u_name') || 'OPACT Member',
        subtitle: str(conn, 'u_headline') || 'Member',
        href: `/app/people/user:${str(conn, 'peer_user_id')}`,
      });
      edges.push({ from: 'self', to: nodeId, kind: 'connected' });
    } else if (conn.person_id) {
      const nodeId = `person:${str(conn, 'person_id')}`;
      nodes.push({
        id: nodeId,
        kind: 'person',
        label: str(conn, 'p_name'),
        subtitle: str(conn, 'p_title'),
        href: `/app/people/${str(conn, 'person_id')}`,
      });
      edges.push({ from: 'self', to: nodeId, kind: 'connected' });
      const compId = ensureCompany(str(conn, 'p_company'));
      if (compId) edges.push({ from: nodeId, to: compId, kind: 'member' });
    } else if (conn.contact_id) {
      const nodeId = `contact:${str(conn, 'contact_id')}`;
      if (!nodes.some((n) => n.id === nodeId)) {
        nodes.push({
          id: nodeId,
          kind: 'contact',
          label: str(conn, 'c_name'),
          subtitle: str(conn, 'c_title'),
          warmth: str(conn, 'c_warmth'),
          href: `/app/relationships/contacts/${str(conn, 'contact_id')}`,
        });
      }
      edges.push({ from: 'self', to: nodeId, kind: 'connected' });
      const compId = ensureCompany(str(conn, 'c_company'));
      if (compId) edges.push({ from: nodeId, to: compId, kind: 'member' });
    }
  }

  for (const ct of contacts) {
    const nodeId = `contact:${str(ct, 'id')}`;
    if (!nodes.some((n) => n.id === nodeId)) {
      nodes.push({
        id: nodeId,
        kind: 'contact',
        label: str(ct, 'full_name'),
        subtitle: str(ct, 'title') || 'Saved contact',
        warmth: str(ct, 'warmth'),
        href: `/app/relationships/contacts/${str(ct, 'id')}`,
      });
      edges.push({ from: 'self', to: nodeId, kind: 'contact' });
      const compId = ensureCompany(str(ct, 'company_name'));
      if (compId) edges.push({ from: nodeId, to: compId, kind: 'member' });
    }
  }

  return c.json({ data: { nodes, edges } });
});
