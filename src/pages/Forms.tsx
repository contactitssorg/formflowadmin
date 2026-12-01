import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Archive, ExternalLink, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmModal, Spinner, StatusBadge } from '../components/ui';
import { fetchAllRpc } from '../lib/data';
import { PUBLIC_APP_URL, publicFormUrl, supabase } from '../lib/supabase';
import type { FormStat } from '../lib/types';
import { formatDate, matches } from '../lib/utils';

const FILTERS = ['all', 'active', 'draft', 'archived'] as const;
type Filter = (typeof FILTERS)[number];

export default function Forms() {
  const [params] = useSearchParams();
  const q = params.get('q') ?? '';
  const [forms, setForms] = useState<FormStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>('all');
  const [confirm, setConfirm] = useState<{ kind: 'archive' | 'delete'; form: FormStat } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetchAllRpc<FormStat>('admin_form_stats')
      .then(setForms)
      .catch((e: Error) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  const rows = useMemo(
    () => forms.filter((f) => (filter === 'all' || f.status === filter) && matches(q, f.title, f.slug, f.owner_email, f.owner_name)),
    [forms, filter, q],
  );

  const run = async () => {
    if (!confirm) return;
    const { kind, form } = confirm;
    setBusy(true);
    const res = kind === 'archive'
      ? await supabase.from('forms').update({ status: 'archived' }).eq('id', form.form_id).select('id')
      : await supabase.from('forms').delete().eq('id', form.form_id).select('id');
    setBusy(false);
    if (res.error) return toast.error(res.error.message);
    if (!res.data || res.data.length === 0) return toast.error('Action was blocked. Is this account a super admin?');
    setForms((prev) =>
      kind === 'archive'
        ? prev.map((f) => (f.form_id === form.form_id ? { ...f, status: 'archived' } : f))
        : prev.filter((f) => f.form_id !== form.form_id),
    );
    toast.success(kind === 'archive' ? 'Form archived and unpublished' : 'Form deleted');
    setConfirm(null);
  };

  if (loading) return <Spinner />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-lg bg-white p-1 shadow-card ring-1 ring-line">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-md px-3.5 py-1.5 text-sm font-semibold capitalize transition ${
                filter === f ? 'bg-primary text-white' : 'text-ink-muted hover:text-ink'
              }`}
            >{f}</button>
          ))}
        </div>
        <p className="text-sm text-ink-muted">{rows.length} of {forms.length} forms</p>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-page">
            <tr>
              <th className="th">Form</th><th className="th">Owner</th><th className="th">Status</th>
              <th className="th">Subs</th><th className="th">Files</th><th className="th">Created</th><th className="th" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.length === 0 && <tr><td colSpan={7} className="td py-10 text-center text-ink-muted">No forms match.</td></tr>}
            {rows.map((f) => (
              <tr key={f.form_id} className="hover:bg-page/60">
                <td className="td">
                  <p className="font-medium">{f.title}</p>
                  {PUBLIC_APP_URL ? (
                    <a href={publicFormUrl(f.slug)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
                      /f/{f.slug} <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : <span className="text-xs text-ink-muted">/f/{f.slug}</span>}
                </td>
                <td className="td">
                  <p>{f.owner_name || '—'}</p>
                  <p className="text-xs text-ink-muted">{f.owner_email}</p>
                </td>
                <td className="td"><StatusBadge status={f.status} /></td>
                <td className="td">{f.submissions_count}</td>
                <td className="td">{f.files_count}</td>
                <td className="td whitespace-nowrap text-ink-muted">{formatDate(f.created_at)}</td>
                <td className="td">
                  <div className="flex justify-end gap-1.5">
                    <button
                      className="btn-secondary !px-3 !py-1.5" disabled={f.status === 'archived'}
                      onClick={() => setConfirm({ kind: 'archive', form: f })} title="Force unpublish / archive"
                    ><Archive className="h-3.5 w-3.5" /> Archive</button>
                    <button className="btn-ghost-danger !px-3 !py-1.5" onClick={() => setConfirm({ kind: 'delete', form: f })} title="Delete form">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {confirm && (
        <ConfirmModal
          busy={busy}
          title={confirm.kind === 'archive' ? 'Archive this form?' : 'Delete this form?'}
          confirmLabel={confirm.kind === 'archive' ? 'Archive form' : 'Delete form'}
          onClose={() => setConfirm(null)}
          onConfirm={run}
          message={
            confirm.kind === 'archive'
              ? <>“{confirm.form.title}” will stop accepting responses immediately. The owner keeps their data.</>
              : <>“{confirm.form.title}” and its {confirm.form.submissions_count} responses and {confirm.form.files_count} file records will be permanently deleted. Files already in Google Drive are not removed. This cannot be undone.</>
          }
        />
      )}
    </div>
  );
}
