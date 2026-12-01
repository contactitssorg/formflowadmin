import { useState } from 'react';
import { NavLink, Outlet, useLocation, useSearchParams } from 'react-router-dom';
import { FileText, HardDrive, LayoutDashboard, LogOut, Menu, Search, ShieldCheck, Users, X } from 'lucide-react';
import { useAdminAuth } from '../context/AdminAuth';

const nav = [
  { to: '/overview', label: 'Overview', icon: LayoutDashboard },
  { to: '/users', label: 'Users & Quotas', icon: Users },
  { to: '/forms', label: 'All Forms', icon: FileText },
  { to: '/storage', label: 'Drive Storage', icon: HardDrive },
];

export default function AdminLayout() {
  const { session, signOut } = useAdminAuth();
  const [open, setOpen] = useState(false);
  const [params, setParams] = useSearchParams();
  const { pathname } = useLocation();
  const title = nav.find((n) => pathname.startsWith(n.to))?.label ?? 'Admin';
  const searchable = pathname !== '/overview';

  const sidebar = (
    <div className="flex h-full flex-col bg-navy text-white">
      <div className="px-5 py-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary"><ShieldCheck className="h-5 w-5" /></div>
          <div>
            <p className="text-base font-bold leading-tight">FormFlow</p>
            <span className="rounded bg-primary/30 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary-light">Admin</span>
          </div>
        </div>
      </div>
      <nav className="flex-1 space-y-1 px-3">
        {nav.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to} to={to} onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                isActive ? 'bg-primary text-white' : 'text-white/70 hover:bg-navy-2 hover:text-white'
              }`}
          >
            <Icon className="h-4 w-4" /> {label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-white/10 p-3">
        <button onClick={signOut} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-white/70 transition hover:bg-navy-2 hover:text-white">
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:pl-64">
      <aside className="fixed inset-y-0 left-0 hidden w-64 lg:block">{sidebar}</aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64">
            {sidebar}
            <button onClick={() => setOpen(false)} aria-label="Close menu" className="absolute right-3 top-6 text-white/70"><X className="h-5 w-5" /></button>
          </aside>
        </div>
      )}

      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-white px-4 py-3 sm:px-6">
        <button onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-lg p-2 hover:bg-page lg:hidden"><Menu className="h-5 w-5" /></button>
        <h1 className="hidden text-lg font-semibold sm:block">{title}</h1>
        <div className="relative ml-auto w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            className="input !py-2 pl-9"
            placeholder={searchable ? 'Search this page…' : 'Search (open Users, Forms or Storage)'}
            disabled={!searchable}
            value={params.get('q') ?? ''}
            onChange={(e) => {
              const next = new URLSearchParams(params);
              if (e.target.value) next.set('q', e.target.value); else next.delete('q');
              setParams(next, { replace: true });
            }}
          />
        </div>
        <span className="hidden max-w-[200px] truncate text-sm text-ink-muted md:block">{session?.user.email}</span>
      </header>

      <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
        <Outlet />
      </main>
    </div>
  );
}
