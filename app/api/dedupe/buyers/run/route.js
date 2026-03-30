export async function POST() {
  try {
    const { callAppsScript } = await import('@/lib/appsScriptClient');
    const data = await callAppsScript('dedupe.buyers.run');
    return Response.json(data);
  } catch (error) {
    const { jsonErrorResponse } = await import('@/lib/routeHandlers');
    return jsonErrorResponse(error);
  }
}
