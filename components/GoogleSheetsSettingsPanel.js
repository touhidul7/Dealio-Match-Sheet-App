'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

export default function GoogleSheetsSettingsPanel({ initialSettings, tabOptions }) {
  const [formState, setFormState] = useState(initialSettings);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');

  function setValue(key, value) {
    setFormState((current) => ({ ...current, [key]: value }));
  }

  useEffect(() => {
    setFormState(initialSettings);
  }, [initialSettings]);

  async function saveSettings(event) {
    event.preventDefault();
    setSaving(true);
    setStatus('');

    const savePromise = (async () => {
      const response = await fetch('/api/integrations/google-sheets', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formState)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to save Google settings.');
      setFormState(data.settings);
      setStatus('Google Sheets settings saved.');
      return data;
    })();

    toast.promise(savePromise, {
      loading: 'Saving Google Sheets settings...',
      success: 'Google Sheets settings saved.',
      error: (error) => error.message || 'Failed to save Google settings.'
    });

    try {
      await savePromise;
    } catch (error) {
      setStatus(error.message || 'Failed to save Google settings.');
    } finally {
      setSaving(false);
    }
  }

  async function runAction(endpoint, body, successMessage) {
    setStatus('');

    const actionPromise = (async () => {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Action failed.');
      setStatus(`${successMessage} ${JSON.stringify(data)}`);
      return data;
    })();

    toast.promise(actionPromise, {
      loading: 'Running action...',
      success: successMessage,
      error: (error) => error.message || 'Action failed.'
    });

    try {
      await actionPromise;
    } catch (error) {
      setStatus(error.message || 'Action failed.');
    }
  }

  return (
    <form className="panel form" onSubmit={saveSettings}>
      <div className="heading"><h2>Apps Script + Google Sheets</h2></div>

      <label className="muted" style={{ display: 'grid', gap: 8 }}>
        <span>Enable Google Sheets integration</span>
        <select className="select" value={formState.gsheets_enabled || 'false'} onChange={(e) => setValue('gsheets_enabled', e.target.value)}>
          <option value="false">Disabled</option>
          <option value="true">Enabled</option>
        </select>
      </label>

      <div className="muted">
        Next.js is now the UI only. Apps Script owns automation, Drive access, and all Google Sheets reads and writes.
      </div>

      <div className="heading"><h3>Advisor Drive Folder Mapping</h3></div>
      <label className="muted" style={{ display: 'grid', gap: 8 }}>
        <span>JSON array: folder_id, advisor_id, advisor_name</span>
        <textarea
          className="textarea"
          placeholder={'[\n  {"folder_id":"<google_drive_folder_id>","advisor_id":"ADV-001","advisor_name":"Alex Morgan"}\n]'}
          value={formState.gsheets_advisor_folders_json || '[]'}
          onChange={(e) => setValue('gsheets_advisor_folders_json', e.target.value)}
        />
      </label>
      <button className="button" type="button" onClick={() => runAction('/api/google-drive/sync/advisors', null, 'Advisor Drive sync completed.')}>
        Sync advisor CSV folders
      </button>
      <hr style={{ opacity: 0.2, width: '100%' }} />

      <div className="heading"><h3>Dealio_Buyers_Master</h3></div>
      <label className="muted" style={{ display: 'grid', gap: 8 }}>
        <span>Buyers spreadsheet ID</span>
        <input className="input" value={formState.gsheets_buyers_spreadsheet_id || ''} onChange={(e) => setValue('gsheets_buyers_spreadsheet_id', e.target.value)} />
      </label>
      {tabOptions.buyers.map((tab) => (
        <label key={tab} className="muted" style={{ display: 'grid', gap: 8 }}>
          <span>{tab}</span>
          <input className="input" value={formState[`gsheets_${tab === 'buyers_master' ? 'buyers_master_tab' : tab === 'buyers_raw_imports' ? 'buyers_raw_imports_tab' : 'buyers_dedupe_review_tab'}`] || tab} onChange={(e) => {
            const key = tab === 'buyers_master'
              ? 'gsheets_buyers_master_tab'
              : tab === 'buyers_raw_imports'
                ? 'gsheets_buyers_raw_imports_tab'
                : 'gsheets_buyers_dedupe_review_tab';
            setValue(key, e.target.value);
          }} />
        </label>
      ))}
      <button className="button" type="button" onClick={() => runAction('/api/google-sheets/sync/buyers', null, 'Raw buyers processed.')}>
        Process raw buyers into master
      </button>
      <hr style={{ opacity: 0.2, width: '100%' }} />

      <div className="heading"><h3>Dealio_Listings_Master</h3></div>
      <label className="muted" style={{ display: 'grid', gap: 8 }}>
        <span>Listings spreadsheet ID</span>
        <input className="input" value={formState.gsheets_listings_spreadsheet_id || ''} onChange={(e) => setValue('gsheets_listings_spreadsheet_id', e.target.value)} />
      </label>
      <label className="muted" style={{ display: 'grid', gap: 8 }}>
        <span>listings_raw</span>
        <input className="input" value={formState.gsheets_listings_raw_tab || 'listings_raw'} onChange={(e) => setValue('gsheets_listings_raw_tab', e.target.value)} />
      </label>
      <label className="muted" style={{ display: 'grid', gap: 8 }}>
        <span>listings_master</span>
        <input className="input" value={formState.gsheets_listings_master_tab || 'listings_master'} onChange={(e) => setValue('gsheets_listings_master_tab', e.target.value)} />
      </label>
      <button className="button" type="button" onClick={() => runAction('/api/listings/process-raw', null, 'Raw listings processed.')}>
        Process raw listings into master
      </button>
      <hr style={{ opacity: 0.2, width: '100%' }} />

      <div className="heading"><h3>Dealio_Matching_Engine</h3></div>
      <label className="muted" style={{ display: 'grid', gap: 8 }}>
        <span>Matching spreadsheet ID</span>
        <input className="input" value={formState.gsheets_matching_spreadsheet_id || ''} onChange={(e) => setValue('gsheets_matching_spreadsheet_id', e.target.value)} />
      </label>
      {['gsheets_match_results_tab', 'gsheets_top50_tab', 'gsheets_match_settings_tab', 'gsheets_sync_logs_tab', 'gsheets_match_runs_tab', 'gsheets_advisor_file_imports_tab'].map((key) => (
        <label key={key} className="muted" style={{ display: 'grid', gap: 8 }}>
          <span>{key.replace('gsheets_', '').replace('_tab', '')}</span>
          <input className="input" value={formState[key] || ''} onChange={(e) => setValue(key, e.target.value)} />
        </label>
      ))}

      <button className="button" type="submit" disabled={saving}>
        {saving ? 'Saving...' : 'Save Google settings'}
      </button>

      <div className="grid" style={{ gap: 10, gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
        <button className="button" type="button" onClick={() => runAction('/api/dedupe/buyers/run', null, 'Buyer dedupe run completed.')}>
          Run buyer dedupe
        </button>
        <button className="button" type="button" onClick={() => runAction('/api/match/run', null, 'Match engine completed.')}>
          Run match engine
        </button>
      </div>

      {status ? <div className="muted">{status}</div> : null}
    </form>
  );
}
