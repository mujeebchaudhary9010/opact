import { describe, expect, it } from 'vitest';
import { scoreJob } from './score';

const baseProfile = {
  location: 'Lisbon',
  skills: [
    { name: 'TypeScript', level: 4 },
    { name: 'React', level: 4 },
  ],
  experienceYears: 6,
  hasEducation: true,
  desiredRoles: ['Product engineer'],
  industries: ['Software'],
  locations: ['Lisbon'],
  salaryMin: 70000,
  salaryMax: 95000,
  employmentTypes: ['full_time'],
  arrangements: ['hybrid'],
};

describe('scoreJob', () => {
  it('scores overlapping skills and explains missing ones', () => {
    const result = scoreJob({
      profile: baseProfile,
      job: {
        title: 'Product engineer',
        location: 'Lisbon',
        arrangement: 'hybrid',
        employmentType: 'full_time',
        level: 'senior',
        skills: ['TypeScript', 'Go'],
        salaryMin: 80000,
        salaryMax: 90000,
        requirements: 'Bachelor degree in a related field',
        qualifications: '',
        industry: 'Software',
      },
    });
    const skills = result.dimensions.find((item) => item.key === 'skills');
    expect(skills?.value).toBe(0.5);
    expect(skills?.reasons.join(' ')).toContain('Go');
    expect(result.score).not.toBeNull();
    expect(result.score!).toBeGreaterThan(0.6);
  });

  it('excludes salary when the listing publishes none', () => {
    const result = scoreJob({
      profile: baseProfile,
      job: {
        title: 'Product engineer',
        location: 'Lisbon',
        arrangement: 'hybrid',
        employmentType: 'full_time',
        level: 'senior',
        skills: ['TypeScript'],
        salaryMin: null,
        salaryMax: null,
        requirements: '',
        qualifications: '',
        industry: 'Software',
      },
    });
    const salary = result.dimensions.find((item) => item.key === 'salary');
    expect(salary?.value).toBeNull();
    expect(result.summary).toContain('renormalized');
  });

  it('returns null when no dimension has data', () => {
    const result = scoreJob({
      profile: {
        location: '',
        skills: [],
        experienceYears: null,
        hasEducation: false,
        desiredRoles: [],
        industries: [],
        locations: [],
        salaryMin: null,
        salaryMax: null,
        employmentTypes: [],
        arrangements: [],
      },
      job: {
        title: 'Role',
        location: '',
        arrangement: '',
        employmentType: '',
        level: '',
        skills: [],
        salaryMin: null,
        salaryMax: null,
        requirements: '',
        qualifications: '',
        industry: '',
      },
    });
    expect(result.score).toBeNull();
  });
});
