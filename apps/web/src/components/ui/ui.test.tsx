import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { Badge, Button, PageHeader, ProgressRing, StatCard } from './index';

describe('OPACT Design System UI', () => {
  it('renders Button and Badge cleanly', () => {
    render(
      <div>
        <Button>Save career</Button>
        <Badge tone="emerald">Sample</Badge>
      </div>,
    );
    expect(
      screen.getByRole('button', { name: 'Save career' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Sample')).toBeInTheDocument();
  });

  it('renders PageHeader with breadcrumbs and StatCard', () => {
    render(
      <MemoryRouter>
        <PageHeader
          breadcrumbs={[
            { label: 'Overview', to: '/app' },
            { label: 'My Career' },
          ]}
          title="My Career"
        />
        <StatCard label="Profile Progress" value="85%" />
        <ProgressRing value={85} />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole('heading', { name: 'My Career' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Profile Progress')).toBeInTheDocument();
    expect(screen.getAllByText('85%').length).toBe(2);
  });
});
