import { AppsScriptError } from '@/lib/appsScriptClient';

export function jsonErrorResponse(error) {
  if (error instanceof AppsScriptError) {
    return Response.json({ error: error.message, details: error.details || null }, { status: error.status || 500 });
  }
  return Response.json({ error: error?.message || 'Unexpected error.' }, { status: 500 });
}
