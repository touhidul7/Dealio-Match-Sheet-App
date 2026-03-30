function htmlResponse(body, status = 200) {
  return new Response(body, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8' }
  });
}

export async function GET(request) {
  return htmlResponse(`
    <script>
      window.opener && window.opener.postMessage({ type: 'google-oauth-error', error: 'Google OAuth is now managed by Apps Script.' }, '*');
      window.close();
    </script>
  `, 410);
}
