'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { Field, TextInput, Select, SubmitButton, FormError } from '@/components/Form';

type Vehicle = { id: string; plate: string; brand: string; model: string };
type Order = {
  id: string;
  type: string;
  description: string;
  status: string;
  scheduledAt?: string;
  completedAt?: string;
  mileageAt?: number;
  totalCost?: string;
  notes?: string;
  vehicle: { plate: string; brand: string; model: string };
};
type ListResponse = { items: Order[]; totalCost: number; count: number };

const STATUS_LABELS: Record<string, string> = {
  PLANNED: 'Planifié', IN_PROGRESS: 'En cours', COMPLETED: 'Terminé', CANCELLED: 'Annulé',
};
const STATUS_COLORS: Record<string, string> = {
  PLANNED: 'bg-blue-100 text-blue-700',
  IN_PROGRESS: 'bg-amber-100 text-amber-700',
  COMPLETED: 'bg-green-100 text-green-700',
  CANCELLED: 'bg-slate-100 text-slate-500',
};
const TYPES = ['preventive', 'corrective', 'regulatory'];
const TYPE_LABELS: Record<string, string> = { preventive: 'Préventive', corrective: 'Corrective', regulatory: 'Réglementaire' };

export default function MaintenancePage() {
  const [data, setData] = useState<ListResponse>({ items: [], totalCost: 0, count: 0 });
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterVehicle, setFilterVehicle] = useState('');
  const [form, setForm] = useState({
    vehicleId: '', type: 'preventive', description: '', status: 'PLANNED',
    scheduledAt: '', mileageAt: '', totalCost: '', notes: '',
  });

  const load = useCallback(() => {
    const params = new URLSearchParams();
    if (filterStatus) params.set('status', filterStatus);
    if (filterVehicle) params.set('vehicleId', filterVehicle);
    const q = params.toString() ? `?${params.toString()}` : '';
    apiFetch<ListResponse>(`/maintenance${q}`).then(setData).catch((e) => setError(e.message));
  }, [filterStatus, filterVehicle]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    apiFetch<Vehicle[]>('/vehicles').then((list) => {
      setVehicles(list);
      if (list[0]) setForm((f) => ({ ...f, vehicleId: list[0].id }));
    }).catch(() => {});
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        vehicleId: form.vehicleId, type: form.type, description: form.description, status: form.status,
      };
      if (form.scheduledAt) payload.scheduledAt = new Date(form.scheduledAt).toISOString();
      if (form.mileageAt) payload.mileageAt = Number(form.mileageAt);
      if (form.totalCost) payload.totalCost = Number(form.totalCost);
      if (form.notes) payload.notes = form.notes;
      await apiFetch('/maintenance', { method: 'POST', body: JSON.stringify(payload) });
      setForm((f) => ({ ...f, description: '', scheduledAt: '', mileageAt: '', totalCost: '', notes: '' }));
      load();
    } catch (err) { setError((err as Error).message); }
    finally { setSaving(false); }
  }

  async function markComplete(id: string) {
    await apiFetch(`/maintenance/${id}`, { method: 'PATCH', body: JSON.stringify({ status: 'COMPLETED' }) });
    load();
  }

  async function cancel(id: string) {
    if (!confirm('Annuler cet ordre ?')) return;
    await apiFetch(`/maintenance/${id}`, { method: 'PATCH', body: JSON.stringify({ status: 'CANCELLED' }) });
    load();
  }

  return (
    <main className="min-h-screen bg-slate-100 p-8">
      <Link href="/dashboard" className="text-sm text-mira-600">← Dashboard</Link>
      <h1 className="mt-2 text-3xl font-bold text-slate-900">Maintenance</h1>

      {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <form onSubmit={submit} className="mt-6 rounded-xl bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-slate-800">Nouvel ordre de maintenance</h2>
        <FormError message={error} />
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="Véhicule">
            <Select value={form.vehicleId} onChange={(e) => setForm((f) => ({ ...f, vehicleId: e.target.value }))} required>
              <option value="" disabled>…</option>
              {vehicles.map((v) => <option key={v.id} value={v.id}>{v.plate}</option>)}
            </Select>
          </Field>
          <Field label="Type">
            <Select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}>
              {TYPES.map((t) => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
            </Select>
          </Field>
          <Field label="Statut">
            <Select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>
              {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </Field>
        </div>
        <div className="mt-4">
          <Field label="Description">
            <TextInput value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="Révision 20 000 km…" required />
          </Field>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-4">
          <Field label="Date planifiée">
            <TextInput type="date" value={form.scheduledAt} onChange={(e) => setForm((f) => ({ ...f, scheduledAt: e.target.value }))} />
          </Field>
          <Field label="Km au compteur">
            <TextInput type="number" min={0} value={form.mileageAt} onChange={(e) => setForm((f) => ({ ...f, mileageAt: e.target.value }))} />
          </Field>
          <Field label="Coût total (€)">
            <TextInput type="number" min={0} step="0.01" value={form.totalCost} onChange={(e) => setForm((f) => ({ ...f, totalCost: e.target.value }))} />
          </Field>
          <Field label="Notes">
            <TextInput value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />
          </Field>
        </div>
        <div className="mt-4"><SubmitButton loading={saving}>Créer l'ordre</SubmitButton></div>
      </form>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-3">
          <div className="w-44">
            <Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
              <option value="">Tous les statuts</option>
              {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </div>
          <div className="w-44">
            <Select value={filterVehicle} onChange={(e) => setFilterVehicle(e.target.value)}>
              <option value="">Tous les véhicules</option>
              {vehicles.map((v) => <option key={v.id} value={v.id}>{v.plate}</option>)}
            </Select>
          </div>
        </div>
        <p className="text-sm text-slate-600">
          {data.count} ordre(s) · Coût total :
          <span className="ml-1 font-bold text-slate-800">{data.totalCost.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</span>
        </p>
      </div>

      <div className="mt-4 space-y-3">
        {data.items.map((order) => (
          <div key={order.id} className="rounded-xl bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_COLORS[order.status]}`}>{STATUS_LABELS[order.status]}</span>
                  <span className="text-xs text-slate-400">{TYPE_LABELS[order.type] ?? order.type}</span>
                </div>
                <p className="mt-2 font-medium text-slate-900">{order.description}</p>
                <p className="mt-1 text-sm text-slate-500">{order.vehicle.brand} {order.vehicle.model} · {order.vehicle.plate}</p>
                <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-400">
                  {order.scheduledAt && <div><dt className="inline">Planifié le </dt><dd className="inline font-medium text-slate-600">{new Date(order.scheduledAt).toLocaleDateString('fr-FR')}</dd></div>}
                  {order.completedAt && <div><dt className="inline">Terminé le </dt><dd className="inline font-medium text-slate-600">{new Date(order.completedAt).toLocaleDateString('fr-FR')}</dd></div>}
                  {order.mileageAt && <div><dt className="inline">Km : </dt><dd className="inline font-medium text-slate-600">{order.mileageAt.toLocaleString('fr-FR')}</dd></div>}
                  {order.totalCost && <div><dt className="inline">Coût : </dt><dd className="inline font-medium text-slate-600">{Number(order.totalCost).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</dd></div>}
                  {order.notes && <div><dt className="inline">Notes : </dt><dd className="inline text-slate-500">{order.notes}</dd></div>}
                </dl>
              </div>
              {(order.status === 'PLANNED' || order.status === 'IN_PROGRESS') && (
                <div className="flex gap-2">
                  <button onClick={() => markComplete(order.id)} className="rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700">Terminé ✓</button>
                  <button onClick={() => cancel(order.id)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-500 hover:bg-slate-50">Annuler</button>
                </div>
              )}
            </div>
          </div>
        ))}
        {!data.items.length && !error && (
          <div className="rounded-xl bg-white p-8 text-center text-slate-400 shadow-sm">Aucun ordre de maintenance</div>
        )}
      </div>
    </main>
  );
}
