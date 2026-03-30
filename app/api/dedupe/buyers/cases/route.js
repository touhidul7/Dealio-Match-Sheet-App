export async function GET(request) {
  try {
    const { callAppsScript } = await import('@/lib/appsScriptClient');
    const { searchParams } = new URL(request.url);
    const data = await callAppsScript('dedupe.buyers.list', {
      method: 'GET',
      params: { status: searchParams.get('status') || '' }
    });
    return Response.json(data);
  } catch (error) {
    const { jsonErrorResponse } = await import('@/lib/routeHandlers');
    return jsonErrorResponse(error);
  }
}

export async function PATCH(request) {
  try {
    const { callAppsScript } = await import('@/lib/appsScriptClient');
    const data = await callAppsScript('dedupe.buyers.update', { payload: await request.json() });
    return Response.json(data);
  } catch (error) {
    const { jsonErrorResponse } = await import('@/lib/routeHandlers');
    return jsonErrorResponse(error);
  }
}
