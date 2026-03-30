import { callAppsScript } from '@/lib/appsScriptClient';
import { jsonErrorResponse } from '@/lib/routeHandlers';

function parseNumber(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseNumber(searchParams.get('page'), 1));
    const pageSize = Math.min(100, Math.max(5, parseNumber(searchParams.get('page_size'), 20)));
    const data = await callAppsScript('listings.list', {
      method: 'GET',
      params: {
        page,
        page_size: pageSize,
        q: searchParams.get('q') || '',
        active: searchParams.get('active') || '',
        sort_by: searchParams.get('sort_by') || 'updated_at',
        sort_dir: searchParams.get('sort_dir') || 'desc'
      }
    });
    return Response.json(data);
  } catch (error) {
    return jsonErrorResponse(error);
  }
}

export async function POST(request) {
  try {
    const payload = await request.json();
    const data = await callAppsScript('listings.create', { payload });
    return Response.json(data);
  } catch (error) {
    return jsonErrorResponse(error);
  }
}
