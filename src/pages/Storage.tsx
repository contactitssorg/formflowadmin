import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ExternalLink, HardDrive, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmModal, Spinner } from '../components/ui';
import { fetchAllRpc } from '../lib/data';
import { supabase } from '../lib/supabase';
import type { FileRecord, UserStat } from '../lib/types';
import { formatBytes, formatDate } from '../lib/utils';

const PAGE = 25;

export default function Storage() {
  const [params] = useSearchParams();
  const q = params.get('q') ?? '';
  const [summary, setSummary] = useState({ files: 0, bytes: 0 });
  const [files, setFiles] = useState<FileRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [target, setTarget] = useState<FileRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    fetchAllRpc<UserStat>('admin_user_stats')
      .then((u) => setSummary({
        files: u.reduce((a, x) => a + x.files_used, 0),
        bytes: u.reduce((a, x) => a + Number(x.storage_used), 0),
      }))
      .catch((e: Error) => toast.error(e.message));
  }, [reload]);

  useEffect(() => { setPage(0); }, [q]);

  useEffect(() => {
    const t = setTimeout(async () => {
      let query = supabase
        .from('file_uploads')
        .select('id, original_filename, mime_type, file_size, drive_web_view_link, created_at, forms(title, profiles(email))', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(page * PAGE, page * PAGE + PAGE - 1);
      const term = q.trim().replace(/[%,()]/g, ' ');
      if (term) query = query.ilike('original_filename', `%${term}%`);
      const { data, count, error } = await query;
      if (error) toast.error(error.message);
      setFiles((data as unknown as FileRecord[]) ?? []);
      setTotal(count ?? 0);
      setLoading(false);
    }, 250);
    return () => clearTimeout(t);
  }, [q, page, reload]);

  const remove = async () => {
    if (!target) return;
    setBusy(true);
    const { data, error } = await supabase.from('file_uploads').delete().eq('id', target.id).select('id');
    setBusy(false);
    if (error) return toast.error(error.message);
    if (!data || data.length === 0) return toast.error('Action was blocked. Is this account a super admin?');
    toast.success('File record removed');
    setTarget(null);
    setReload((n) => n + 1);
  };

  if (loading) return <Spinner />;

  const pages = Math.max(1, Math.ceil(total / PAGE));
  const avg = summary.files ? summary.bytes / summary.files : 0;

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center gap-x-10 gap-y-3 p-5">
        <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary-light text-primary"><HardDrive className="h-5 w-5" /></div>
        <div><p className="text-xl font-bold">{summary.files.toLocaleString()}</p><p className="text-sm text-ink-muted">Files in Drive</p></div>
        <div><p className="text-xl font-bold">{formatBytes(summary.bytes)}</p><p className="text-sm text-ink-muted">Total used</p></div>
        <div><p className="text-xl font-bold">{formatBytes(avg)}</p><p className="text-sm text-ink-muted">Average file size</p></div>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-page">
            <tr><th className="th">File</th><th className="th">Form / Owner</th><th className="th">Type</th><th className="th">Size</th><th className="th">Uploaded</th><th className="th" /></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {files.length === 0 && <tr><td colSpan={6} className="td py-10 text-center text-ink-muted">No files found.</td></tr>}
            {files.map((f) => (
              <tr key={f.id} className="hover:bg-page/60">
                <td className="td max-w-[220px] truncate font-medium">{f.original_filename}</td>
                <td className="td">
                  <p>{f.forms?.title ?? '—'}</p>
                  <p className="text-xs text-ink-muted">{f.forms?.profiles?.email}</p>
                </td>
                <td className="td text-xs text-ink-muted">{f.mime_type}</td>
                <td className="td whitespace-nowrap">{formatBytes(Number(f.file_size))}</td>
                <td className="td whitespace-nowrap text-ink-muted">{formatDate(f.created_at)}</td>
                <td className="td">
                  <div className="flex justify-end gap-1.5">
                    <a href={f.drive_web_view_link} target="_blank" rel="noreferrer" className="btn-secondary !px-3 !py-1.5">
                      <ExternalLink className="h-3.5 w-3.5" /> Open in Drive
                    </a>
                    <button className="btn-ghost-danger !px-3 !py-1.5" onClick={() => setTarget(f)} title="Remove record">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-sm text-ink-muted">
        <span>{total.toLocaleString()} file{total === 1 ? '' : 's'}</span>
        <div className="flex items-center gap-2">
          <button className="btn-secondary !px-2.5 !py-1.5" disabled={page === 0} onClick={() => setPage((p) => p - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></button>
          <span>Page {page + 1} of {pages}</span>
          <button className="btn-secondary !px-2.5 !py-1.5" disabled={page + 1 >= pages} onClick={() => setPage((p) => p + 1)} aria-label="Next page"><ChevronRight className="h-4 w-4" /></button>
        </div>
      </div>

      {target && (
        <ConfirmModal
          busy={busy}
          title="Remove file record?"
          confirmLabel="Remove record"
          onClose={() => setTarget(null)}
          onConfirm={remove}
          message={<>This removes the database record for “{target.original_filename}”. The file itself stays in Google Drive and must be deleted there manually to free space.</>}
        />
      )}
    </div>
  );
}
