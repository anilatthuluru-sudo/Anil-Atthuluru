import test from 'node:test';
import assert from 'node:assert/strict';
import retailParkData from '../data/retailParkData.json' with { type: 'json' };
import type { RetailParkContent } from '../types/retailPark';
import {
  clampWalkPosition,
  detectRecommendedMode,
  getApprovedStoreMedia,
  getStoreWorldOrigin,
  getZoneTeleportPose,
  GUIDED_TOUR_STOPS,
} from './mallLogic';

const data = retailParkData as RetailParkContent;

test('public JSON uses exact confirmed mall name and excludes private phone number', () => {
  assert.equal(data.mall.name, 'ANIL ATTHULURU RETAIL PARK');
  assert.equal(data.mall.tagline, 'Retail fit-outs delivered on time');
  assert.equal(data.profile.email, 'anilatthuluru@gmail.com');
  const serialized = JSON.stringify(data);
  assert.equal(serialized.includes('9347750977'), false, 'Phone number must not appear in public JSON');
});

test('all 8 resume brands exist with Inspired-by captions and default unapproved media slots', () => {
  const expectedBrands = [
    'KFC',
    'Reliance',
    'Pizza Hut',
    'Mr.DIY',
    'OWND (ABFRL)',
    'Zudio',
    'V-Mart',
    'Fabletics (RBL)',
  ];
  assert.equal(data.stores.length, 8);
  const names = data.stores.map((s) => s.brandName);
  assert.deepEqual(names, expectedBrands);

  for (const store of data.stores) {
    assert.equal(store.designCaption, `Inspired by ${store.brandName} store design`);
    const approved = getApprovedStoreMedia(store);
    assert.equal(approved.photos.length, 0);
    assert.equal(approved.drawings.length, 0);
  }
});

test('getApprovedStoreMedia reveals media only when approved_for_public_use is true and url is present', () => {
  const result = getApprovedStoreMedia({
    media: {
      site_photos: [
        { id: '1', url: 'https://example.com/a.jpg', caption: 'Unapproved', approved_for_public_use: false },
        { id: '2', url: '', caption: 'Approved empty', approved_for_public_use: true },
        { id: '3', url: '/my-site/photo.jpg', caption: 'Approved real', approved_for_public_use: true },
      ],
      drawings: [
        { id: 'd1', url: '/my-site/slab.png', caption: 'Slab detail', approved_for_public_use: true },
      ],
    },
  });
  assert.equal(result.photos.length, 1);
  assert.equal(result.photos[0].id, '3');
  assert.equal(result.drawings.length, 1);
});

test('KFC flagship recovery math matches verified resume numbers (35d risk vs 20d delivery = 15d saved)', () => {
  const kfc = data.kfcFlagship;
  assert.equal(kfc.baselineDelayRiskDays, 35);
  assert.equal(kfc.actualDeliveryDays, 20);
  assert.equal(kfc.baselineDelayRiskDays - kfc.actualDeliveryDays, kfc.daysSaved);
  assert.equal(kfc.daysSaved, 15);
  assert.equal(kfc.structureAgeYears, 30);
  assert.equal(kfc.slabLayers.length, 5);
});

test('Guided Tour totals exactly 90 seconds and every stop maps to a valid teleport zone', () => {
  const totalSec = GUIDED_TOUR_STOPS.reduce((sum, s) => sum + s.durationSec, 0);
  assert.equal(totalSec, 90);
  for (const stop of GUIDED_TOUR_STOPS) {
    const pose = getZoneTeleportPose(stop.zoneId);
    assert.equal(pose.zoneId, stop.zoneId);
  }
});

test('store origins mirror West and East promenades and walk bounds clamp safely', () => {
  const west = getStoreWorldOrigin({ wing: 'west', bayIndex: 0 });
  const east = getStoreWorldOrigin({ wing: 'east', bayIndex: 0 });
  assert.equal(west.facingDir, 1);
  assert.equal(east.facingDir, -1);
  assert.equal(west.centerZ, east.centerZ);

  const clampedGround = clampWalkPosition(-99, 99, 'ground');
  assert.equal(clampedGround.x, -11.4);
  assert.equal(clampedGround.z, 34.0);
  assert.equal(clampedGround.y, 1.72);

  const clampedFirst = clampWalkPosition(50, -50, 'first');
  assert.equal(clampedFirst.x, 10.8);
  assert.equal(clampedFirst.z, -20.0);
  assert.equal(clampedFirst.y, 6.32);
});

test('detectRecommendedMode picks Lite Mode on weak mobile or no WebGL and 3D on capable devices', () => {
  assert.equal(
    detectRecommendedMode({ hasWebGl: false, prefersReducedMotion: false, isMobileViewport: false }),
    'lite',
  );
  assert.equal(
    detectRecommendedMode({ hasWebGl: true, prefersReducedMotion: true, isMobileViewport: false }),
    'lite',
  );
  assert.equal(
    detectRecommendedMode({
      hasWebGl: true,
      prefersReducedMotion: false,
      isMobileViewport: true,
      hardwareConcurrency: 2,
      deviceMemoryGb: 2,
    }),
    'lite',
  );
  assert.equal(
    detectRecommendedMode({
      hasWebGl: true,
      prefersReducedMotion: false,
      isMobileViewport: false,
      hardwareConcurrency: 8,
      deviceMemoryGb: 8,
    }),
    '3d',
  );
});
