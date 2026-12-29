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
  documents: { id: string; type: string; fileName: string; expiryDate?: string }[];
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
        </Panel>
      </section>
    </AppShell>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl bg-white p-5 shadow-sm"><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold text-slate-900">{value}</p></div>;
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="rounded-xl bg-white p-5 shadow-sm"><h2 className="font-semibold text-slate-900">{title}</h2><p className="mt-3 text-sm text-slate-600">{children}</p></div>;
}
