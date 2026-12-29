'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { money, currentMonth } from '@/lib/format';
import { Field, TextInput, Select, SubmitButton, FormError } from '@/components/Form';

type Vehicle = { id: string; brand: string; model: string; plate: string };
type Config = { currency: string; commissionRate: number };
type DailyLog = {
  id: string;
  date: string;
  grossRevenue: number;
  fuel: number;
  otherExpenses: number;
  commissionRate: number;
  commissionAmount: number;
  revenueAfterCommission: number;
  marginBeforeFixed: number;
  kmStart: number | null;
  kmEnd: number | null;
  kmDriven: number | null;
  rides: number | null;
  amountReceived: number | null;
  discrepancy: number | null;
  notes: string | null;
};

const emptyForm = {
  date: new Date().toISOString().slice(0, 10),
  grossRevenue: '',
  fuel: '',
  otherExpenses: '',
  commissionRate: '',
  kmStart: '',
  kmEnd: '',
  rides: '',
  amountReceived: '',
  notes: '',
};

export default function JournalPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [vehicleId, setVehicleId] = useState('');
  const [month, setMonth] = useState(currentMonth());
  const [logs, setLogs] = useState<DailyLog[]>([]);
  const [cfg, setCfg] = useState<Config>({ currency: 'FCFA', commissionRate: 0.18 });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const cur = cfg.currency;

  const load = useCallback(() => {
    if (!vehicleId) return;
    apiFetch<DailyLog[]>(`/journal?vehicleId=${vehicleId}&month=${month}`)
      .then(setLogs)
      .catch((e) => setError(e.message));
  }, [vehicleId, month]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    apiFetch<Config>('/settings/config').then(setCfg).catch(() => {});
    apiFetch<Vehicle[]>('/vehicles').then((list) => {
      setVehicles(list);
      if (list[0]) setVehicleId(list[0].id);
    }).catch((e) => setError(e.message));
  }, []);

  function resetForm() {
    setEditingId(null);
    setForm({ ...emptyForm, date: new Date().toISOString().slice(0, 10) });
  }

  function editRow(l: DailyLog) {
    setEditingId(l.id);
    setForm({
      date: l.date.slice(0, 10),
      grossRevenue: String(l.grossRevenue),
      fuel: l.fuel ? String(l.fuel) : '',
      otherExpenses: l.otherExpenses ? String(l.otherExpenses) : '',
      commissionRate: l.commissionRate != null ? String(l.commissionRate) : '',
      kmStart: l.kmStart != null ? String(l.kmStart) : '',
      kmEnd: l.kmEnd != null ? String(l.kmEnd) : '',
      rides: l.rides != null ? String(l.rides) : '',
      amountReceived: l.amountReceived != null ? String(l.amountReceived) : '',
      notes: l.notes ?? '',
    });
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setSaving(true);
    const num = (s: string) => (s === '' ? undefined : Number(s));
    const body: Record<string, unknown> = {
      vehicleId,
      date: form.date,
      grossRevenue: Number(form.grossRevenue),
      fuel: num(form.fuel),
      otherExpenses: num(form.otherExpenses),
      commissionRate: num(form.commissionRate),
      kmStart: num(form.kmStart),
      kmEnd: num(form.kmEnd),
      rides: num(form.rides),
      amountReceived: num(form.amountReceived),
      notes: form.notes || undefined,
    };
    Object.keys(body).forEach((k) => body[k] === undefined && delete body[k]);
    try {
      if (editingId) {
        await apiFetch(`/journal/${editingId}`, { method: 'PATCH', body: JSON.stringify(body) });
      } else {
        await apiFetch('/journal', { method: 'POST', body: JSON.stringify(body) });
      }
      resetForm();
      load();
    } catch (err) { setError((err as Error).message); }
    finally { setSaving(false); }
  }

  async function remove(id: string) {
    if (!confirm('Supprimer cette journee ?')) return;
    await apiFetch(`/journal/${id}`, { method: 'DELETE' });
    if (editingId === id) resetForm();
    load();
  }

  const totals = logs.reduce(
    (a, l) => ({
      caBrut: a.caBrut + l.grossRevenue,
      commission: a.commission + l.commissionAmount,
      caApres: a.caApres + l.revenueAfterCommission,
      carburant: a.carburant + l.fuel,
      autres: a.autres + l.otherExpenses,
      marge: a.marge + l.marginBeforeFixed,
      km: a.km + (l.kmDriven || 0),
      courses: a.courses + (l.rides || 0),
      versements: a.versements + (l.amountReceived || 0),
    }),
    { caBrut: 0, commission: 0, caApres: 0, carburant: 0, autres: 0, marge: 0, km: 0, courses: 0, versements: 0 },
  );

  return (
    <main className="min-h-screen bg-slate-100 p-8">
      <Link href="/dashboard" className="text-sm text-mira-600">&larr; Dashboard</Link>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold text-slate-900">Journal quotidien</h1>
        <Link href={`/journal/synthese?vehicleId=${vehicleId}&month=${month}`} className="rounded-lg bg-mira-600 px-4 py-2 text-sm font-semibold text-white hover:bg-mira-700">Synthese mensuelle &rarr;</Link>
      </div>

      {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="mt-6 flex flex-wrap gap-4">
        <div className="w-56">
          <Field label="Vehicule">
            <Select value={vehicleId} onChange={(e) => setVehicleId(e.target.value)}>
              {vehicles.map((v) => <option key={v.id} value={v.id}>{v.plate} - {v.brand} {v.model}</option>)}
            </Select>
          </Field>
        </div>
        <div className="w-44">
          <Field label="Mois">
            <TextInput type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
          </Field>
        </div>
      </div>

      <form onSubmit={submit} className="mt-4 rounded-xl bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-800">{editingId ? 'Modifier la journee' : 'Ajouter une journee'}</h2>
          {editingId && <button type="button" onClick={resetForm} className="text-xs text-slate-500 hover:underline">Annuler la modification</button>}
        </div>
        <FormError message={error} />
        <div className="grid gap-4 md:grid-cols-4">
          <Field label="Date"><TextInput type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} required disabled={!!editingId} /></Field>
          <Field label={`CA brut (${cur})`}><TextInput type="number" step="1" min="0" value={form.grossRevenue} onChange={(e) => setForm((f) => ({ ...f, grossRevenue: e.target.value }))} required /></Field>
          <Field label={`Carburant (${cur})`}><TextInput type="number" step="1" min="0" value={form.fuel} onChange={(e) => setForm((f) => ({ ...f, fuel: e.target.value }))} /></Field>
          <Field label={`Autres depenses (${cur})`}><TextInput type="number" step="1" min="0" value={form.otherExpenses} onChange={(e) => setForm((f) => ({ ...f, otherExpenses: e.target.value }))} /></Field>
          <Field label="Taux commission" hint={`Defaut ${(cfg.commissionRate * 100).toFixed(0)}% - laisser vide`}><TextInput type="number" step="0.01" min="0" max="1" value={form.commissionRate} onChange={(e) => setForm((f) => ({ ...f, commissionRate: e.target.value }))} placeholder={String(cfg.commissionRate)} /></Field>
          <Field label="Km depart"><TextInput type="number" step="1" min="0" value={form.kmStart} onChange={(e) => setForm((f) => ({ ...f, kmStart: e.target.value }))} /></Field>
          <Field label="Km arrivee"><TextInput type="number" step="1" min="0" value={form.kmEnd} onChange={(e) => setForm((f) => ({ ...f, kmEnd: e.target.value }))} /></Field>
          <Field label="Courses"><TextInput type="number" step="1" min="0" value={form.rides} onChange={(e) => setForm((f) => ({ ...f, rides: e.target.value }))} /></Field>
          <Field label={`Versement recu (${cur})`}><TextInput type="number" step="1" min="0" value={form.amountReceived} onChange={(e) => setForm((f) => ({ ...f, amountReceived: e.target.value }))} /></Field>
          <div className="md:col-span-3"><Field label="Notes / incidents"><TextInput value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} /></Field></div>
        </div>
        <div className="mt-4"><SubmitButton loading={saving}>{editingId ? 'Enregistrer' : 'Ajouter'}</SubmitButton></div>
      </form>

      <div className="mt-6 overflow-x-auto rounded-xl bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-3">Date</th>
              <th className="p-3 text-right">CA brut</th>
              <th className="p-3 text-right">Commission</th>
              <th className="p-3 text-right">CA net</th>
              <th className="p-3 text-right">Carburant</th>
              <th className="p-3 text-right">Autres</th>
              <th className="p-3 text-right">Marge</th>
              <th className="p-3 text-right">Km</th>
              <th className="p-3 text-right">Courses</th>
              <th className="p-3 text-right">Versement</th>
              <th className="p-3 text-right">Ecart</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id} className="border-t hover:bg-slate-50">
                <td className="p-3 whitespace-nowrap">{new Date(l.date).toLocaleDateString('fr-FR')}</td>
                <td className="p-3 text-right">{money(l.grossRevenue, cur)}</td>
                <td className="p-3 text-right text-slate-500">{money(l.commissionAmount, cur)}</td>
                <td className="p-3 text-right">{money(l.revenueAfterCommission, cur)}</td>
                <td className="p-3 text-right text-red-600">{money(l.fuel, cur)}</td>
                <td className="p-3 text-right text-red-600">{money(l.otherExpenses, cur)}</td>
                <td className={`p-3 text-right font-semibold ${l.marginBeforeFixed < 0 ? 'text-red-600' : 'text-green-700'}`}>{money(l.marginBeforeFixed, cur)}</td>
                <td className="p-3 text-right">{l.kmDriven ?? '—'}</td>
                <td className="p-3 text-right">{l.rides ?? '—'}</td>
                <td className="p-3 text-right">{l.amountReceived != null ? money(l.amountReceived, cur) : '—'}</td>
                <td className={`p-3 text-right ${l.discrepancy != null && l.discrepancy !== 0 ? 'font-semibold text-amber-600' : 'text-slate-400'}`}>{l.discrepancy != null ? money(l.discrepancy, cur) : '—'}</td>
                <td className="p-3 text-right whitespace-nowrap">
                  <button onClick={() => editRow(l)} className="text-xs text-mira-600 hover:underline">Modif.</button>
                  <button onClick={() => remove(l.id)} className="ml-3 text-xs text-red-500 hover:underline">Suppr.</button>
                </td>
              </tr>
            ))}
            {!logs.length && <tr><td colSpan={12} className="p-8 text-center text-slate-400">Aucune journee pour ce mois</td></tr>}
          </tbody>
          {logs.length > 0 && (
            <tfoot className="border-t-2 bg-slate-50 font-semibold text-slate-800">
              <tr>
                <td className="p-3">Total ({logs.length}j)</td>
                <td className="p-3 text-right">{money(totals.caBrut, cur)}</td>
                <td className="p-3 text-right">{money(totals.commission, cur)}</td>
                <td className="p-3 text-right">{money(totals.caApres, cur)}</td>
                <td className="p-3 text-right">{money(totals.carburant, cur)}</td>
                <td className="p-3 text-right">{money(totals.autres, cur)}</td>
                <td className={`p-3 text-right ${totals.marge < 0 ? 'text-red-600' : 'text-green-700'}`}>{money(totals.marge, cur)}</td>
                <td className="p-3 text-right">{totals.km}</td>
                <td className="p-3 text-right">{totals.courses}</td>
                <td className="p-3 text-right">{money(totals.versements, cur)}</td>
                <td className="p-3"></td>
                <td className="p-3"></td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </main>
  );
}
