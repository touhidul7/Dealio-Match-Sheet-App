export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(request) {
  try {
    return Response.json({
      success: true,
      message: 'Export is no longer required. Google Sheets is the live database and Apps Script writes directly to it.'
    });
  } catch (error) {
    const { jsonErrorResponse } = await import('@/lib/routeHandlers');
    return jsonErrorResponse(error);
  }
}
