export async function GET() {
  return new Response(
    'Google OAuth is no longer handled by Next.js. Configure Google access inside the deployed Apps Script project.',
    { status: 410 }
  );
}
