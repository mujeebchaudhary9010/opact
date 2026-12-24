import { hashPassword } from './crypto';
import type { Db } from './db';
import { id, now } from './db';

const stamp = '2026-01-15T09:00:00.000Z';

type Company = {
  id: string;
  name: string;
  industry: string;
  description: string;
  website: string;
  headquarters: string;
  locations: string[];
  size: string;
  logoColor: string;
  founded: string;
  departments: {
    id: string;
    name: string;
    summary: string;
    parentId?: string;
  }[];
  people: {
    id: string;
    departmentId: string;
    name: string;
    title: string;
    location: string;
    summary: string;
    skills: string[];
    managerId?: string;
  }[];
  jobs: {
    id: string;
    title: string;
    location: string;
    arrangement: string;
    employmentType: string;
    level: string;
    category: string;
    salaryMin: number | null;
    salaryMax: number | null;
    description: string;
    responsibilities: string;
    requirements: string;
    qualifications: string;
    skills: string[];
  }[];
};

const companies: Company[] = [
  {
    id: 'co_northwind',
    name: 'Northwind Atelier',
    industry: 'Software',
    description:
      'Fictional product studio used as sample catalog data. Northwind designs calm software for independent museums and archives.',
    website: 'https://example.com/northwind-atelier',
    headquarters: 'Lisbon',
    locations: ['Lisbon', 'Porto'],
    size: '40–80',
    logoColor: '#183F35',
    founded: '2016',
    departments: [
      {
        id: 'dep_nw_product',
        name: 'Product',
        summary: 'Sample department. Shapes the studio roadmap.',
      },
      {
        id: 'dep_nw_eng',
        name: 'Engineering',
        summary: 'Sample department. Builds the archive tools.',
        parentId: 'dep_nw_product',
      },
    ],
    people: [
      {
        id: 'pe_nw_ines',
        departmentId: 'dep_nw_product',
        name: 'Inês Calder',
        title: 'Studio director',
        location: 'Lisbon',
        summary:
          'Fictional sample profile. Leads the studio in this catalog only.',
        skills: ['Product strategy', 'Facilitation'],
      },
      {
        id: 'pe_nw_rafa',
        departmentId: 'dep_nw_eng',
        name: 'Rafael Moss',
        title: 'Product engineer',
        location: 'Lisbon',
        summary:
          'Fictional sample profile. Works on collection software in this catalog only.',
        skills: ['TypeScript', 'React'],
        managerId: 'pe_nw_ines',
      },
    ],
    jobs: [
      {
        id: 'job_nw_engineer',
        title: 'Product engineer',
        location: 'Lisbon',
        arrangement: 'hybrid',
        employmentType: 'full_time',
        level: 'senior',
        category: 'Engineering',
        salaryMin: 70000,
        salaryMax: 92000,
        description:
          'Sample listing. Help a fictional museum studio improve its collection tools.',
        responsibilities:
          'Ship interface work\nPair with archivists on workflows\nCare for the design system',
        requirements:
          'Strong TypeScript and React\nExperience explaining tradeoffs in writing',
        qualifications:
          'Bachelor degree is mentioned here only as sample text.',
        skills: ['TypeScript', 'React', 'Accessibility'],
      },
    ],
  },
  {
    id: 'co_lumen',
    name: 'Lumen Field',
    industry: 'Climate',
    description:
      'Fictional sample company. Lumen Field publishes field instruments and software for watershed research groups.',
    website: 'https://example.com/lumen-field',
    headquarters: 'Portland',
    locations: ['Portland', 'Remote'],
    size: '80–150',
    logoColor: '#26745C',
    founded: '2014',
    departments: [
      {
        id: 'dep_lf_science',
        name: 'Field science',
        summary: 'Sample department for instrument programs.',
      },
      {
        id: 'dep_lf_soft',
        name: 'Software',
        summary: 'Sample department for the research console.',
        parentId: 'dep_lf_science',
      },
    ],
    people: [
      {
        id: 'pe_lf_maya',
        departmentId: 'dep_lf_science',
        name: 'Maya Ellison',
        title: 'Program lead',
        location: 'Portland',
        summary: 'Fictional sample profile for the catalog.',
        skills: ['Field research', 'Partnerships'],
      },
      {
        id: 'pe_lf_jonah',
        departmentId: 'dep_lf_soft',
        name: 'Jonah Adeyemi',
        title: 'Data platform engineer',
        location: 'Remote',
        summary: 'Fictional sample profile. Does not represent a real person.',
        skills: ['Python', 'PostgreSQL'],
        managerId: 'pe_lf_maya',
      },
    ],
    jobs: [
      {
        id: 'job_lf_data',
        title: 'Data platform engineer',
        location: 'Remote',
        arrangement: 'remote',
        employmentType: 'full_time',
        level: 'mid',
        category: 'Data',
        salaryMin: 110000,
        salaryMax: 140000,
        description:
          'Sample listing. Build pipelines for fictional watershed sensors.',
        responsibilities:
          'Model sensor streams\nDocument data contracts\nSupport research users',
        requirements: 'Python and SQL\nComfort with messy field data',
        qualifications: '',
        skills: ['Python', 'PostgreSQL', 'Data modeling'],
      },
    ],
  },
  {
    id: 'co_harbor',
    name: 'Harbor & Co',
    industry: 'Media',
    description:
      'Fictional independent publisher in the sample catalog. Harbor & Co prints essays and runs a small membership.',
    website: 'https://example.com/harbor-and-co',
    headquarters: 'Dublin',
    locations: ['Dublin'],
    size: '15–40',
    logoColor: '#8C4A3A',
    founded: '2009',
    departments: [
      {
        id: 'dep_hb_edit',
        name: 'Editorial',
        summary: 'Sample editorial group.',
      },
    ],
    people: [
      {
        id: 'pe_hb_nora',
        departmentId: 'dep_hb_edit',
        name: 'Nora Quinn',
        title: 'Managing editor',
        location: 'Dublin',
        summary: 'Fictional sample profile.',
        skills: ['Editing', 'Audience research'],
      },
    ],
    jobs: [
      {
        id: 'job_hb_editor',
        title: 'Audience editor',
        location: 'Dublin',
        arrangement: 'hybrid',
        employmentType: 'full_time',
        level: 'mid',
        category: 'Editorial',
        salaryMin: 48000,
        salaryMax: 62000,
        description: 'Sample listing. Shape a fictional membership journal.',
        responsibilities:
          'Edit essays\nPlan the membership calendar\nRead reader mail with care',
        requirements: 'A portfolio of editing\nClear written judgment',
        qualifications: '',
        skills: ['Editing', 'Writing'],
      },
    ],
  },
  {
    id: 'co_kindred',
    name: 'Kindred Health',
    industry: 'Healthcare',
    description:
      'Fictional sample clinic network. Kindred Health coordinates neighborhood care teams.',
    website: 'https://example.com/kindred-health',
    headquarters: 'Austin',
    locations: ['Austin', 'San Antonio'],
    size: '150–300',
    logoColor: '#3E6B8A',
    founded: '2018',
    departments: [
      {
        id: 'dep_kh_ops',
        name: 'Care operations',
        summary: 'Sample operations group.',
      },
      {
        id: 'dep_kh_prod',
        name: 'Product',
        summary: 'Sample product group.',
        parentId: 'dep_kh_ops',
      },
    ],
    people: [
      {
        id: 'pe_kh_leah',
        departmentId: 'dep_kh_ops',
        name: 'Leah Okonkwo',
        title: 'Operations director',
        location: 'Austin',
        summary: 'Fictional sample profile.',
        skills: ['Operations', 'Coaching'],
      },
      {
        id: 'pe_kh_sam',
        departmentId: 'dep_kh_prod',
        name: 'Samir Haddad',
        title: 'Product manager',
        location: 'Austin',
        summary: 'Fictional sample profile.',
        skills: ['Product management', 'Research'],
        managerId: 'pe_kh_leah',
      },
    ],
    jobs: [
      {
        id: 'job_kh_pm',
        title: 'Product manager, care journeys',
        location: 'Austin',
        arrangement: 'onsite',
        employmentType: 'full_time',
        level: 'senior',
        category: 'Product',
        salaryMin: 130000,
        salaryMax: 155000,
        description:
          'Sample listing. Improve a fictional patient follow-up journey.',
        responsibilities:
          'Write problem briefs\nSit with care teams\nSequence delivery with engineering',
        requirements:
          'Shipped healthcare or operations software\nComfort in clinics',
        qualifications: 'No degree requirement is stated.',
        skills: ['Product management', 'Research', 'Writing'],
      },
    ],
  },
  {
    id: 'co_sable',
    name: 'Sable Robotics',
    industry: 'Hardware',
    description:
      'Fictional sample company. Sable builds small inspection robots for warehouses.',
    website: 'https://example.com/sable-robotics',
    headquarters: 'Detroit',
    locations: ['Detroit'],
    size: '80–150',
    logoColor: '#243044',
    founded: '2019',
    departments: [
      { id: 'dep_sb_hw', name: 'Hardware', summary: 'Sample hardware group.' },
    ],
    people: [
      {
        id: 'pe_sb_otto',
        departmentId: 'dep_sb_hw',
        name: 'Otto Lang',
        title: 'Mechanical lead',
        location: 'Detroit',
        summary: 'Fictional sample profile.',
        skills: ['Mechanical design', 'Prototyping'],
      },
    ],
    jobs: [
      {
        id: 'job_sb_mech',
        title: 'Mechanical engineer',
        location: 'Detroit',
        arrangement: 'onsite',
        employmentType: 'full_time',
        level: 'junior',
        category: 'Hardware',
        salaryMin: 78000,
        salaryMax: 96000,
        description:
          'Sample listing. Prototype inspection hardware for a fictional warehouse robot.',
        responsibilities: 'CAD revisions\nBench tests\nWrite short build notes',
        requirements: 'Hands-on prototyping\nReadable technical notes',
        qualifications:
          'Bachelor degree in mechanical engineering or equivalent practice.',
        skills: ['CAD', 'Prototyping'],
      },
    ],
  },
  {
    id: 'co_marlowe',
    name: 'Marlowe Civic',
    industry: 'Public interest',
    description:
      'Fictional sample nonprofit. Marlowe Civic helps city teams publish understandable service guides.',
    website: 'https://example.com/marlowe-civic',
    headquarters: 'Chicago',
    locations: ['Chicago', 'Remote'],
    size: '15–40',
    logoColor: '#6B4C7A',
    founded: '2021',
    departments: [
      {
        id: 'dep_mc_delivery',
        name: 'Delivery',
        summary: 'Sample delivery group.',
      },
    ],
    people: [
      {
        id: 'pe_mc_ada',
        departmentId: 'dep_mc_delivery',
        name: 'Ada Mensah',
        title: 'Design lead',
        location: 'Chicago',
        summary: 'Fictional sample profile.',
        skills: ['Service design', 'Writing'],
      },
    ],
    jobs: [
      {
        id: 'job_mc_design',
        title: 'Service designer',
        location: 'Chicago',
        arrangement: 'hybrid',
        employmentType: 'contract',
        level: 'mid',
        category: 'Design',
        salaryMin: null,
        salaryMax: null,
        description:
          'Sample listing. Contract design work for a fictional civic guide. Pay is intentionally unpublished.',
        responsibilities:
          'Map a service\nTest language with residents\nHand off specs',
        requirements: 'Case studies of public or community work',
        qualifications: '',
        skills: ['Service design', 'Facilitation', 'Writing'],
      },
    ],
  },
];

