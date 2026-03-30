import { GOOGLE_SHEET_DEFAULTS, GOOGLE_SHEET_TAB_OPTIONS } from '@/lib/sheetsSchema';

export async function GET() {
  try {
    const { callAppsScript } = await import('@/lib/appsScriptClient');
    const settings = await callAppsScript('settings.system.get', { method: 'GET' });
    return Response.json({
      settings,
      defaults: GOOGLE_SHEET_DEFAULTS,
      tab_options: GOOGLE_SHEET_TAB_OPTIONS
    });
  } catch (error) {
    const { jsonErrorResponse } = await import('@/lib/routeHandlers');
    return jsonErrorResponse(error);
  }
}

export async function PUT(request) {
  try {
    const payload = await request.json();
    const allowedKeys = new Set(Object.keys(GOOGLE_SHEET_DEFAULTS));
    const safePayload = Object.entries(payload || {}).reduce((acc, [key, value]) => {
      if (allowedKeys.has(key)) acc[key] = value;
      return acc;
    }, {});

    if (!Object.keys(safePayload).length) {
      return Response.json({ error: 'No valid Google Sheets settings provided.' }, { status: 400 });
    }

    const { callAppsScript } = await import('@/lib/appsScriptClient');
    const settings = await callAppsScript('settings.system.update', { payload: safePayload });
    return Response.json({ success: true, settings });
  } catch (error) {
    const { jsonErrorResponse } = await import('@/lib/routeHandlers');
    return jsonErrorResponse(error);
  }
}
