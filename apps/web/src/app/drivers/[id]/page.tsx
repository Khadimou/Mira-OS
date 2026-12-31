'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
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

      <DriverDocuments driverId={driver.id} />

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

type DriverDoc = {
  id: string;
  type: string;
  fileName: string;
  url?: string | null;
  s3Key?: string | null;
  expiryDate?: string | null;
  expiryStatus: 'expired' | 'soon' | 'ok' | 'none';
};
type DocList = { items: DriverDoc[]; count: number; counts: { expired: number; soon: number } };

const DOC_TYPES: Record<string, string> = {
  contract: 'Contrat', license: 'Permis', id_card: 'CNI', medical: 'Visite medicale', other: 'Autre',
};
const DOC_STATUS: Record<string, { label: string; cls: string }> = {
  expired: { label: 'Expire', cls: 'bg-red-100 text-red-700' },
  soon: { label: 'Expire bientot', cls: 'bg-amber-100 text-amber-700' },
  ok: { label: 'A jour', cls: 'bg-green-100 text-green-700' },
  none: { label: 'Sans echeance', cls: 'bg-slate-100 text-slate-500' },
};

function DriverDocuments({ driverId }: { driverId: string }) {
  const [data, setData] = useState<DocList>({ items: [], count: 0, counts: { expired: 0, soon: 0 } });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [storageEnabled, setStorageEnabled] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({ type: 'contract', fileName: '', url: '', expiryDate: '' });

  const load = useCallback(() => {
    apiFetch<DocList>(`/driver-documents?driverId=${driverId}`).then(setData).catch((e) => setError(e.message));
  }, [driverId]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    apiFetch<{ enabled: boolean }>('/driver-documents/storage-status').then((r) => setStorageEnabled(r.enabled)).catch(() => {});
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setSaving(true);
    try {
      const payload: Record<string, unknown> = { driverId, type: form.type, fileName: form.fileName };
      if (file && storageEnabled) {
        const contentType = file.type || 'application/octet-stream';
        const { uploadUrl, s3Key } = await apiFetch<{ uploadUrl: string; s3Key: string }>('/driver-documents/upload-url', {
          method: 'POST',
          body: JSON.stringify({ driverId, fileName: form.fileName || file.name, contentType }),
        });
        const put = await fetch(uploadUrl, { method: 'PUT', body: file, headers: { 'Content-Type': contentType } });
        if (!put.ok) throw new Error(`Echec de l'envoi du fichier (${put.status})`);
        payload.s3Key = s3Key;
      } else if (form.url) {
        payload.url = form.url;
      }
      if (form.expiryDate) payload.expiryDate = new Date(form.expiryDate).toISOString();
      await apiFetch('/driver-documents', { method: 'POST', body: JSON.stringify(payload) });
      setForm({ type: 'contract', fileName: '', url: '', expiryDate: '' });
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
      load();
    } catch (err) { setError((err as Error).message); }
    finally { setSaving(false); }
  }

  async function download(id: string) {
    try {
      const { downloadUrl } = await apiFetch<{ downloadUrl: string }>(`/driver-documents/${id}/download-url`);
      window.open(downloadUrl, '_blank', 'noopener');
    } catch (err) { setError((err as Error).message); }
  }

  async function remove(id: string) {
    if (!confirm('Supprimer ce document ?')) return;
    await apiFetch(`/driver-documents/${id}`, { method: 'DELETE' });
    load();
  }

  return (
    <section className="mt-6 rounded-xl bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-slate-900">Documents du chauffeur</h2>
        <span className="text-xs text-slate-400">{data.count} document(s)</span>
      </div>
      {error && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <form onSubmit={submit} className="mt-4 grid gap-3 rounded-lg bg-slate-50 p-4 md:grid-cols-4">
        <select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
          {Object.entries(DOC_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <input value={form.fileName} onChange={(e) => setForm((f) => ({ ...f, fileName: e.target.value }))}
          placeholder="Nom du fichier" required
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
        <input type="date" value={form.expiryDate} onChange={(e) => setForm((f) => ({ ...f, expiryDate: e.target.value }))}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
        {storageEnabled ? (
          <input ref={fileRef} type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-mira-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-mira-600 hover:file:bg-mira-100" />
        ) : (
          <input value={form.url} onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))}
            placeholder="Lien (optionnel)"
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
        )}
        <div className="md:col-span-4">
          <button type="submit" disabled={saving}
            className="rounded-lg bg-mira-600 px-4 py-2 text-sm font-semibold text-white hover:bg-mira-700 disabled:opacity-50">
            {saving ? 'Ajout...' : 'Ajouter un document'}
          </button>
        </div>
      </form>

      <div className="mt-4 space-y-2">
        {data.items.map((d) => (
          <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-100 px-4 py-3 text-sm">
            <div className="flex items-center gap-3">
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${DOC_STATUS[d.expiryStatus].cls}`}>{DOC_STATUS[d.expiryStatus].label}</span>
              <span className="text-xs text-slate-400">{DOC_TYPES[d.type] ?? d.type}</span>
              <span className="font-medium text-slate-800">{d.fileName}</span>
              {d.expiryDate && <span className="text-xs text-slate-400">exp. {fmtDate(d.expiryDate)}</span>}
            </div>
            <div className="flex items-center gap-2">
              {d.url && <a href={d.url} target="_blank" rel="noreferrer" className="text-xs font-medium text-mira-600 hover:underline">Ouvrir le lien</a>}
              {d.s3Key && <button onClick={() => download(d.id)} className="rounded-lg border border-mira-200 px-3 py-1.5 text-xs font-medium text-mira-600 hover:bg-mira-50">Telecharger</button>}
              <button onClick={() => remove(d.id)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-500 hover:bg-slate-50">Supprimer</button>
            </div>
          </div>
        ))}
        {!data.items.length && <p className="rounded-lg bg-slate-50 p-4 text-center text-sm text-slate-400">Aucun document</p>}
      </div>
    </section>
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
