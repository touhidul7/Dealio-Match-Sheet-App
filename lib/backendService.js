import { callAppsScript } from '@/lib/appsScriptClient';

export async function getDashboardStats() {
  return callAppsScript('dashboard.stats', { method: 'GET' });
}

export async function getMatchSettings() {
  return callAppsScript('settings.match.get', { method: 'GET' });
}

export async function getSystemSettings() {
  return callAppsScript('settings.system.get', { method: 'GET' });
}

export async function getMatches(limit = 100) {
  return callAppsScript('matches.list', { method: 'GET', params: { limit } });
}

export async function getTop50(limit = 200) {
  return callAppsScript('matches.top50', { method: 'GET', params: { limit } });
}
