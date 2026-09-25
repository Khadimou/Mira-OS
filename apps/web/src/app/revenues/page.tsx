'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { Field, TextInput, Select, SubmitButton, FormError } from '@/components/Form';

type Vehicle = { id: string; brand: string; model: string; plate: string };
type Revenue = {
  id: string;
  date: string;
  amount: string;
  type: string;
  platform?: string;
  vehicle: { brand: string; model: string; plate: string };
};
type ListResponse = { items: Revenue[]; total: number; count: number };

export default function RevenuesPage() {
  const [data, setData] = useState<ListResponse>({ items: [], total: 0, count: 0 });
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [filterVehicle, setFilterVehicle] = useState('');
  const [form, setForm] = useState({
    vehicleId: '', date: new Date().toISOString().slice(0, 10), amount: '', type: 'trip', platform: '',
  });

  const load = useCallback(() => {
    const q = filterVehicle ? `?vehicleId=${filterVehicle}` : '';
    apiFetch<ListResponse>(`/revenues${q}`).then(setData).catch((e) => setError(e.message));
  }, [filterVehicle]);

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
      await apiFetch('/revenues', {
        method: 'POST',
        body: JSON.stringify({
          vehicleId: form.vehicleId,
          date: form.date,
          amount: Number(form.amount),
          type: form.type,
          ...(form.platform ? { platform: form.platform } : {}),
        }),
      });
      setForm((f) => ({ ...f, amount: '', platform: '' }));
      load();
    } catch (err) { setError((err as Error).message); }
    finally { setSaving(false); }
  }

  async function remove(id: string) {
    if (!confirm('Supprimer cette recette ?')) return;
    await apiFetch(`/revenues/${id}`, { method: 'DELETE' });
    load();
  }

  return (
    <main className="min-h-screen bg-slate-100 p-8">
      <Link href="/dashboard" className="text-sm text-mira-600">← Dashboard</Link>
      <h1 className="mt-2 text-3xl font-bold text-slate-900">Recettes</h1>

      {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <form onSubmit={submit} className="mt-6 rounded-xl bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-slate-800">Ajout rapide</h2>
        <FormError message={error} />
        <div className="grid gap-4 md:grid-cols-5">
          <Field label="Véhicule">
            <Select value={form.vehicleId} onChange={(e) => setForm((f) => ({ ...f, vehicleId: e.target.value }))} required>
              <option value="" disabled>…</option>
              {vehicles.map((v) => <option key={v.id} value={v.id}>{v.plate}</option>)}
            </Select>
          </Field>
          <Field label="Date">
            <TextInput type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} required />
          </Field>
          <Field label="Montant (€)">
            <TextInput type="number" step="0.01" min="0.01" value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} required />
          </Field>
          <Field label="Type">
            <Select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}>
              <option value="trip">Course</option>
              <option value="rental">Location</option>
              <option value="other">Autre</option>
            </Select>
          </Field>
          <Field label="Plateforme">
            <TextInput value={form.platform} onChange={(e) => setForm((f) => ({ ...f, platform: e.target.value }))} placeholder="uber, bolt…" />
          </Field>
        </div>
        <div className="mt-4"><SubmitButton loading={saving}>Ajouter</SubmitButton></div>
      </form>

      <div className="mt-6 flex items-center justify-between">
        <div className="w-64">
          <Select value={filterVehicle} onChange={(e) => setFilterVehicle(e.target.value)}>
            <option value="">Tous les véhicules</option>
            {vehicles.map((v) => <option key={v.id} value={v.id}>{v.plate}</option>)}
          </Select>
        </div>
        <p className="text-sm text-slate-600">Total : <span className="text-lg font-bold text-green-700">{data.total.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</span> ({data.count})</p>
      </div>

      <div className="mt-4 overflow-hidden rounded-xl bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr><th className="p-4">Date</th><th className="p-4">Véhicule</th><th className="p-4">Type</th><th className="p-4">Plateforme</th><th className="p-4 text-right">Montant</th><th className="p-4"></th></tr>
          </thead>
          <tbody>
            {data.items.map((r) => (
              <tr key={r.id} className="border-t hover:bg-slate-50">
                <td className="p-4">{new Date(r.date).toLocaleDateString('fr-FR')}</td>
                <td className="p-4">{r.vehicle.plate}</td>
                <td className="p-4">{r.type}</td>
                <td className="p-4">{r.platform ?? '—'}</td>
                <td className="p-4 text-right font-medium">{Number(r.amount).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</td>
                <td className="p-4 text-right"><button onClick={() => remove(r.id)} className="text-xs text-red-500 hover:underline">Suppr.</button></td>
              </tr>
            ))}
            {!data.items.length && <tr><td colSpan={6} className="p-8 text-center text-slate-400">Aucune recette</td></tr>}
          </tbody>
        </table>
      </div>
    </main>
  );
}
