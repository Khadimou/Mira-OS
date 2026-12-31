'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { Field, TextInput, Select, SubmitButton, FormError } from '@/components/Form';
import AppShell from '@/components/AppShell';

type Vehicle = { id: string; plate: string; brand: string; model: string };
type Doc = {
  id: string;
  type: string;
  fileName: string;
  url?: string | null;
  s3Key?: string | null;
  expiryDate?: string | null;
  expiryStatus: 'expired' | 'soon' | 'ok' | 'none';
  vehicle: { brand: string; model: string; plate: string };
};
type ListResponse = { items: Doc[]; count: number; counts: { expired: number; soon: number } };

const TYPES: Record<string, string> = {
  insurance: 'Assurance', registration: 'Carte grise', technical_control: 'Visite technique',
  tax: 'Vignette / Taxe', other: 'Autre',
};
const STATUS: Record<string, { label: string; cls: string }> = {
  expired: { label: 'Expire', cls: 'bg-red-100 text-red-700' },
  soon: { label: 'Expire bientot', cls: 'bg-amber-100 text-amber-700' },
  ok: { label: 'A jour', cls: 'bg-green-100 text-green-700' },
  none: { label: 'Sans echeance', cls: 'bg-slate-100 text-slate-500' },
};

export default function DocumentsPage() {
  const [data, setData] = useState<ListResponse>({ items: [], count: 0, counts: { expired: 0, soon: 0 } });
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanMsg, setScanMsg] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [storageEnabled, setStorageEnabled] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({ vehicleId: '', type: 'insurance', fileName: '', url: '', expiryDate: '' });

  const load = useCallback(() => {
    const q = filterStatus ? `?status=${filterStatus}` : '';
    apiFetch<ListResponse>(`/documents${q}`).then(setData).catch((e) => setError(e.message));
  }, [filterStatus]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    apiFetch<Vehicle[]>('/vehicles').then((list) => {
      setVehicles(list);
      if (list[0]) setForm((f) => ({ ...f, vehicleId: list[0].id }));
    }).catch(() => {});
    apiFetch<{ enabled: boolean }>('/documents/storage-status').then((r) => setStorageEnabled(r.enabled)).catch(() => {});
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setSaving(true);
    try {
      const payload: Record<string, unknown> = { vehicleId: form.vehicleId, type: form.type, fileName: form.fileName };
      if (file && storageEnabled) {
        const contentType = file.type || 'application/octet-stream';
        const { uploadUrl, s3Key } = await apiFetch<{ uploadUrl: string; s3Key: string }>('/documents/upload-url', {
          method: 'POST',
          body: JSON.stringify({ vehicleId: form.vehicleId, fileName: form.fileName || file.name, contentType }),
        });
        const put = await fetch(uploadUrl, { method: 'PUT', body: file, headers: { 'Content-Type': contentType } });
        if (!put.ok) throw new Error(`Echec de l\u2019envoi du fichier (${put.status})`);
        payload.s3Key = s3Key;
      } else if (form.url) {
        payload.url = form.url;
      }
      if (form.expiryDate) payload.expiryDate = new Date(form.expiryDate).toISOString();
      await apiFetch('/documents', { method: 'POST', body: JSON.stringify(payload) });
      setForm((f) => ({ ...f, fileName: '', url: '', expiryDate: '' }));
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
      load();
    } catch (err) { setError((err as Error).message); }
    finally { setSaving(false); }
  }

  async function download(id: string) {
    try {
      const { downloadUrl } = await apiFetch<{ downloadUrl: string }>(`/documents/${id}/download-url`);
      window.open(downloadUrl, '_blank', 'noopener');
    } catch (err) { setError((err as Error).message); }
  }

  async function remove(id: string) {
    if (!confirm('Supprimer ce document ?')) return;
    await apiFetch(`/documents/${id}`, { method: 'DELETE' });
    load();
  }

  async function scan() {
    setScanning(true); setScanMsg('');
    try {
      const r = await apiFetch<{ created: number }>('/alerts/scan-documents', { method: 'POST' });
      setScanMsg(`${r.created} alerte(s) generee(s).`);
    } catch (err) { setScanMsg((err as Error).message); }
    finally { setScanning(false); }
  }

  return (
    <AppShell title="Documents" action={<button onClick={scan} disabled={scanning} className="rounded-lg border border-mira-600 px-4 py-2.5 text-sm font-semibold text-mira-600 hover:bg-mira-50 disabled:opacity-50">{scanning ? 'Scan...' : 'Scanner les echeances'}</button>}>
      {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {scanMsg && <p className="mt-4 rounded-lg bg-mira-50 p-3 text-sm text-mira-700">{scanMsg}</p>}

      <form onSubmit={submit} className="mt-6 rounded-xl bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-slate-800">Nouveau document</h2>
        <FormError message={error} />
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="Vehicule">
            <Select value={form.vehicleId} onChange={(e) => setForm((f) => ({ ...f, vehicleId: e.target.value }))} required>
              <option value="" disabled>...</option>
              {vehicles.map((v) => <option key={v.id} value={v.id}>{v.plate}</option>)}
            </Select>
          </Field>
          <Field label="Type">
            <Select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}>
              {Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </Field>
          <Field label="Date d\u2019expiration">
            <TextInput type="date" value={form.expiryDate} onChange={(e) => setForm((f) => ({ ...f, expiryDate: e.target.value }))} />
          </Field>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Field label="Nom du fichier">
            <TextInput value={form.fileName} onChange={(e) => setForm((f) => ({ ...f, fileName: e.target.value }))} placeholder="assurance-2027.pdf" required />
          </Field>
          {storageEnabled ? (
            <Field label="Fichier" hint="televerse vers le stockage securise (S3)">
              <input ref={fileRef} type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-mira-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-mira-600 hover:file:bg-mira-100" />
            </Field>
          ) : (
            <Field label="Lien (Drive, etc.)" hint="optionnel, en attendant le stockage S3">
              <TextInput value={form.url} onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))} placeholder="https://..." />
            </Field>
          )}
        </div>
        <div className="mt-4"><SubmitButton loading={saving}>Ajouter</SubmitButton></div>
      </form>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="w-48">
          <Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="">Tous les statuts</option>
            <option value="expired">Expires</option>
            <option value="soon">Expirent bientot</option>
            <option value="ok">A jour</option>
          </Select>
        </div>
        <p className="text-sm text-slate-600">
          {data.count} document(s)
          {data.counts.expired > 0 && <span className="ml-2 font-bold text-red-600">{data.counts.expired} expire(s)</span>}
          {data.counts.soon > 0 && <span className="ml-2 font-bold text-amber-600">{data.counts.soon} bientot</span>}
        </p>
      </div>

      <div className="mt-4 space-y-3">
        {data.items.map((d) => (
          <div key={d.id} className="rounded-xl bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS[d.expiryStatus].cls}`}>{STATUS[d.expiryStatus].label}</span>
                  <span className="text-xs text-slate-400">{TYPES[d.type] ?? d.type}</span>
                </div>
                <p className="mt-2 font-medium text-slate-900">{d.fileName}</p>
                <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-400">
                  <div><dt className="inline">Vehicule : </dt><dd className="inline font-medium text-slate-600">{d.vehicle.plate}</dd></div>
                  {d.expiryDate && <div><dt className="inline">Expire le </dt><dd className="inline font-medium text-slate-600">{new Date(d.expiryDate).toLocaleDateString('fr-FR')}</dd></div>}
                  {d.url && <div><a href={d.url} target="_blank" rel="noreferrer" className="font-medium text-mira-600 hover:underline">Ouvrir le lien</a></div>}
                </dl>
              </div>
              <div className="flex items-center gap-2">
                {d.s3Key && <button onClick={() => download(d.id)} className="rounded-lg border border-mira-200 px-3 py-1.5 text-xs font-medium text-mira-600 hover:bg-mira-50">Telecharger</button>}
                <button onClick={() => remove(d.id)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-500 hover:bg-slate-50">Supprimer</button>
              </div>
            </div>
          </div>
        ))}
        {!data.items.length && !error && (
          <div className="rounded-xl bg-white p-8 text-center text-slate-400 shadow-sm">Aucun document</div>
        )}
      </div>
    </AppShell>
  );
}
