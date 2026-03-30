import { callAppsScript } from '@/lib/appsScriptClient';
import { jsonErrorResponse } from '@/lib/routeHandlers';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST() {
  try {
    const data = await callAppsScript('match.run');
    return Response.json(data);
  } catch (error) {
    return jsonErrorResponse(error);
  }
}
