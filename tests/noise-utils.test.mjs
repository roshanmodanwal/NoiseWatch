import test from 'node:test';
import assert from 'node:assert/strict';
import { getNoiseCategory, summarizeReadings, validateBackup, filterReadingsByRange } from '../src/utils/noise.js';

test('noise categories use the configured project bands', () => {
  assert.equal(getNoiseCategory(49.9), 'Low');
  assert.equal(getNoiseCategory(50), 'Moderate');
  assert.equal(getNoiseCategory(65), 'High');
  assert.equal(getNoiseCategory(80), 'Very High');
  assert.equal(getNoiseCategory('not a number'), 'Unknown');
});

test('summary handles normal and empty readings', () => {
  const result = summarizeReadings([{ db: 40 }, { db: 60 }, { db: 85 }]);
  assert.equal(result.count, 3);
  assert.equal(result.average, 185 / 3);
  assert.equal(result.peak.db, 85);
  assert.deepEqual(result.categories, { Low: 1, Moderate: 1, High: 0, 'Very High': 1 });
  assert.equal(summarizeReadings([]).average, null);
});

test('backup validation accepts a complete backup and rejects malformed records', () => {
  const valid = {
    app: 'NoiseWatch', version: 1,
    readings: [{ id: 1, place: 'Campus', db: 42.5 }],
    alerts: [{ id: 2, title: 'Threshold exceeded', place: 'Campus', level: 82 }],
    locations: [{ name: 'Campus', type: 'Educational' }],
    devices: [{ id: 'MIC-1', name: 'Laptop mic' }]
  };
  assert.equal(validateBackup(valid), true);
  assert.equal(validateBackup({ ...valid, app: 'OtherApp' }), false);
  assert.equal(validateBackup({ ...valid, devices: null }), false);
  assert.equal(validateBackup({ ...valid, readings: [{ place: 'Campus', db: 'loud' }] }), false);
  assert.equal(validateBackup({ ...valid, alerts: [{ title: 'Alert' }] }), false);
  assert.equal(validateBackup({ ...valid, locations: [null] }), false);
});

test('date range filters use real timestamps and include the start day', () => {
  const now = new Date(2026, 10, 30, 12).getTime();
  const rows = [
    { id: 1, db: 40, createdAt: new Date(2026, 10, 30, 9).toISOString() },
    { id: 2, db: 50, createdAt: new Date(2026, 10, 24, 9).toISOString() },
    { id: 3, db: 60, createdAt: new Date(2026, 10, 1, 9).toISOString() },
    { id: 4, db: 70, date: 'Yesterday' }
  ];
  assert.deepEqual(filterReadingsByRange(rows, 'Today', now).map(x => x.id), [1]);
  assert.deepEqual(filterReadingsByRange(rows, 'Last 7 days', now).map(x => x.id), [1, 2, 4]);
  assert.deepEqual(filterReadingsByRange(rows, 'Last 30 days', now).map(x => x.id), [1, 2, 3, 4]);
  assert.equal(filterReadingsByRange(rows, 'All time', now).length, 4);
});

test('date range returns an empty list when no dated records match', () => {
  const now = new Date(2026, 10, 30, 12).getTime();
  assert.deepEqual(filterReadingsByRange([{ db: 44, date: 'unknown' }], 'Today', now), []);
});
