export async function PATCH(request, { params }) {
  try {
    const { callAppsScript } = await import('@/lib/appsScriptClient');
    const data = await callAppsScript('buyers.update', {
      payload: {
        id: params.id,
        updates: await request.json()
      }
    });
    return Response.json(data);
  } catch (error) {
    const { jsonErrorResponse } = await import('@/lib/routeHandlers');
    return jsonErrorResponse(error);
  }
}

export async function DELETE(_request, { params }) {
  try {
    const { callAppsScript } = await import('@/lib/appsScriptClient');
    const data = await callAppsScript('buyers.delete', { payload: { id: params.id } });
    return Response.json(data);
  } catch (error) {
    const { jsonErrorResponse } = await import('@/lib/routeHandlers');
    return jsonErrorResponse(error);
  }
}