const resources = [
  {
    id: 'res_mdn_js',
    title: 'JavaScript guide',
    url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide',
    skill: 'JavaScript',
    kind: 'reference',
  },
  {
    id: 'res_mdn_a11y',
    title: 'Accessibility guide',
    url: 'https://developer.mozilla.org/en-US/docs/Learn/Accessibility',
    skill: 'Accessibility',
    kind: 'reference',
  },
  {
    id: 'res_python',
    title: 'Python tutorial',
    url: 'https://docs.python.org/3/tutorial/',
    skill: 'Python',
    kind: 'reference',
  },
];

export async function seedSample(db: Db): Promise<void> {
  await seedCore(db);
  if (process.env.OPACT_SKIP_SAMPLE_SEED === '1') return;
  const existing = await db.get<{ count: number }>(
    'select count(*) as count from companies where origin = ?',
    ['sample'],
  );
  if (Number(existing?.count ?? 0) > 0) return;

  for (const company of companies) {
    await db.run(
      `insert into companies (id, name, industry, description, website, headquarters, locations_json, size, logo_color, founded, origin, created_by, created_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'sample', null, ?)`,
      [
        company.id,
        company.name,
        company.industry,
        company.description,
        company.website,
        company.headquarters,
        JSON.stringify(company.locations),
        company.size,
        company.logoColor,
        company.founded,
        stamp,
      ],
    );
    for (const department of company.departments) {
      await db.run(
        `insert into company_departments (id, company_id, name, summary, parent_id) values (?, ?, ?, ?, ?)`,
        [
          department.id,
          company.id,
          department.name,
          department.summary,
          department.parentId ?? null,
        ],
      );
    }
    for (const person of company.people) {
      await db.run(
        `insert into people (id, company_id, department_id, full_name, headline, title, location, summary, skills_json, experience_json, education_json, links_json, origin, created_at)
         values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'sample', ?)`,
        [
          person.id,
          company.id,
          person.departmentId,
          person.name,
          person.title,
          person.title,
          person.location,
          person.summary,
          JSON.stringify(person.skills),
          JSON.stringify([
            {
              title: person.title,
              organization: company.name,
              note: 'Sample catalog entry only.',
            },
          ]),
          JSON.stringify([]),
          JSON.stringify([]),
          stamp,
        ],
      );
    }
    for (const person of company.people) {
      if (!person.managerId) continue;
      await db.run(
        `insert into org_relationships (id, company_id, person_id, manager_id, verification, note) values (?, ?, ?, ?, 'illustrated', ?)`,
        [
          `org_${person.id}`,
          company.id,
          person.id,
          person.managerId,
          'Illustrated for the sample catalog. This is not a verified reporting line.',
        ],
      );
    }
    for (const job of company.jobs) {
      await db.run(
        `insert into jobs (id, company_id, title, location, arrangement, employment_type, level, category, salary_min, salary_max, currency, description, responsibilities, requirements, qualifications, skills_json, posted_at, apply_url, origin, created_by, created_at)
         values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'USD', ?, ?, ?, ?, ?, ?, '', 'sample', null, ?)`,
        [
          job.id,
          company.id,
          job.title,
          job.location,
          job.arrangement,
          job.employmentType,
          job.level,
          job.category,
          job.salaryMin,
          job.salaryMax,
          job.description,
          job.responsibilities,
          job.requirements,
          job.qualifications,
          JSON.stringify(job.skills),
          stamp,
          stamp,
        ],
      );
    }
  }

  for (const resource of resources) {
    await db.run(
      `insert into learning_resources (id, user_id, title, url, skill_name, kind, origin, created_at) values (?, null, ?, ?, ?, ?, 'curated', ?)`,
      [
        resource.id,
        resource.title,
        resource.url,
        resource.skill,
        resource.kind,
        now(),
      ],
    );
  }
}

