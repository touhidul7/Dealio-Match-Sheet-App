'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';

export default function SyncButton() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  async function handleClick() {
    setLoading(true);
    setMessage('');

    const syncPromise = (async () => {
      const response = await fetch('/api/google-drive/sync/advisors', { method: 'POST' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Sync failed.');
      setMessage(`Imported ${data.files_imported || 0} advisor files and processed ${data.processed_rows || 0} buyer rows.`);
      return data;
    })();

    toast.promise(syncPromise, {
      loading: 'Syncing advisor CSV folders...',
      success: (data) => `Imported ${data.files_imported || 0} advisor files.`,
      error: (error) => error.message || 'Sync failed.'
    });

    try {
      await syncPromise;
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      {/* <button className="button" onClick={handleClick} disabled={loading}>
        {loading ? 'Syncing...' : 'Sync Advisor CSV Folders'}
      </button> */}
      {message ? <div className="muted" style={{ marginTop: 10 }}>{message}</div> : null}
    </div>
  );
}
