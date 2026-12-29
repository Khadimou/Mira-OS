'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

type User = { email: string; firstName: string; lastName: string; roles: string[] };
type SeriesPoint = { date: string; revenue: number; expense: number };
type Summary = {
  period: { month: string; windowDays: number };
  finance: { revenue: number; expense: number; margin: number };
  fleet: { activeVehicles: number; totalVehicles: number; activeContracts: number };
  alerts: { open: number; expiringDocsCount: number; upcomingMaintenance: number };
  expiringDocs: { id: string; type: string; fileName: string; expiryDate: string; vehicle: string }[];
  series: SeriesPoint[];
  recent: { kind: 'revenue' | 'expense'; id: string; date: string; amount: number; label: string; vehicle: string }[];
};

const eur = (n: number) => `${Math.round(n).toLocaleString('fr-FR')} FCFA`;

export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(null);
  const [data, setData] = useState<Summary | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const stored = typeof window !== 'undefined' ? localStorage.getItem('mira_user') : null;
    if (stored) setUser(JSON.parse(stored));
    apiFetch<Summary>('/dashboard/summary?days=30').then(setData).catch((e) => setError(e.message));
  }, []);

  return (
    <main className="min-h-screen bg-slate-100">
      <header className="border-b bg-white px-8 py-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-mira-600">MIRA OS</p>
            <h1 className="text-2xl font-bold text-slate-900">Command Center</h1>
          </div>
          <div className="text-right text-sm text-slate-500">
            <p>{user ? `${user.firstName} ${user.lastName}` : 'Utilisateur'}</p>
            <p>{user?.roles?.join(', ')}</p>
          </div>
        </div>
      </header>

      {error && <p className="mx-8 mt-6 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <section className="grid gap-4 p-8 md:grid-cols-4">
        <Kpi label="CA du mois" value={data ? eur(data.finance.revenue) : '—'} tone="green" />
        <Kpi label="Dépenses du mois" value={data ? eur(data.finance.expense) : '—'} tone="red" />
        <Kpi label="Marge du mois" value={data ? eur(data.finance.margin) : '—'} tone={data && data.finance.margin < 0 ? 'red' : 'mira'} />
        <Kpi label="Véhicules actifs" value={data ? `${data.fleet.activeVehicles}/${data.fleet.totalVehicles}` : '—'} />
      </section>

      <section className="grid gap-4 px-8 md:grid-cols-4">
        <Kpi label="Contrats actifs" value={data ? String(data.fleet.activeContracts) : '—'} small />
        <Kpi label="Docs expirant (30j)" value={data ? String(data.alerts.expiringDocsCount) : '—'} small tone={data && data.alerts.expiringDocsCount > 0 ? 'amber' : 'slate'} />
        <Kpi label="Maintenance à venir" value={data ? String(data.alerts.upcomingMaintenance) : '—'} small />
        <Link href="/alerts"><Kpi label="Alertes ouvertes" value={data ? String(data.alerts.open) : '—'} small tone={data && data.alerts.open > 0 ? 'red' : 'slate'} /></Link>
      </section>

      <section className="px-8 pt-8">
        <div className="rounded-xl bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Recettes vs dépenses (30 jours)</h2>
          {data ? <Chart series={data.series} /> : <p className="text-slate-400">Chargement…</p>}
          <div className="mt-4 flex gap-6 text-sm">
            <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm bg-green-500" /> Recettes</span>
            <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm bg-red-400" /> Dépenses</span>
          </div>
        </div>
      </section>

      <section className="grid gap-4 p-8 md:grid-cols-2">
        <div className="rounded-xl bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Documents expirant sous 30 jours</h2>
          {data?.expiringDocs.length ? (
            <ul className="space-y-3">
              {data.expiringDocs.map((d) => (
                <li key={d.id} className="flex items-center justify-between border-b pb-2 text-sm">
                  <div>
                    <p className="font-medium text-slate-800">{d.type} — {d.vehicle}</p>
                    <p className="text-xs text-slate-400">{d.fileName}</p>
                  </div>
                  <span className="rounded-full bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-700">{new Date(d.expiryDate).toLocaleDateString('fr-FR')}</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-slate-400">Aucun document n'expire sous 30 jours.</p>}
        </div>

        <div className="rounded-xl bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Dernières opérations</h2>
          {data?.recent.length ? (
            <ul className="space-y-3">
              {data.recent.map((op) => (
                <li key={`${op.kind}-${op.id}`} className="flex items-center justify-between border-b pb-2 text-sm">
                  <div>
                    <p className="font-medium text-slate-800">{op.label}</p>
                    <p className="text-xs text-slate-400">{op.vehicle} · {new Date(op.date).toLocaleDateString('fr-FR')}</p>
                  </div>
                  <span className={`font-semibold ${op.kind === 'revenue' ? 'text-green-700' : 'text-red-600'}`}>
                    {op.kind === 'revenue' ? '+' : '-'}{eur(op.amount)}
                  </span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-slate-400">Aucune opération récente.</p>}
        </div>
      </section>

      <section className="px-8 pb-10">
        <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
          <NavCard href="/vehicles" label="Véhicules" />
          <NavCard href="/drivers" label="Chauffeurs" />
          <NavCard href="/revenues" label="Recettes" />
          <NavCard href="/expenses" label="Dépenses" />
          <NavCard href="/suppliers" label="Fournisseurs" />
          <NavCard href="/maintenance" label="Maintenance" />
          <NavCard href="/alerts" label="Alertes" />
          <NavCard href="/journal" label="Journal quotidien" />
          <NavCard href="/journal/synthese" label="Synthese mensuelle" />
          <NavCard href="/settings" label="Parametres" />
          <NavCard href="/trackers" label="Traceurs GPS" />
          <NavCard href="/map" label="Carte GPS" />
          <Link href="/login" className="rounded-xl bg-white p-5 font-semibold text-slate-500 shadow-sm hover:bg-slate-50">Changer de session</Link>
        </div>
      </section>
    </main>
  );
}

function Kpi({ label, value, tone = 'slate', small }: { label: string; value: string; tone?: 'green' | 'red' | 'mira' | 'amber' | 'slate'; small?: boolean }) {
  const colors: Record<string, string> = {
    green: 'text-green-700', red: 'text-red-600', mira: 'text-mira-700', amber: 'text-amber-600', slate: 'text-slate-900',
  };
  return (
    <div className="rounded-xl bg-white p-6 shadow-sm">
      <p className="text-sm text-slate-500">{label}</p>
      <p className={`mt-2 font-bold ${small ? 'text-2xl' : 'text-3xl'} ${colors[tone]}`}>{value}</p>
    </div>
  );
}

function NavCard({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="rounded-xl bg-white p-5 font-semibold text-mira-700 shadow-sm hover:bg-mira-50">{label} →</Link>
  );
}

function Chart({ series }: { series: SeriesPoint[] }) {
  const max = Math.max(1, ...series.map((s) => Math.max(s.revenue, s.expense)));
  const W = 900, H = 200, pad = 20;
  const bw = (W - pad * 2) / series.length;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Recettes vs dépenses">
      <line x1={pad} y1={H - pad} x2={W - pad} y2={H - pad} stroke="#e2e8f0" />
      {series.map((s, i) => {
        const x = pad + i * bw;
        const rh = ((H - pad * 2) * s.revenue) / max;
        const eh = ((H - pad * 2) * s.expense) / max;
        const half = bw / 2 - 1;
        return (
          <g key={s.date}>
            <rect x={x} y={H - pad - rh} width={half} height={rh} fill="#22c55e" rx={1}>
              <title>{`${s.date} · Recettes ${s.revenue} FCFA`}</title>
            </rect>
            <rect x={x + half} y={H - pad - eh} width={half} height={eh} fill="#f87171" rx={1}>
              <title>{`${s.date} · Depenses ${s.expense} FCFA`}</title>
            </rect>
          </g>
        );
      })}
    </svg>
  );
}
