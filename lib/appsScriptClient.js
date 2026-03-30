class AppsScriptError extends Error {
  constructor(message, status = 500, details = null) {
    super(message);
    this.name = 'AppsScriptError';
    this.status = status;
    this.details = details;
  }
}

function getEnv(name) {
  const value = process.env[name];
  return typeof value === 'string' ? value.trim() : '';
}

export function getAppsScriptWebAppUrl() {
  return (
    getEnv('APPS_SCRIPT_WEB_APP_URL') ||
    getEnv('NEXT_PUBLIC_APPS_SCRIPT_WEB_APP_URL')
  );
}

export function getAppsScriptSharedSecret() {
  return getEnv('APPS_SCRIPT_SHARED_SECRET');
}

function requireAppsScriptUrl() {
  const url = getAppsScriptWebAppUrl();
  if (!url) {
    throw new AppsScriptError(
      'Missing APPS_SCRIPT_WEB_APP_URL. Set the deployed Apps Script web app URL in the Next.js environment.',
      500
    );
  }
  return url;
}

export async function callAppsScript(action, { method = 'POST', params = {}, payload = null } = {}) {
  const url = requireAppsScriptUrl();
  const secret = getAppsScriptSharedSecret();

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    cache: 'no-store',
    body: JSON.stringify({
      secret,
      action,
      method,
      params,
      payload
    })
  });

  const text = await response.text();
  let parsed;
  try {
    parsed = text ? JSON.parse(text) : {};
  } catch {
    throw new AppsScriptError('Apps Script returned a non-JSON response.', response.status || 502, text);
  }

  if (!response.ok) {
    throw new AppsScriptError(parsed?.error || 'Apps Script request failed.', response.status, parsed);
  }

  if (parsed?.ok === false) {
    throw new AppsScriptError(parsed?.error || 'Apps Script returned an error.', parsed?.status || 500, parsed);
  }

  return parsed?.data ?? parsed;
}

export { AppsScriptError };
