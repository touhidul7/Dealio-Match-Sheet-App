export async function GET() {
  try {
    const { callAppsScript } = await import('@/lib/appsScriptClient');
    const data = await callAppsScript('settings.match.get', { method: 'GET' });
    return Response.json(data);
  } catch (error) {
    const { jsonErrorResponse } = await import('@/lib/routeHandlers');
    return jsonErrorResponse(error);
  }
}

export async function PUT(request) {
  try {
    const payload = await request.json();
    const { callAppsScript } = await import('@/lib/appsScriptClient');
    const data = await callAppsScript('settings.match.update', { payload });
    return Response.json(data);
  } catch (error) {
    const { jsonErrorResponse } = await import('@/lib/routeHandlers');
    return jsonErrorResponse(error);
  }
}
