export async function GET() {
  return Response.json({
    error: 'Spreadsheet discovery via Next.js has been retired. Enter spreadsheet IDs directly or manage discovery in Apps Script.'
  }, { status: 410 });
}
