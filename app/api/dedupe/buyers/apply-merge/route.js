export async function POST(request) {
  try {
    const { callAppsScript } = await import('@/lib/appsScriptClient');
    const data = await callAppsScript('dedupe.buyers.merge', { payload: await request.json() });
    return Response.json(data);
  } catch (error) {
    const { jsonErrorResponse } = await import('@/lib/routeHandlers');
    return jsonErrorResponse(error);
  }
}
