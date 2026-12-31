'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { Field, TextInput, Select, SubmitButton, FormError } from '@/components/Form';
import AppShell from '@/components/AppShell';

type Vehicle = { id: string; plate: string; brand: string; model: string };
type Company = { id: string; name: string };
type Equipment = {
  id: string;
  name: string;
  category: string;
  serialNumber?: string;
  acquisitionDate?: string;
  acquisitionCost?: string;
  status: string;
  notes?: string;
  assignedVehicle?: { plate: string; brand: string; model: string } | null;
};
type ListResponse = { items: Equipment[]; totalCost: number; count: number };

const STATUS_LABELS: Record<string, string> = {
  IN_SERVICE: 'En service', ASSIGNED: 'Affecte', IN_REPAIR: 'En reparation', RETIRED: 'Reforme',
};
const STATUS_COLORS: Record<string, string> = {
  IN_SERVICE: 'bg-green-100 text-green-700',
  ASSIGNED: 'bg-blue-100 text-blue-700',
  IN_REPAIR: 'bg-amber-100 text-amber-700',
  RETIRED: 'bg-slate-100 text-slate-500',
};
const CATEGORIES: Record<string, string> = {
  phone: 'Telephone', keys: 'Cles', computer: 'Informatique', gps: 'GPS', tool: 'Outillage', other: 'Autre',
};

export default function EquipmentPage() {
  const [data, setData] = useState<ListResponse>({ items: [], totalCost: 0, count: 0 });
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [companyId, setCompanyId] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [filterStatus, setFilterStatus] = useState('');
  const [form, setForm] = useState({
    name: '', category: 'phone', serialNumber: '', acquisitionDate: '',
    acquisitionCost: '', status: 'IN_SERVICE', assignedVehicleId: '', notes: '',
  });

  const load = useCallback(() => {
    const q = filterStatus ? `?status=${filterStatus}` : '';
    apiFetch<ListResponse>(`/equipment${q}`).then(setData).catch((e) => setError(e.message));
  }, [filterStatus]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    apiFetch<Vehicle[]>('/vehicles').then(setVehicles).catch(() => {});
    apiFetch<Company[]>('/companies').then((list) => { if (list[0]) setCompanyId(list[0].id); }).catch(() => {});
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setSaving(true);
    try {
      if (!companyId) throw new Error('Societe non resolue');
      const payload: Record<string, unknown> = {
        companyId, name: form.name, category: form.category, status: form.status,
      };
      if (form.serialNumber) payload.serialNumber = form.serialNumber;
      if (form.acquisitionDate) payload.acquisitionDate = new Date(form.acquisitionDate).toISOString();
      if (form.acquisitionCost) payload.acquisitionCost = Number(form.acquisitionCost);
      if (form.assignedVehicleId) payload.assignedVehicleId = form.assignedVehicleId;
      if (form.notes) payload.notes = form.notes;
      await apiFetch('/equipment', { method: 'POST', body: JSON.stringify(payload) });
      setForm((f) => ({ ...f, name: '', serialNumber: '', acquisitionDate: '', acquisitionCost: '', assignedVehicleId: '', notes: '' }));
      load();
    } catch (err) { setError((err as Error).message); }
    finally { setSaving(false); }
  }

  async function remove(id: string) {
    if (!confirm('Supprimer cet equipement ?')) return;
    await apiFetch(`/equipment/${id}`, { method: 'DELETE' });
    load();
  }

  return (
    <AppShell title="Equipements">
      {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <form onSubmit={submit} className="mt-6 rounded-xl bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-slate-800">Nouvel equipement</h2>
        <FormError message={error} />
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="Nom">
            <TextInput value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Telephone TECNO Spark 40" required />
          </Field>
          <Field label="Categorie">
            <Select value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}>
              {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </Field>
          <Field label="Statut">
            <Select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>
              {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </Field>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-4">
          <Field label="N° de serie">
            <TextInput value={form.serialNumber} onChange={(e) => setForm((f) => ({ ...f, serialNumber: e.target.value }))} />
          </Field>
          <Field label="Date d'acquisition">
            <TextInput type="date" value={form.acquisitionDate} onChange={(e) => setForm((f) => ({ ...f, acquisitionDate: e.target.value }))} />
          </Field>
          <Field label="Cout (FCFA)">
            <TextInput type="number" min={0} step="0.01" value={form.acquisitionCost} onChange={(e) => setForm((f) => ({ ...f, acquisitionCost: e.target.value }))} />
          </Field>
          <Field label="Vehicule affecte">
            <Select value={form.assignedVehicleId} onChange={(e) => setForm((f) => ({ ...f, assignedVehicleId: e.target.value }))}>
              <option value="">Aucun</option>
              {vehicles.map((v) => <option key={v.id} value={v.id}>{v.plate}</option>)}
            </Select>
          </Field>
        </div>
        <div className="mt-4">
          <Field label="Notes">
            <TextInput value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />
          </Field>
        </div>
        <div className="mt-4"><SubmitButton loading={saving}>Ajouter</SubmitButton></div>
      </form>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="w-44">
          <Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="">Tous les statuts</option>
            {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
        </div>
        <p className="text-sm text-slate-600">
          {data.count} equipement(s) · Valeur totale :
          <span className="ml-1 font-bold text-slate-800">{`${Math.round(data.totalCost).toLocaleString('fr-FR')} FCFA`}</span>
        </p>
      </div>

      <div className="mt-4 space-y-3">
        {data.items.map((item) => (
          <div key={item.id} className="rounded-xl bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_COLORS[item.status]}`}>{STATUS_LABELS[item.status]}</span>
                  <span className="text-xs text-slate-400">{CATEGORIES[item.category] ?? item.category}</span>
                </div>
                <p className="mt-2 font-medium text-slate-900">{item.name}</p>
                <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-400">
                  {item.serialNumber && <div><dt className="inline">N° serie : </dt><dd className="inline font-medium text-slate-600">{item.serialNumber}</dd></div>}
                  {item.acquisitionDate && <div><dt className="inline">Acquis le </dt><dd className="inline font-medium text-slate-600">{new Date(item.acquisitionDate).toLocaleDateString('fr-FR')}</dd></div>}
                  {item.acquisitionCost && <div><dt className="inline">Cout : </dt><dd className="inline font-medium text-slate-600">{`${Math.round(Number(item.acquisitionCost)).toLocaleString('fr-FR')} FCFA`}</dd></div>}
                  {item.assignedVehicle && <div><dt className="inline">Vehicule : </dt><dd className="inline font-medium text-slate-600">{item.assignedVehicle.plate}</dd></div>}
                  {item.notes && <div><dt className="inline">Notes : </dt><dd className="inline text-slate-500">{item.notes}</dd></div>}
                </dl>
              </div>
              <button onClick={() => remove(item.id)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-500 hover:bg-slate-50">Supprimer</button>
            </div>
          </div>
        ))}
        {!data.items.length && !error && (
          <div className="rounded-xl bg-white p-8 text-center text-slate-400 shadow-sm">Aucun equipement</div>
        )}
      </div>
    </AppShell>
  );
}
