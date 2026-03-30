import AppShell from '@/components/AppShell';
import MatchSettingsPanel from '@/components/MatchSettingsPanel';
import GoogleSheetsSettingsPanel from '@/components/GoogleSheetsSettingsPanel';
import { GOOGLE_SHEET_TAB_OPTIONS } from '@/lib/sheetsSchema';
import { getMatchSettings, getSystemSettings } from '@/lib/backendService';

export default async function SettingsPage() {
  const [settings, googleSettings] = await Promise.all([
    getMatchSettings(),
    getSystemSettings()
  ]);

  return (
    <AppShell>
      <div className="grid" style={{ gap: 24 }}>
        <div className="grid grid-2">
          <div className="panel">
            <div className="heading">
              <div>
                <div className="kicker">Integration</div>
                <h1>System settings</h1>
              </div>
            </div>
            <div className="card-list">
              <div className="card-row"><div>Auth</div><div className="muted">NextAuth credentials login</div></div>
              <div className="card-row"><div>Frontend</div><div className="muted">Next.js UI only</div></div>
              <div className="card-row"><div>Backend</div><div className="muted">Google Apps Script web app</div></div>
              <div className="card-row"><div>Database</div><div className="muted">Google Sheets tabs</div></div>
              <div className="card-row"><div>Automation</div><div className="muted">Drive sync, normalization, dedupe, matching</div></div>
            </div>
          </div>
          <div className="panel">
            <MatchSettingsPanel initialSettings={settings} />
          </div>
        </div>

        <div className="panel">
          <GoogleSheetsSettingsPanel initialSettings={googleSettings} tabOptions={GOOGLE_SHEET_TAB_OPTIONS} />
        </div>
      </div>
    </AppShell>
  );
}
