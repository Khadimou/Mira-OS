'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { Field, TextInput, Select, SubmitButton, FormError } from '@/components/Form';

type Vehicle = { id: string; brand: string; model: string; plate: string };
type Supplier = { id: string; name: string };
type Expense = {
  id: string;
  date: string;
  amount: string;
  category: string;
  description?: string;
  vehicle: { plate: string };
  supplier?: { id: string; name: string } | null;
};
type ListResponse = { items: Expense[]; total: number; count: number };

const CATEGORIES: Record<string, string> = {
  FUEL: 'Carburant', INSURANCE: 'Assurance', MAINTENANCE: 'Entretien', TOLL: 'Péage',
  PARKING: 'Stationnement', TAX: 'Taxe', CLEANING: 'Nettoyage', LEASE: 'Leasing', OTHER: 'Autre',
};

export default function ExpensesPage() {
  const [data, setData] = useState<ListResponse>({ items: [], total: 0, count: 0 });
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [filterVehicle, setFilterVehicle] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [form, setForm] = useState({
    vehicleId: '', date: new Date().toISOString().slice(0, 10), amount: '', category: 'FUEL', supplierId: '', description: '',
  });

  const load = useCallback(() => {
    const params = new URLSearchParams();
    if (filterVehicle) params.set('vehicleId', filterVehicle);
    if (filterCategory) params.set('category', filterCategory);
    const q = params.toString() ? `?${params.toString()}` : '';
    apiFetch<ListResponse>(`/expenses${q}`).then(setData).catch((e) => setError(e.message));
  }, [filterVehicle, filterCategory]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    apiFetch<Vehicle[]>('/vehicles').then((list) => {
      setVehicles(list);
      if (list[0]) setForm((f) => ({ ...f, vehicleId: list[0].id }));
    }).catch(() => {});
    apiFetch<Supplier[]>('/suppliers').then(setSuppliers).catch(() => {});
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setSaving(true);
    try {
      await apiFetch('/expenses', {
        method: 'POST',
        body: JSON.stringify({
          vehicleId: form.vehicleId,
          date: form.date,
          amount: Number(form.amount),
          category: form.category,
          ...(form.supplierId ? { supplierId: form.supplierId } : {}),
          ...(form.description ? { description: form.description } : {}),
        }),
      });
      setForm((f) => ({ ...f, amount: '', description: '' }));
      load();
    } catch (err) { setError((err as Error).message); }
    finally { setSaving(false); }
  }

  async function remove(id: string) {
    if (!confirm('Supprimer cette dépense ?')) return;
    await apiFetch(`/expenses/${id}`, { method: 'DELETE' });
    load();
  }

  return (
    <main className="min-h-screen bg-slate-100 p-8">
      <Link href="/dashboard" className="text-sm text-mira-600">← Dashboard</Link>
      <h1 className="mt-2 text-3xl font-bold text-slate-900">Dépenses</h1>

      {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <form onSubmit={submit} className="mt-6 rounded-xl bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-slate-800">Ajout rapide</h2>
        <FormError message={error} />
        <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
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
          <Field label="Catégorie">
            <Select value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}>
              {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </Field>
          <Field label="Fournisseur">
            <Select value={form.supplierId} onChange={(e) => setForm((f) => ({ ...f, supplierId: e.target.value }))}>
              <option value="">—</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          </Field>
          <Field label="Description">
            <TextInput value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
          </Field>
        </div>
        <div className="mt-4"><SubmitButton loading={saving}>Ajouter</SubmitButton></div>
      </form>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-3">
          <div className="w-48">
            <Select value={filterVehicle} onChange={(e) => setFilterVehicle(e.target.value)}>
              <option value="">Tous les véhicules</option>
              {vehicles.map((v) => <option key={v.id} value={v.id}>{v.plate}</option>)}
            </Select>
          </div>
          <div className="w-48">
            <Select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
              <option value="">Toutes catégories</option>
              {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </div>
        </div>
        <p className="text-sm text-slate-600">Total : <span className="text-lg font-bold text-red-700">{data.total.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</span> ({data.count})</p>
      </div>

      <div className="mt-4 overflow-hidden rounded-xl bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr><th className="p-4">Date</th><th className="p-4">Véhicule</th><th className="p-4">Catégorie</th><th className="p-4">Fournisseur</th><th className="p-4">Description</th><th className="p-4 text-right">Montant</th><th className="p-4"></th></tr>
          </thead>
          <tbody>
            {data.items.map((x) => (
              <tr key={x.id} className="border-t hover:bg-slate-50">
                <td className="p-4">{new Date(x.date).toLocaleDateString('fr-FR')}</td>
                <td className="p-4">{x.vehicle.plate}</td>
                <td className="p-4"><span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600">{CATEGORIES[x.category] ?? x.category}</span></td>
                <td className="p-4">{x.supplier?.name ?? '—'}</td>
                <td className="p-4 text-slate-500">{x.description ?? '—'}</td>
                <td className="p-4 text-right font-medium">{Number(x.amount).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</td>
                <td className="p-4 text-right"><button onClick={() => remove(x.id)} className="text-xs text-red-500 hover:underline">Suppr.</button></td>
              </tr>
            ))}
            {!data.items.length && <tr><td colSpan={7} className="p-8 text-center text-slate-400">Aucune dépense</td></tr>}
          </tbody>
        </table>
      </div>
    </main>
  );
}
