'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { Field, TextInput, Select, SubmitButton, FormError } from '@/components/Form';
import AppShell from '@/components/AppShell';

type Alert = {
  id: string;
  type: string;
  message: string;
  severity: string;
  acknowledgedAt?: string | null;
  createdAt: string;
  tracker?: { vehicle: { brand: string; model: string; plate: string } } | null;
  vehicle?: { brand: string; model: string; plate: string } | null;
};
type ListResponse = { items: Alert[]; count: number; openCount: number };

const SEVERITY_LABELS: Record<string, string> = { INFO: 'Info', WARNING: 'Avertissement', CRITICAL: 'Critique' };
const SEVERITY_COLORS: Record<string, string> = {
  INFO: 'bg-blue-100 text-blue-700',
  WARNING: 'bg-amber-100 text-amber-700',
  CRITICAL: 'bg-red-100 text-red-700',
};
const TYPES: Record<string, string> = {
  overspeed: 'Excès de vitesse', disconnect: 'Déconnexion', geofence_exit: 'Sortie de zone',
  maintenance_due: 'Maintenance à prévoir', doc_expiry: 'Document expirant', other: 'Autre',
};

export default function AlertsPage() {
  const [data, setData] = useState<ListResponse>({ items: [], count: 0, openCount: 0 });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [filterSeverity, setFilterSeverity] = useState('');
  const [filterAck, setFilterAck] = useState('false');
  const [form, setForm] = useState({ type: 'maintenance_due', message: '', severity: 'WARNING' });

  const load = useCallback(() => {
    const params = new URLSearchParams();
    if (filterSeverity) params.set('severity', filterSeverity);
    if (filterAck) params.set('acknowledged', filterAck);
    const q = params.toString() ? `?${params.toString()}` : '';
    apiFetch<ListResponse>(`/alerts${q}`).then(setData).catch((e) => setError(e.message));
  }, [filterSeverity, filterAck]);

  useEffect(() => { load(); }, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setSaving(true);
    try {
      await apiFetch('/alerts', { method: 'POST', body: JSON.stringify(form) });
      setForm((f) => ({ ...f, message: '' }));
      load();
    } catch (err) { setError((err as Error).message); }
    finally { setSaving(false); }
  }

  async function acknowledge(id: string) {
    await apiFetch(`/alerts/${id}/acknowledge`, { method: 'PATCH' });
    load();
  }

  async function scanDocuments() {
    setScanning(true);
    try {
      await apiFetch('/alerts/scan-documents', { method: 'POST' });
      load();
    } catch (err) { setError((err as Error).message); }
    finally { setScanning(false); }
  }

  return (
    <AppShell title="Alertes" action={<div className="flex items-center gap-3"><button onClick={scanDocuments} disabled={scanning} className="rounded-lg border border-mira-600 px-4 py-2 text-sm font-semibold text-mira-600 hover:bg-mira-50 disabled:opacity-50">{scanning ? 'Scan...' : 'Scanner les echeances'}</button><span className="rounded-full bg-red-100 px-4 py-2 text-sm font-semibold text-red-700">{data.openCount} ouverte(s)</span></div>}>

      {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <form onSubmit={submit} className="mt-6 rounded-xl bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-slate-800">Nouvelle alerte manuelle</h2>
        <FormError message={error} />
        <div className="grid gap-4 md:grid-cols-4">
          <Field label="Type">
            <Select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}>
              {Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </Field>
          <Field label="Gravité">
            <Select value={form.severity} onChange={(e) => setForm((f) => ({ ...f, severity: e.target.value }))}>
              {Object.entries(SEVERITY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </Field>
          <div className="md:col-span-2">
            <Field label="Message">
              <TextInput value={form.message} onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))} required />
            </Field>
          </div>
        </div>
        <div className="mt-4"><SubmitButton loading={saving}>Créer l'alerte</SubmitButton></div>
      </form>

      <div className="mt-6 flex gap-3">
        <div className="w-48">
          <Select value={filterAck} onChange={(e) => setFilterAck(e.target.value)}>
            <option value="false">Non acquittées</option>
            <option value="true">Acquittées</option>
            <option value="">Toutes</option>
          </Select>
        </div>
        <div className="w-48">
          <Select value={filterSeverity} onChange={(e) => setFilterSeverity(e.target.value)}>
            <option value="">Toutes gravités</option>
            {Object.entries(SEVERITY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {data.items.map((a) => (
          <div key={a.id} className={`rounded-xl bg-white p-5 shadow-sm ${a.acknowledgedAt ? 'opacity-60' : ''}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${SEVERITY_COLORS[a.severity]}`}>{SEVERITY_LABELS[a.severity]}</span>
                  <span className="text-xs text-slate-400">{TYPES[a.type] ?? a.type}</span>
                  {a.acknowledgedAt && <span className="text-xs text-green-600">✓ acquittée</span>}
                </div>
                <p className="mt-2 font-medium text-slate-900">{a.message}</p>
                <p className="mt-1 text-xs text-slate-400">
                  {a.vehicle?.plate ? `${a.vehicle.plate} · ` : a.tracker?.vehicle ? `${a.tracker.vehicle.plate} · ` : ''}{new Date(a.createdAt).toLocaleString('fr-FR')}
                </p>
              </div>
              {!a.acknowledgedAt && (
                <button onClick={() => acknowledge(a.id)} className="rounded-lg bg-mira-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-mira-700">Acquitter</button>
              )}
            </div>
          </div>
        ))}
        {!data.items.length && !error && (
          <div className="rounded-xl bg-white p-8 text-center text-slate-400 shadow-sm">Aucune alerte</div>
        )}
      </div>
    </AppShell>
  );
}
