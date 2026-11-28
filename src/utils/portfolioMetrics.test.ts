import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computePortfolioMetrics,
  formatScheduleVariance,
  getBayLayout,
  getStoreTourWaypoints,
  sanitizeSlugId,
  validateCertificationInput,
  validateInquiryInput,
  validateProfileInput,
  validateStoreProjectInput,
} from './portfolioMetrics';
import { SEED_CERTIFICATIONS, SEED_PORTFOLIO_PROFILE, SEED_STORE_PROJECTS } from '../data/seedPortfolio';

test('computePortfolioMetrics aggregates architectural KPIs accurately', () => {
  const metrics = computePortfolioMetrics(SEED_STORE_PROJECTS, SEED_CERTIFICATIONS);
  assert.equal(metrics.totalStores, 6);
  assert.equal(metrics.totalSqm, 420 + 680 + 295 + 210 + 360 + 540);
  assert.equal(metrics.totalCapexMillions, 15.1);
  assert.equal(metrics.netDaysAheadOfSchedule, 20);
  assert.equal(metrics.activeCertifications, 6);
});

test('computePortfolioMetrics handles empty portfolio safely', () => {
  const metrics = computePortfolioMetrics([], []);
  assert.equal(metrics.totalStores, 0);
  assert.equal(metrics.totalSqm, 0);
  assert.equal(metrics.avgDurationWeeks, 0);
});

test('formatScheduleVariance formats ahead, on-time, and delayed days cleanly', () => {
  assert.equal(formatScheduleVariance(-5), '5d ahead');
  assert.equal(formatScheduleVariance(0), 'On schedule');
  assert.equal(formatScheduleVariance(3), '+3d variance');
});

test('getBayLayout and getStoreTourWaypoints generate mirrored concourse facing poses', () => {
  const westBay = getBayLayout('bay-1');
  const eastBay = getBayLayout('bay-4');
  assert.equal(westBay.wing, 'west');
  assert.equal(westBay.facingSign, 1);
  assert.equal(eastBay.wing, 'east');
  assert.equal(eastBay.facingSign, -1);

  const westTour = getStoreTourWaypoints('bay-1');
  const eastTour = getStoreTourWaypoints('bay-4');
  assert.equal(westTour.length, 4);
  assert.equal(eastTour.length, 4);
  // Facade camera must stand inside the open concourse looking toward the storefront
  assert.ok(westTour[0].pose.position[0] > westBay.centerX);
  assert.ok(eastTour[0].pose.position[0] < eastBay.centerX);
});

test('validators accept seed data and reject invalid boundary payloads', () => {
  const okProfile = validateProfileInput(SEED_PORTFOLIO_PROFILE);
  assert.equal(okProfile.valid, true);

  const badProfile = validateProfileInput({
    ...SEED_PORTFOLIO_PROFILE,
    mallName: 'A',
    yearsExperience: 99,
  });
  assert.equal(badProfile.valid, false);
  assert.ok(badProfile.errors.mallName);
  assert.ok(badProfile.errors.yearsExperience);

  const okStore = validateStoreProjectInput(SEED_STORE_PROJECTS[0]);
  assert.equal(okStore.valid, true);

  const badStore = validateStoreProjectInput({
    ...SEED_STORE_PROJECTS[0],
    storeName: '',
    areaSqm: 2,
    accentHex: 'invalid',
  });
  assert.equal(badStore.valid, false);
  assert.ok(badStore.errors.storeName);
  assert.ok(badStore.errors.areaSqm);
  assert.ok(badStore.errors.accentHex);

  const badCert = validateCertificationInput({
    code: 'X',
    title: 'No',
    issuer: '',
    credentialId: '',
    issueYear: 1900,
  });
  assert.equal(badCert.valid, false);

  const badInquiry = validateInquiryInput({
    senderName: '',
    organization: 'A',
    projectType: '',
    message: 'short',
  });
  assert.equal(badInquiry.valid, false);
});

test('sanitizeSlugId produces rule-compliant Firestore document IDs', () => {
  const id = sanitizeSlugId('Lumière Horology Flagship #1!');
  assert.match(id, /^[a-zA-Z0-9_\-]+$/);
  assert.ok(id.length <= 64);
});
