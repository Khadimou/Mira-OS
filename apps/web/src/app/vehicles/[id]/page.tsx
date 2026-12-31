'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import AppShell from '@/components/AppShell';

type Vehicle = {
  id: string;
  brand: string;
  model: string;
  year: number;
  plate: string;
  vin: string;
  mileage: number;
  status: string;
  documents: { id: string; type: string; fileName: string; expiryDate?: string; url?: string }[];
  trackers: { id: string; provider: string; deviceId: string; status: string; lastSeenAt?: string }[];
  driverContracts: { id: string; isActive: boolean; driver: { user: { firstName: string; lastName: string; email: string } } }[];
};

type Economics = { revenue: number; expense: number; margin: number; revenuePerKm: number | null; costPerKm: number | null };

export default function VehicleDetailPage({ params }: { params: { id: string } }) {
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [economics, setEconomics] = useState<Economics | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      apiFetch<Vehicle>(`/vehicles/${params.id}`),
      apiFetch<Economics>(`/vehicles/${params.id}/economics`),
    ])
      .then(([v, e]) => { setVehicle(v); setEconomics(e); })
      .catch((err) => setError(err.message));
  }, [params.id]);

  if (error) return <main className="p-8 text-red-700">{error}</main>;
  if (!vehicle) return <main className="p-8">Chargement...</main>;

  const activeDriver = vehicle.driverContracts.find((contract) => contract.isActive)?.driver.user;

  return (
    <AppShell title="Fiche vehicule">
      <Link href="/vehicles" className="mb-5 inline-block text-sm font-medium text-mira-600 hover:text-mira-700">← Vehicules</Link>
      <div className="mt-4 rounded-xl bg-white p-6 shadow-sm">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">{vehicle.brand} {vehicle.model}</h1>
            <p className="mt-2 text-slate-500">{vehicle.plate} · {vehicle.vin}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-green-100 px-3 py-1 text-sm font-semibold text-green-700">{vehicle.status}</span>
            <Link href={`/vehicles/${vehicle.id}/edit`} className="rounded-lg border border-mira-600 px-4 py-2 text-sm font-semibold text-mira-600 hover:bg-mira-50">Modifier</Link>
          </div>
        </div>
      </div>

      <section className="mt-6 grid gap-4 md:grid-cols-4">
        <Kpi label="Kilométrage" value={`${vehicle.mileage.toLocaleString('fr-FR')} km`} />
        <Kpi label="CA" value={`${Math.round(economics?.revenue ?? 0).toLocaleString('fr-FR')} FCFA`} />
        <Kpi label="Dépenses" value={`${Math.round(economics?.expense ?? 0).toLocaleString('fr-FR')} FCFA`} />
        <Kpi label="Marge" value={`${Math.round(economics?.margin ?? 0).toLocaleString('fr-FR')} FCFA`} />
      </section>

      <section className="mt-6 grid gap-6 md:grid-cols-3">
        <Panel title="Chauffeur actif">
          {activeDriver ? `${activeDriver.firstName} ${activeDriver.lastName}` : 'Aucun chauffeur actif'}
        </Panel>
        <Panel title="Trackers GPS">
          {vehicle.trackers.length ? vehicle.trackers.map((t) => `${t.provider} · ${t.deviceId}`).join(', ') : 'Aucun tracker'}
        </Panel>
        <Panel title="Documents">
          {vehicle.documents.length ? `${vehicle.documents.length} document(s)` : 'Aucun document'}
          <Link href="/documents" className="mt-2 block text-xs font-medium text-mira-600 hover:underline">Gerer les documents →</Link>
        </Panel>
      </section>

      {vehicle.documents.length > 0 && (
        <section className="mt-6 rounded-xl bg-white p-6 shadow-sm">
          <h2 className="font-semibold text-slate-900">Documents & echeances</h2>
          <div className="mt-4 space-y-2">
            {vehicle.documents.map((d) => {
              const status = docStatus(d.expiryDate);
              return (
                <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 px-4 py-2.5 text-sm">
                  <div className="flex items-center gap-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${status.cls}`}>{status.label}</span>
                    <span className="font-medium text-slate-700">{DOC_TYPES[d.type] ?? d.type}</span>
                    <span className="text-slate-400">{d.fileName}</span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-slate-400">
                    {d.expiryDate && <span>Expire le {new Date(d.expiryDate).toLocaleDateString('fr-FR')}</span>}
                    {d.url && <a href={d.url} target="_blank" rel="noreferrer" className="font-medium text-mira-600 hover:underline">Ouvrir</a>}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </AppShell>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl bg-white p-5 shadow-sm"><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold text-slate-900">{value}</p></div>;
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="rounded-xl bg-white p-5 shadow-sm"><h2 className="font-semibold text-slate-900">{title}</h2><p className="mt-3 text-sm text-slate-600">{children}</p></div>;
}

const DOC_TYPES: Record<string, string> = {
  insurance: 'Assurance', registration: 'Carte grise', technical_control: 'Visite technique', tax: 'Vignette / Taxe', other: 'Autre',
};
function docStatus(expiryDate?: string): { label: string; cls: string } {
  if (!expiryDate) return { label: 'Sans echeance', cls: 'bg-slate-100 text-slate-500' };
  const exp = new Date(expiryDate);
  const now = new Date();
  const soon = new Date(); soon.setDate(soon.getDate() + 30);
  if (exp < now) return { label: 'Expire', cls: 'bg-red-100 text-red-700' };
  if (exp <= soon) return { label: 'Expire bientot', cls: 'bg-amber-100 text-amber-700' };
  return { label: 'A jour', cls: 'bg-green-100 text-green-700' };
}
