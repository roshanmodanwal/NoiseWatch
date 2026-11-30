export function getNoiseCategory(value) {
  const level = Number(value);
  if (!Number.isFinite(level)) return 'Unknown';
  if (level < 50) return 'Low';
  if (level < 65) return 'Moderate';
  if (level < 80) return 'High';
  return 'Very High';
}

export function summarizeReadings(readings = []) {
  const valid = readings.filter((item) => Number.isFinite(Number(item?.db)));
  if (!valid.length) return { count: 0, average: null, peak: null, categories: { Low: 0, Moderate: 0, High: 0, 'Very High': 0 } };
  const total = valid.reduce((sum, item) => sum + Number(item.db), 0);
  const peak = valid.reduce((best, item) => Number(item.db) > Number(best.db) ? item : best, valid[0]);
  const categories = { Low: 0, Moderate: 0, High: 0, 'Very High': 0 };
  valid.forEach((item) => { categories[getNoiseCategory(item.db)] += 1; });
  return { count: valid.length, average: total / valid.length, peak, categories };
}

function readingDate(reading, now) {
  if (reading?.createdAt) {
    const parsed = new Date(reading.createdAt);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  if (Number.isFinite(Number(reading?.timestamp))) {
    const parsed = new Date(Number(reading.timestamp));
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  const label = String(reading?.date ?? '').trim();
  const base = new Date(now);
  if (label.toLowerCase() === 'today') return base;
  if (label.toLowerCase() === 'yesterday') {
    base.setDate(base.getDate() - 1);
    return base;
  }
  const parsed = new Date(label);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function filterReadingsByRange(readings = [], range = 'Last 7 days', now = Date.now()) {
  if (range === 'All time') return [...readings];
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const start = new Date(today);
  if (range === 'Last 7 days') start.setDate(start.getDate() - 6);
  else if (range === 'Last 30 days') start.setDate(start.getDate() - 29);
  else if (range !== 'Today') return [...readings];
  return readings.filter((reading) => {
    const date = readingDate(reading, now);
    if (!date) return range === 'Today' ? reading?.date === 'Today' : false;
    date.setHours(0, 0, 0, 0);
    return date >= start && date <= today;
  });
}

export function validateBackup(data) {
  if (!data || data.app !== 'NoiseWatch' || data.version !== 1) return false;
  if (!Array.isArray(data.readings) || !Array.isArray(data.alerts) ||
      !Array.isArray(data.locations) || !Array.isArray(data.devices)) return false;
  const isObject = (item) => item !== null && typeof item === 'object' && !Array.isArray(item);
  const readingsValid = data.readings.every((item) =>
    isObject(item) && typeof item.place === 'string' && item.place.trim().length > 0 &&
    Number.isFinite(Number(item.db))
  );
  const alertsValid = data.alerts.every((item) =>
    isObject(item) && typeof item.title === 'string' && typeof item.place === 'string' &&
    Number.isFinite(Number(item.level))
  );
  const locationsValid = data.locations.every((item) =>
    isObject(item) && typeof item.name === 'string' && item.name.trim().length > 0
  );
  const devicesValid = data.devices.every((item) =>
    isObject(item) && typeof item.id === 'string' && typeof item.name === 'string'
  );
  return readingsValid && alertsValid && locationsValid && devicesValid;
}
