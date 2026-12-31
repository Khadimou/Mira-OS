'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ReactNode, useEffect, useState } from 'react';

type NavItem = { href: string; label: string };
type NavGroup = { group: string; items: NavItem[] };

const NAV: NavGroup[] = [
  { group: 'Pilotage', items: [{ href: '/dashboard', label: 'Tableau de bord' }] },
  {
    group: 'Finances',
    items: [
      { href: '/journal', label: 'Journal quotidien' },
      { href: '/journal/synthese', label: 'Synthese mensuelle' },
      { href: '/revenues', label: 'Recettes' },
      { href: '/expenses', label: 'Depenses' },
    ],
  },
  {
    group: 'Flotte',
    items: [
      { href: '/vehicles', label: 'Vehicules' },
      { href: '/drivers', label: 'Chauffeurs' },
      { href: '/maintenance', label: 'Maintenance' },
      { href: '/equipment', label: 'Equipements' },
      { href: '/documents', label: 'Documents' },
      { href: '/suppliers', label: 'Fournisseurs' },
    ],
  },
  {
    group: 'Suivi',
    items: [
      { href: '/trackers', label: 'Traceurs GPS' },
      { href: '/map', label: 'Carte GPS' },
      { href: '/alerts', label: 'Alertes' },
    ],
  },
  { group: 'Configuration', items: [{ href: '/settings', label: 'Parametres' }] },
];

type User = { firstName?: string; lastName?: string; email?: string; roles?: string[] };

export default function AppShell({
  title,
  subtitle,
  action,
  children,
  fluid,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  fluid?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const stored = typeof window !== 'undefined' ? localStorage.getItem('mira_user') : null;
    if (stored) try { setUser(JSON.parse(stored)); } catch {}
  }, []);

  useEffect(() => { setOpen(false); }, [pathname]);

  function logout() {
    localStorage.removeItem('mira_access_token');
    localStorage.removeItem('mira_user');
    router.push('/login');
  }

  const isActive = (href: string) =>
    href === pathname || (href !== '/dashboard' && pathname.startsWith(href + '/'));

  const initials = ((user?.firstName?.[0] ?? '') + (user?.lastName?.[0] ?? '')).toUpperCase() || 'MO';

  return (
    <div className="min-h-screen bg-canvas text-slate-800">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 transform bg-mira-950 text-slate-300 transition-transform duration-300 lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex h-16 items-center gap-3 px-6">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mira-500 font-display text-sm font-bold text-white">M</span>
          <div className="leading-tight">
            <p className="font-display text-sm font-bold tracking-wide text-white">MIRA OS</p>
            <p className="text-[11px] text-slate-400">Mobility Operations</p>
          </div>
        </div>
        <nav className="mt-2 space-y-6 overflow-y-auto px-3 pb-10" style={{ height: 'calc(100vh - 8rem)' }}>
          {NAV.map((g) => (
            <div key={g.group}>
              <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">{g.group}</p>
              <ul className="space-y-0.5">
                {g.items.map((it) => {
                  const active = isActive(it.href);
                  return (
                    <li key={it.href}>
                      <Link
                        href={it.href}
                        className={`relative flex items-center rounded-lg px-3 py-2 text-sm transition ${active ? 'bg-white/10 font-semibold text-white' : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'}`}
                      >
                        {active && <span className="absolute left-0 h-5 w-1 -translate-x-3 rounded-full bg-mira-400" />}
                        {it.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
        <div className="absolute inset-x-0 bottom-0 h-16 border-t border-white/10 px-3">
          <button
            onClick={logout}
            className="flex h-16 w-full items-center gap-3 px-3 text-left text-sm text-slate-400 transition hover:text-white"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-mira-700 text-xs font-semibold text-white">{initials}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-slate-200">{user ? `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim() || user.email : 'Session'}</span>
              <span className="block text-[11px] text-slate-500">Se deconnecter</span>
            </span>
          </button>
        </div>
      </aside>

      {open && <div className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" onClick={() => setOpen(false)} />}

      {/* Content */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-4 border-b border-slate-200/70 bg-canvas/80 px-5 backdrop-blur lg:px-8">
          <button className="lg:hidden" onClick={() => setOpen(true)} aria-label="Menu">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-lg font-bold text-slate-900 md:text-xl">{title}</h1>
            {subtitle && <p className="truncate text-xs text-slate-500">{subtitle}</p>}
          </div>
          {action && <div className="flex items-center gap-2">{action}</div>}
        </header>
        <main className={`animate-rise ${fluid ? '' : 'p-5 lg:p-8'}`}>{children}</main>
      </div>
    </div>
  );
}
