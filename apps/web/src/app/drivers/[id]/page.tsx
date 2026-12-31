'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import AppShell from '@/components/AppShell';

type Contract = {
  id: string;
  type: string;
  startDate: string;
  endDate?: string;
  isActive: boolean;
  terms?: Record<string, unknown> | null;
  vehicle: { brand: string; model: string; plate: string };
};
type Driver = {
  id: string;
  licenseNumber: string;
  licenseExpiry: string;
  phone?: string;
  dateOfBirth?: string;
  address?: string;
  nationalId?: string;
  hireDate?: string;
  emergencyContact?: string;
  emergencyPhone?: string;
  user: { firstName: string; lastName: string; email: string };
  contracts: Contract[];
};

const fmtDate = (d?: string) => (d ? new Date(d).toLocaleDateString('fr-FR') : '—');
const fmtMoney = (n: number) => `${Math.round(n).toLocaleString('fr-FR')} FCFA`;

const TERMS_LABELS: Record<string, string> = {
  contractType: 'Type de contrat',
  contractRef: 'Reference',
  status: 'Statut',
  netSalary: 'Salaire net',
  performanceBonusCap: 'Prime max',
  platform: 'Plateforme',
  paymentMethod: 'Paiement',
  legalBase: 'Base legale',
  effectiveDate: 'Date d effet',
};
const MONEY_KEYS = new Set(['netSalary', 'performanceBonusCap']);
const SKIP_KEYS = new Set(['bonusCriteria', 'currency']);

export default function DriverDetailPage({ params }: { params: { id: string } }) {
  const [driver, setDriver] = useState<Driver | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch<Driver>(`/drivers/${params.id}`).then(setDriver).catch((e) => setError(e.message));
  }, [params.id]);

  if (error) return <AppShell title="Fiche chauffeur"><p className="mt-6 rounded-lg bg-red-50 p-3 text-red-700">{error}</p></AppShell>;
  if (!driver) return <AppShell title="Fiche chauffeur"><p className="mt-6 text-slate-500">Chargement...</p></AppShell>;

  const active = driver.contracts.find((c) => c.isActive);
  const history = driver.contracts.filter((c) => !c.isActive);

  return (
    <AppShell title={`${driver.user.firstName} ${driver.user.lastName}`} action={<Link href={`/drivers/${driver.id}/assign`} className="rounded-lg bg-mira-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-mira-700">Affecter / changer de vehicule</Link>}>
      <Link href="/drivers" className="mb-5 inline-block text-sm font-medium text-mira-600 hover:text-mira-700">← Chauffeurs</Link>

      <section className="mt-4 grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl bg-white p-6 shadow-sm lg:col-span-1">
          <h2 className="font-semibold text-slate-900">Identite</h2>
          <dl className="mt-4 space-y-2.5 text-sm">
            <Row label="Email" value={driver.user.email} />
            <Row label="Telephone" value={driver.phone || '—'} />
            <Row label="Date de naissance" value={fmtDate(driver.dateOfBirth)} />
            <Row label="CNI" value={driver.nationalId || '—'} />
            <Row label="Adresse" value={driver.address || '—'} />
            <Row label="Date d embauche" value={fmtDate(driver.hireDate)} />
          </dl>
        </div>

        <div className="rounded-xl bg-white p-6 shadow-sm lg:col-span-1">
          <h2 className="font-semibold text-slate-900">Permis & urgence</h2>
          <dl className="mt-4 space-y-2.5 text-sm">
            <Row label="N° de permis" value={driver.licenseNumber} />
            <Row label="Expiration permis" value={fmtDate(driver.licenseExpiry)} />
            <Row label="Contact d urgence" value={driver.emergencyContact || '—'} />
            <Row label="Tel. urgence" value={driver.emergencyPhone || '—'} />
          </dl>
        </div>

        <div className="rounded-xl bg-white p-6 shadow-sm lg:col-span-1">
          <h2 className="font-semibold text-slate-900">Vehicule actif</h2>
          {active ? (
            <div className="mt-4 text-sm">
              <p className="font-medium text-slate-900">{active.vehicle.brand} {active.vehicle.model}</p>
              <p className="text-slate-500">{active.vehicle.plate}</p>
              <p className="mt-2 text-xs text-slate-400">Depuis le {fmtDate(active.startDate)}</p>
            </div>
          ) : <p className="mt-4 text-sm text-slate-400">Aucun vehicule affecte</p>}
        </div>
      </section>

      {active?.terms && <ContractTerms contract={active} />}

      {history.length > 0 && (
        <section className="mt-6 rounded-xl bg-white p-6 shadow-sm">
          <h2 className="font-semibold text-slate-900">Historique des contrats</h2>
          <div className="mt-4 space-y-2">
            {history.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 px-4 py-2.5 text-sm">
                <span className="font-medium text-slate-700">{c.vehicle.brand} {c.vehicle.model} · {c.vehicle.plate}</span>
                <span className="text-slate-400">{fmtDate(c.startDate)} → {fmtDate(c.endDate)}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </AppShell>
  );
}

function ContractTerms({ contract }: { contract: Contract }) {
  const terms = contract.terms as Record<string, unknown>;
  const bonus = Array.isArray(terms.bonusCriteria) ? (terms.bonusCriteria as { label: string; max: number }[]) : [];
  const entries = Object.entries(terms).filter(([k]) => !SKIP_KEYS.has(k));
  return (
    <section className="mt-6 rounded-xl bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-slate-900">Contrat en cours</h2>
        <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">{contract.type}</span>
      </div>
      <dl className="mt-4 grid gap-x-8 gap-y-2.5 text-sm sm:grid-cols-2">
        {entries.map(([k, v]) => (
          <Row key={k} label={TERMS_LABELS[k] ?? k} value={MONEY_KEYS.has(k) ? fmtMoney(Number(v)) : String(v)} />
        ))}
      </dl>
      {bonus.length > 0 && (
        <div className="mt-5">
          <p className="mb-2 text-sm font-medium text-slate-700">Criteres de prime</p>
          <ul className="space-y-1.5 text-sm">
            {bonus.map((b, i) => (
              <li key={i} className="flex justify-between rounded-lg bg-slate-50 px-3 py-2">
                <span className="text-slate-600">{b.label}</span>
                <span className="font-medium text-slate-800">{fmtMoney(b.max)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right font-medium text-slate-800">{value}</dd>
    </div>
  );
}
