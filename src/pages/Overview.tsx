import { useEffect, useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { FileText, HardDrive, Inbox, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Spinner, StatusBadge } from '../components/ui';
import { fetchAllRpc } from '../lib/data';
import type { FormStat, GrowthPoint, UserStat } from '../lib/types';
import { formatBytes, formatDate } from '../lib/utils';

const USER_CAPACITY = 200;

export default function Overview() {
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<UserStat[]>([]);
  const [forms, setForms] = useState<FormStat[]>([]);
  const [growth, setGrowth] = useState<GrowthPoint[]>([]);

  useEffect(() => {
    Promise.all([
      fetchAllRpc<UserStat>('admin_user_stats'),
      fetchAllRpc<FormStat>('admin_form_stats'),
      fetchAllRpc<GrowthPoint>('admin_daily_growth', { days: 14 }),
    ])
      .then(([u, f, g]) => { setUsers(u); setForms(f); setGrowth(g); })
      .catch((e: Error) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  const totals = useMemo(() => ({
    subs: users.reduce((a, u) => a + u.submissions_used, 0),
    bytes: users.reduce((a, u) => a + Number(u.storage_used), 0),
    files: users.reduce((a, u) => a + u.files_used, 0),
    active: forms.filter((f) => f.status === 'active').length,
    draft: forms.filter((f) => f.status === 'draft').length,
  }), [users, forms]);

  const topUsers = useMemo(
    () => [...users]
      .sort((a, b) => b.submissions_used - a.submissions_used || Number(b.storage_used) - Number(a.storage_used))
      .slice(0, 5),
    [users],
  );

  if (loading) return <Spinner />;

  const capPct = Math.min(100, Math.round((users.length / USER_CAPACITY) * 100));
  const chart = growth.map((g) => ({
    ...g,
    label: new Date(g.day + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
  }));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card p-5">
          <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-primary-light text-primary"><Users className="h-4 w-4" /></div>
          <p className="text-2xl font-bold">{users.length} <span className="text-base font-medium text-ink-muted">/ {USER_CAPACITY}</span></p>
          <p className="text-sm text-ink-muted">Registered users</p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-page">
            <div className={`h-full rounded-full ${capPct >= 90 ? 'bg-danger' : capPct >= 70 ? 'bg-warning' : 'bg-primary'}`} style={{ width: `${capPct}%` }} />
          </div>
        </div>
        <div className="card p-5">
          <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-primary-light text-primary"><FileText className="h-4 w-4" /></div>
          <p className="text-2xl font-bold">{forms.length}</p>
          <p className="text-sm text-ink-muted">Platform forms</p>
          <p className="mt-3 text-xs text-ink-muted">{totals.active} active · {totals.draft} draft · {forms.length - totals.active - totals.draft} archived</p>
        </div>
        <div className="card p-5">
          <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-primary-light text-primary"><Inbox className="h-4 w-4" /></div>
          <p className="text-2xl font-bold">{totals.subs.toLocaleString()}</p>
          <p className="text-sm text-ink-muted">Total submissions</p>
        </div>
        <div className="card p-5">
          <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-primary-light text-primary"><HardDrive className="h-4 w-4" /></div>
          <p className="text-2xl font-bold">{formatBytes(totals.bytes)}</p>
          <p className="text-sm text-ink-muted">Drive storage used</p>
          <p className="mt-3 text-xs text-ink-muted">{totals.files.toLocaleString()} files</p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <h2 className="mb-4 font-semibold">Platform growth <span className="font-normal text-ink-muted">· last 14 days</span></h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart} margin={{ left: -20, right: 8, top: 4 }}>
                <CartesianGrid vertical={false} stroke="#E4E7EC" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#667085' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#667085' }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E4E7EC', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="signups" name="New users" fill="#147B7E" radius={[3, 3, 0, 0]} />
                <Bar dataKey="submissions" name="Submissions" fill="#F79009" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="mb-4 font-semibold">Top power users</h2>
          {topUsers.length === 0 ? <p className="text-sm text-ink-muted">No users yet.</p> : (
            <ol className="space-y-3">
              {topUsers.map((u, i) => (
                <li key={u.user_id} className="flex items-center gap-3 text-sm">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-light text-xs font-bold text-primary">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{u.full_name || u.email}</p>
                    <p className="truncate text-xs text-ink-muted">{u.email}</p>
                  </div>
                  <div className="text-right text-xs text-ink-muted">
                    <p><b className="text-ink">{u.submissions_used}</b> subs</p>
                    <p>{formatBytes(Number(u.storage_used))}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-line px-5 py-4"><h2 className="font-semibold">Recent forms created</h2></div>
        {forms.length === 0 ? <p className="p-6 text-sm text-ink-muted">No forms yet.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-page"><tr><th className="th">Form</th><th className="th">Owner</th><th className="th">Status</th><th className="th">Created</th></tr></thead>
              <tbody className="divide-y divide-line">
                {forms.slice(0, 5).map((f) => (
                  <tr key={f.form_id}>
                    <td className="td font-medium">{f.title}</td>
                    <td className="td text-ink-muted">{f.owner_email}</td>
                    <td className="td"><StatusBadge status={f.status} /></td>
                    <td className="td whitespace-nowrap text-ink-muted">{formatDate(f.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