async function seedCore(db: Db): Promise<void> {
  const plans = await db.get('select id from plans where id = ?', ['free']);
  if (!plans) {
    await db.run(
      `insert into plans (id, name, price_cents, summary, features_json) values (?, ?, ?, ?, ?)`,
      [
        'free',
        'Free',
        0,
        'The complete personal workspace. Bring your own AI key.',
        JSON.stringify([
          'Full Career Profile & AI CV Auto-Extract',
          'Live & Sample Opportunity Discovery',
          'Multi-user Network & Relationship CRM',
          'Application Kanban, Interviews & Offers',
          'Unrestricted BYOK AI Assistant',
        ]),
      ],
    );
    await db.run(
      `insert into plans (id, name, price_cents, summary, features_json) values (?, ?, ?, ?, ?)`,
      [
        'plus',
        'Plus',
        1200,
        'Reserved for when billing is connected.',
        JSON.stringify([
          'Everything in Free',
          'Shared team spaces — roadmap',
          'Priority support — roadmap',
        ]),
      ],
    );
    await db.run(
      `insert into plans (id, name, price_cents, summary, features_json) values (?, ?, ?, ?, ?)`,
      [
        'pro',
        'Pro',
        2900,
        'Reserved for organization workspaces.',
        JSON.stringify([
          'Everything in Plus',
          'Organization charts you administer',
          'Seat management',
        ]),
      ],
    );
  }

  const stampNow = now();
  const termsExists = await db.get(
    'select slug from site_documents where slug = ?',
    ['terms'],
  );
  if (!termsExists) {
    await db.run(
      `insert into site_documents (slug, title, content, updated_by, updated_at) values (?, ?, ?, ?, ?)`,
      [
        'terms',
        'Terms & Conditions',
        `# OPACT Terms & Conditions\n\nLast updated: ${stampNow.slice(0, 10)}\n\n## 1. Platform Purpose\nOPACT is a professional career and networking operating system for managing your career identity, opportunities, company research, relationships, and applications.\n\n## 2. User Content & Conduct\nYou retain ownership of all career records, uploaded CVs, notes, and contacts you add. Do not upload unlawful content or impersonate other individuals.\n\n## 3. Bring Your Own Key (BYOK) AI & External Integrations\nWhen connecting third-party AI keys (Gemini, Groq, OpenRouter) or Google OAuth/Gmail API, usage is governed by your respective provider terms. OPACT encrypts stored keys at rest using AES-256-GCM.\n\n## 4. Availability\nThis document can be updated directly by the platform administrator from the OPACT Admin Console.`,
        'system',
        stampNow,
      ],
    );
  }

  const privacyExists = await db.get(
    'select slug from site_documents where slug = ?',
    ['privacy'],
  );
  if (!privacyExists) {
    await db.run(
      `insert into site_documents (slug, title, content, updated_by, updated_at) values (?, ?, ?, ?, ?)`,
      [
        'privacy',
        'Privacy Policy',
        `# OPACT Privacy Policy\n\nLast updated: ${stampNow.slice(0, 10)}\n\n## 1. Data Isolation\nYour private career entries, application notes, relationship interactions, offers, and drafts are scoped strictly to your authenticated account.\n\n## 2. Multi-User Network Discoverability\nProfiles marked discoverable appear in the OPACT People Directory so other members can send connection requests. You can disable discoverability anytime in Settings.\n\n## 3. AI Context & BYOK Security\nAPI keys and OAuth tokens are encrypted using AES-256-GCM and never exposed to client responses. You control whether your workspace context is shared with your configured AI provider in Privacy Settings.\n\n## 4. Contact & Deletion\nYou can permanently delete your account and all associated records at any time from Account Settings.`,
        'system',
        stampNow,
      ],
    );
  }

  const isProd = process.env.NODE_ENV === 'production';
  const adminEmail = (
    process.env.ADMIN_EMAIL || (!isProd ? 'admin@opact.local' : '')
  )
    .trim()
    .toLowerCase();
  const adminPass = (
    process.env.ADMIN_PASSWORD || (!isProd ? 'OpactAdmin!2026' : '')
  ).trim();
  if (adminEmail && adminPass) {
    const existingAdmin = await db.get<{ id: string; role: string }>(
      'select id, role from users where email = ?',
      [adminEmail],
    );
    if (!existingAdmin) {
      const adminId = id();
      await db.run(
        `insert into users (id, email, password_hash, email_verified, role, status, created_at, updated_at)
         values (?, ?, ?, 1, 'admin', 'active', ?, ?)`,
        [adminId, adminEmail, hashPassword(adminPass), stampNow, stampNow],
      );
      await db.run(
        `insert into profiles (user_id, full_name, headline, location, summary, identity_type, onboarding_completed, open_to_work, discoverable, updated_at)
         values (?, 'OPACT Administrator', 'Platform Administrator', 'Global', 'Manages OPACT policies, users, notifications, and live integrations.', 'employed', 1, 0, 0, ?)`,
        [adminId, stampNow],
      );
      await db.run('insert into user_settings (user_id) values (?)', [adminId]);
      await db.run(
        'insert into user_consents (user_id, ai_profile, ai_cv, ai_applications, updated_at) values (?, 1, 1, 1, ?)',
        [adminId, stampNow],
      );
      await db.run(
        'insert into notification_preferences (user_id) values (?)',
        [adminId],
      );
      await db.run('insert into career_preferences (user_id) values (?)', [
        adminId,
      ]);
      await db.run('insert into ai_preferences (user_id) values (?)', [
        adminId,
      ]);
      await db.run(
        'insert into subscriptions (user_id, plan_id, status, updated_at) values (?, ?, ?, ?)',
        [adminId, 'pro', 'active', stampNow],
      );
    } else if (existingAdmin.role !== 'admin') {
      await db.run(
        "update users set role = 'admin', email_verified = 1 where id = ?",
        [existingAdmin.id],
      );
    }
  }
}
