import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, Loader2, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { Modal, ProgressBar, Spinner } from '../components/ui';
import { fetchAllRpc } from '../lib/data';
import { supabase } from '../lib/supabase';
import type { UserStat } from '../lib/types';
import { formatBytes, formatDate, matches } from '../lib/utils';

type SortKey = 'name' | 'forms_used' | 'submissions_used' | 'storage_used' | 'created_at';

export default function Users() {
  const [params] = useSearchParams();
  const q = params.get('q') ?? '';
  const [users, setUsers] = useState<UserStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'created_at', dir: -1 });
  const [editing, setEditing] = useState<UserStat | null>(null);
  const [maxForms, setMaxForms] = useState('');
  const [maxSubs, setMaxSubs] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchAllRpc<UserStat>('admin_user_stats')
      .then(setUsers)
      .catch((e: Error) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  const rows = useMemo(() => {
    const value = (u: UserStat): string | number =>
      sort.key === 'name' ? (u.full_name || u.email || '').toLowerCase()
        : sort.key === 'created_at' ? new Date(u.created_at).getTime()
        : Number(u[sort.key]);
    return users
      .filter((u) => matches(q, u.full_name, u.email))
      .sort((a, b) => (value(a) < value(b) ? -1 : value(a) > value(b) ? 1 : 0) * sort.dir);
  }, [users, q, sort]);

  const toggleSort = (key: SortKey) =>
    setSort((s) => (s.key === key ? { key, dir: (s.dir * -1) as 1 | -1 } : { key, dir: -1 }));

  const Head = ({ k, label }: { k: SortKey; label: string }) => (
    <th className="th">
      <button className="inline-flex items-center gap-1 uppercase hover:text-ink" onClick={() => toggleSort(k)}>
        {label}
        {sort.key === k && (sort.dir === 1 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}
      </button>
    </th>
  );

  const openEdit = (u: UserStat) => {
    setEditing(u);
    setMaxForms(String(u.max_forms));
    setMaxSubs(String(u.max_submissions));
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const f = Number(maxForms), s = Number(maxSubs);
    if (!Number.isInteger(f) || !Number.isInteger(s) || f < 0 || s < 0) {
      return toast.error('Quotas must be whole numbers of 0 or more');
    }
    setSaving(true);
    const { data, error } = await supabase
      .from('profiles')
      .update({ max_forms: f, max_submissions: s })
      .eq('id', editing.user_id)
      .select('id');
    setSaving(false);
    if (error) return toast.error(error.message);
    if (!data || data.length === 0) return toast.error('Update was blocked. Is this account a super admin?');
    setUsers((prev) => prev.map((u) => (u.user_id === editing.user_id ? { ...u, max_forms: f, max_submissions: s } : u)));
    toast.success(`Quotas updated for ${editing.email}`);
    setEditing(null);
  };

  if (loading) return <Spinner />;

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-muted">{rows.length} of {users.length} users</p>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-page">
            <tr>
              <Head k="name" label="User" />
              <Head k="forms_used" label="Forms" />
              <Head k="submissions_used" label="Submissions" />
              <Head k="storage_used" label="Storage" />
              <Head k="created_at" label="Joined" />
              <th className="th" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.length === 0 && <tr><td colSpan={6} className="td py-10 text-center text-ink-muted">No users match.</td></tr>}
            {rows.map((u) => (
              <tr key={u.user_id} className="hover:bg-page/60">
                <td className="td">
                  <div className="flex items-center gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{u.full_name || '—'}</p>
                      <p className="truncate text-xs text-ink-muted">{u.email}</p>
                    </div>
                    {u.is_admin && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">Admin</span>}
                  </div>
                </td>
                <td className="td"><ProgressBar used={u.forms_used} max={u.max_forms} /></td>
                <td className="td"><ProgressBar used={u.submissions_used} max={u.max_submissions} /></td>
                <td className="td whitespace-nowrap">
                  {formatBytes(Number(u.storage_used))}
                  <span className="ml-1 text-xs text-ink-muted">({u.files_used})</span>
                </td>
                <td className="td whitespace-nowrap text-ink-muted">{formatDate(u.created_at)}</td>
                <td className="td text-right">
                  <button className="btn-secondary !px-3 !py-1.5" onClick={() => openEdit(u)}>
                    <Pencil className="h-3.5 w-3.5" /> Edit Quotas
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <Modal title="Edit quotas" onClose={() => setEditing(null)}>
          <form onSubmit={save} className="space-y-4">
            <p className="text-sm text-ink-muted">{editing.full_name || editing.email} · {editing.email}</p>
            <div>
              <label className="label">Max forms <span className="font-normal text-ink-muted">(using {editing.forms_used})</span></label>
              <input type="number" min={0} step={1} className="input" value={maxForms} onChange={(e) => setMaxForms(e.target.value)} required />
            </div>
            <div>
              <label className="label">Max submissions <span className="font-normal text-ink-muted">(using {editing.submissions_used})</span></label>
              <input type="number" min={0} step={1} className="input" value={maxSubs} onChange={(e) => setMaxSubs(e.target.value)} required />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn-secondary" onClick={() => setEditing(null)}>Cancel</button>
              <button className="btn-primary" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
