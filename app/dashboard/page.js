import AppShell from '@/components/AppShell';
import StatCard from '@/components/StatCard';
import SyncButton from '@/components/SyncButton';
import RunMatchButton from '@/components/RunMatchButton';
import { getDashboardStats } from '@/lib/backendService';

export default async function DashboardPage() {
  const stats = await getDashboardStats();

  return (
    <AppShell>
      <div className="grid" style={{ gap: 24 }}>
        <div className="heading">
          <div>
            <div className="kicker">Overview</div>
            <h1>Dashboard</h1>
          </div>
          <div className="toolbar">
            <SyncButton />
            <RunMatchButton />
          </div>
        </div>

        <div className="grid grid-4">
          <StatCard label="Total buyers" value={stats.buyers || 0} />
          <StatCard label="Total listings" value={stats.listings || 0} />
          <StatCard label="Total matches" value={stats.matches || 0} />
          <StatCard label="Apps Script" value="Connected" hint="Backend + automation layer" />
        </div>

        <div className="panel">
          <div className="heading"><h2>Recent sync logs</h2></div>
          <div className="card-list">
            {stats.logs?.length ? stats.logs.map((log) => (
              <div className="card-row" key={log.log_id || `${log.source}-${log.created_at}`}>
                <div>
                  <div><strong>{log.source}</strong> — {log.status}</div>
                  <div className="muted">{log.message}</div>
                </div>
                <div className="muted">{new Date(log.created_at).toLocaleString()}</div>
              </div>
            )) : <div className="muted">No logs yet.</div>}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
