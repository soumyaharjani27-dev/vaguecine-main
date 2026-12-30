import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRoute,
  calculateDashboardStats,
  countWords,
  createProjectRecord,
  filterAndSortProjects,
  formatBriefAsMarkdown,
  getImmunityDescriptor,
  hasValidationErrors,
  parseRoute,
  validateNewProjectInput,
} from './projectLogic';
import { SAMPLE_PROJECTS } from '../data/seedProjects';

test('calculateDashboardStats computes accurate metrics for sample projects', () => {
  const stats = calculateDashboardStats(SAMPLE_PROJECTS);
  assert.equal(stats.totalProjects, 3);
  assert.equal(stats.briefsCompleted, 1);
  assert.equal(stats.pendingClarifications, 6);
  assert.equal(stats.averageImmunityScore, 72);
  assert.equal(stats.scoredProjectCount, 3);
});

test('calculateDashboardStats excludes unscored intake projects from average score', () => {
  const newRecord = createProjectRecord(
    {
      name: 'Client Portal Intake',
      category: 'Web Application',
      originalMessage: 'We need a clean client portal where customers can check deliverables.',
    },
    SAMPLE_PROJECTS.map((p) => p.id),
    '2026-12-28T09:00:00Z'
  );
  const stats = calculateDashboardStats([newRecord, ...SAMPLE_PROJECTS]);
  assert.equal(stats.totalProjects, 4);
  assert.equal(stats.scoredProjectCount, 3);
  assert.equal(stats.averageImmunityScore, 72);
  assert.equal(stats.pendingClarifications, 7);
});

test('validateNewProjectInput catches missing and short fields', () => {
  const emptyErrors = validateNewProjectInput({
    name: '  ',
    category: '',
    originalMessage: '',
  });
  assert.equal(hasValidationErrors(emptyErrors), true);
  assert.ok(emptyErrors.name);
  assert.ok(emptyErrors.category);
  assert.ok(emptyErrors.originalMessage);

  const shortErrors = validateNewProjectInput({
    name: 'Hi',
    category: 'Marketing Website',
    originalMessage: 'Too short.',
  });
  assert.ok(shortErrors.name);
  assert.equal(shortErrors.category, undefined);
  assert.ok(shortErrors.originalMessage);
});

test('createProjectRecord initializes diagnosis as null without faking AI', () => {
  const record = createProjectRecord(
    {
      name: 'Coaching Business Website',
      category: 'Marketing Website',
      originalMessage: 'We want a coaching site with booking and clear service tiers.',
    },
    ['coaching-business-website'],
    '2026-12-28T10:00:00Z'
  );
  assert.equal(record.id, 'coaching-business-website-2');
  assert.equal(record.status, 'Intake Saved');
  assert.equal(record.immunityScore, null);
  assert.equal(record.diagnosis, null);
  assert.equal(record.diagnosisSource, null);
  assert.equal(record.isSample, false);
});

test('filterAndSortProjects filters and sorts accurately', () => {
  const searchResult = filterAndSortProjects(SAMPLE_PROJECTS, {
    searchQuery: 'coaching',
    statusFilter: 'All',
    sortBy: 'updated-desc',
  });
  assert.equal(searchResult.length, 1);
  assert.equal(searchResult[0].name, 'Coaching Business Website');

  const scoreAsc = filterAndSortProjects(SAMPLE_PROJECTS, {
    searchQuery: '',
    statusFilter: 'All',
    sortBy: 'score-asc',
  });
  assert.equal(scoreAsc[0].immunityScore, 54);
  assert.equal(scoreAsc[2].immunityScore, 91);
});

test('formatBriefAsMarkdown omits private builder assumptions', () => {
  const sample = SAMPLE_PROJECTS[0];
  assert.ok(sample.diagnosis);
  const md = formatBriefAsMarkdown(sample, sample.diagnosis.brief);
  assert.ok(md.includes('# Coaching Business Website'));
  assert.ok(md.includes('## Included Scope'));
  assert.ok(!md.includes('privateAssumptions'));
  assert.ok(!md.includes('Calendly or Cal.com embed instead of custom booking'));
});

test('getImmunityDescriptor classifies bands cleanly', () => {
  assert.equal(getImmunityDescriptor(null).band, 'pending');
  assert.equal(getImmunityDescriptor(91).band, 'strong');
  assert.equal(getImmunityDescriptor(72).band, 'moderate');
  assert.equal(getImmunityDescriptor(54).band, 'low');
});

test('parseRoute and buildRoute round-trip including login and client questionnaire routes', () => {
  assert.deepEqual(parseRoute('/'), { page: 'dashboard' });
  assert.deepEqual(parseRoute('/login'), { page: 'login' });
  assert.deepEqual(parseRoute('/auth'), { page: 'login' });
  assert.deepEqual(parseRoute('/signin'), { page: 'login' });
  assert.equal(buildRoute({ page: 'login' }), '/login');
  assert.deepEqual(parseRoute('/q/abc123_XYZ-456789012345'), {
    page: 'client-questionnaire',
    token: 'abc123_XYZ-456789012345',
  });
  assert.equal(
    buildRoute({ page: 'client-questionnaire', token: 'abc123_XYZ-456789012345' }),
    '/q/abc123_XYZ-456789012345'
  );
  assert.equal(countWords('  one   two\nthree '), 3);
});
