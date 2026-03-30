import { callAppsScript } from '@/lib/appsScriptClient';
import { GOOGLE_SHEET_DEFAULTS } from '@/lib/sheetsSchema';

export async function getIntegrationSettings() {
  try {
    const settings = await callAppsScript('settings.system.get', { method: 'GET' });
    return { ...GOOGLE_SHEET_DEFAULTS, ...(settings || {}) };
  } catch {
    return { ...GOOGLE_SHEET_DEFAULTS };
  }
}

export async function upsertIntegrationSettings(partial) {
  if (!partial || !Object.keys(partial).length) return;
  await callAppsScript('settings.system.update', { payload: partial });
}

export function parseBooleanSetting(value, fallback = false) {
  if (value == null || value === '') return fallback;
  const normalized = String(value).trim().toLowerCase();
  return ['1', 'true', 'yes', 'on'].includes(normalized);
}
