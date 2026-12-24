import { expect, test } from '@playwright/test';

test('OPACT end-to-end user journey across modules', async ({ page }) => {
  const email = `e2e-${Date.now()}@opact.test`;
  const sidebar = page.getByLabel('Primary navigation');

  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: /career identity/i }),
  ).toBeVisible();

  // Register & verify email
  await page.getByRole('link', { name: 'Create workspace' }).click();
  await page.getByPlaceholder('Maya Lin').fill('Elena Vance');
  await page.getByPlaceholder('maya@example.com').fill(email);
  await page
    .getByPlaceholder('At least 10 characters')
    .fill('StrongPassword123!');
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.getByRole('link', { name: /Confirm email/i }).click();
  await expect(page).toHaveURL(/\/onboarding/, { timeout: 15_000 });

  // Complete 6-step onboarding
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByPlaceholder('Lisbon, Portugal').fill('Lisbon');
  await page
    .getByPlaceholder('Product Engineer · TypeScript & Design Systems')
    .fill('Product Engineer');
  await page
    .getByPlaceholder('TypeScript, React, Accessibility, Product Strategy')
    .fill('TypeScript, React, Accessibility');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page
    .getByPlaceholder('Product engineer, Frontend architect')
    .fill('Product engineer');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Launch workspace' }).click();

  await expect(page).toHaveURL(/\/app/, { timeout: 15_000 });
  await expect(
    page.getByRole('heading', { name: /Good day, Elena Vance/i }),
  ).toBeVisible();

  // My Career -> Skills
  await sidebar.getByRole('link', { name: 'My Career', exact: true }).click();
  await page.getByRole('link', { name: 'Skills', exact: true }).click();
  await expect(page.getByText('TypeScript')).toBeVisible();

  // Opportunities Discovery -> Job Details -> Save -> Prepare Application
  await sidebar
    .getByRole('link', { name: 'Opportunities', exact: true })
    .click();
  await page.getByRole('link', { name: 'Job Discovery', exact: true }).click();
  await expect(page.getByText('Product engineer').first()).toBeVisible();
  await page.getByRole('link', { name: 'Product engineer' }).first().click();
  await expect(page.getByText('Explainable Compatibility')).toBeVisible();
  await page.getByRole('button', { name: 'Prepare Application' }).click();
  await page.getByRole('button', { name: 'Save to Applications' }).click();
  await expect(page).toHaveURL(/\/app\/applications\//);

  // Applications Kanban Board
  await sidebar
    .getByRole('link', { name: 'Applications', exact: true })
    .click();
  await page.getByRole('link', { name: 'Kanban Board', exact: true }).click();
  await expect(page.getByText('Northwind Atelier').first()).toBeVisible();

  // Company Explorer -> People -> Person Profile -> Save Contact
  await sidebar.getByRole('link', { name: 'Companies', exact: true }).click();
  await page
    .getByRole('link', { name: 'Company Directory', exact: true })
    .click();
  await page.getByPlaceholder('Search company...').fill('Northwind');
  await page.getByRole('link', { name: 'Northwind Atelier' }).first().click();
  await page
    .getByRole('link', { name: 'People Directory', exact: true })
    .click();
  await page.getByRole('link', { name: 'Rafael Moss' }).first().click();
  await page.getByRole('button', { name: 'Save Contact' }).click();
  await expect(
    page.getByRole('button', { name: 'Open Contact Card' }),
  ).toBeVisible();

  // Network Graph
  await sidebar.getByRole('link', { name: 'Network', exact: true }).click();
  await page.getByRole('link', { name: 'Network Graph', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Network Visualization' }),
  ).toBeVisible();

  // Career Development -> Skill Gap Analysis
  await sidebar
    .getByRole('link', { name: 'Career Development', exact: true })
    .click();
  await page
    .getByRole('link', { name: 'Skill Gap Analysis', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Skill Gap Analysis' }),
  ).toBeVisible();

  // Interviews & Offers
  await sidebar.getByRole('link', { name: 'Interviews', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Interviews & Offers' }),
  ).toBeVisible();

  // AI Settings
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await page
    .getByRole('link', { name: 'AI Provider Keys', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: /AI Provider Keys/i }),
  ).toBeVisible();
});

test('OPACT V2 landing legal pages, AI full-access, inbox, and admin console', async ({
  page,
}) => {
  await page.goto('/terms');
  await expect(
    page.getByRole('heading', { name: /Terms & Conditions/i }),
  ).toBeVisible();

  await page.goto('/privacy');
  await expect(
    page.getByRole('heading', { name: /Privacy Policy/i }),
  ).toBeVisible();

  // Sign in as seeded dev admin
  await page.goto('/login');
  await page.getByPlaceholder('you@example.com').fill('admin@opact.local');
  await page.getByPlaceholder('Your password').fill('OpactAdmin!2026');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/app/, { timeout: 15_000 });

  // Open Admin Console & verify analytics + user workspace access
  const sidebar = page.getByLabel('Primary navigation');
  await sidebar
    .getByRole('link', { name: 'Admin Console', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: /Admin Control Center/i }),
  ).toBeVisible();
  await expect(page.getByText('Platform Application Funnel')).toBeVisible();

  // Verify Inbox displays clean connected mailbox view without developer env dumps
  await sidebar.getByRole('link', { name: 'Inbox', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: /Connected Mailbox & Correspondence/i }),
  ).toBeVisible();

  // Verify AI Assistant has full workspace access
  await sidebar
    .getByRole('link', { name: 'AI Assistant', exact: true })
    .click();
  await expect(page.getByText('Full Workspace Access')).toBeVisible();
});
