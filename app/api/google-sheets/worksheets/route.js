export async function GET(request) {
  const url = new URL(request.url);
  const spreadsheetId = url.searchParams.get('spreadsheetId');
  if (!spreadsheetId) {
    return Response.json({ error: 'spreadsheetId is required.' }, { status: 400 });
  }

  return Response.json({
    error: 'Worksheet discovery via Next.js has been retired. Enter tab names directly or manage discovery in Apps Script.'
  }, { status: 410 });
}
