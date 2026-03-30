export async function POST(request) {
  try {
    const { callAppsScript } = await import('@/lib/appsScriptClient');
    const { jsonErrorResponse } = await import('@/lib/routeHandlers');
    const { action, ids } = await request.json();
    if (!Array.isArray(ids) || !ids.length) {
      return Response.json({ error: 'ids are required.' }, { status: 400 });
    }
    const data = await callAppsScript('buyers.bulk', { payload: { action, ids } });
    return Response.json(data);
  } catch (error) {
    const { jsonErrorResponse } = await import('@/lib/routeHandlers');
    return jsonErrorResponse(error);
  }
}
