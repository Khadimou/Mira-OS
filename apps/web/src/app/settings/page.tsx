'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { Field, TextInput, SubmitButton, FormError } from '@/components/Form';
import AppShell from '@/components/AppShell';

type Config = {
  currency: string;
  commissionRate: number;
  driverSalary: number;
  driverBonus: number;
  vehicleReserve: number;
  otherFixedCharges: number;
};

type Company = {
  id: string;
  name: string;
  commercialName?: string | null;
  legalForm?: string | null;
  rccm?: string | null;
  ninea?: string | null;
  capital?: string | number | null;
  president?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  country?: string | null;
  currency?: string | null;
};

export default function SettingsPage() {
  const [form, setForm] = useState<Config | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const [company, setCompany] = useState<Company | null>(null);
  const [cError, setCError] = useState('');
  const [cSaving, setCSaving] = useState(false);
  const [cSaved, setCSaved] = useState(false);

  useEffect(() => {
    apiFetch<Config>('/settings/config').then(setForm).catch((e) => setError(e.message));
    apiFetch<Company[]>('/companies')
      .then((list) => { if (list[0]) setCompany(list[0]); })
      .catch((e) => setCError(e.message));
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setError(''); setSaving(true); setSaved(false);
    try {
      await apiFetch('/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          currency: form.currency,
          commissionRate: form.commissionRate,
          driverSalary: form.driverSalary,
          driverBonus: form.driverBonus,
          vehicleReserve: form.vehicleReserve,
          otherFixedCharges: form.otherFixedCharges,
        }),
      });
      setSaved(true);
    } catch (err) { setError((err as Error).message); }
    finally { setSaving(false); }
  }

  async function submitCompany(e: React.FormEvent) {
    e.preventDefault();
    if (!company) return;
    setCError(''); setCSaving(true); setCSaved(false);
    try {
      await apiFetch(`/companies/${company.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: company.name,
          commercialName: company.commercialName || null,
          legalForm: company.legalForm || null,
          rccm: company.rccm || null,
          ninea: company.ninea || null,
          capital: company.capital === '' || company.capital == null ? null : Number(company.capital),
          president: company.president || null,
          phone: company.phone || null,
          email: company.email || null,
          address: company.address || null,
          country: company.country || null,
          currency: company.currency || null,
        }),
      });
      setCSaved(true);
    } catch (err) { setCError((err as Error).message); }
    finally { setCSaving(false); }
  }

  const set = (k: keyof Config, v: string) =>
    setForm((f) => (f ? { ...f, [k]: k === 'currency' ? v : Number(v) } : f));
  const setC = (k: keyof Company, v: string) =>
    setCompany((c) => (c ? { ...c, [k]: v } : c));

  return (
    <AppShell title="Parametres" subtitle="Fiche entreprise et hypotheses financieres.">

      {cError && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{cError}</p>}

      {company && (
        <form onSubmit={submitCompany} className="mt-6 max-w-3xl rounded-xl bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-slate-800">Entreprise</h2>
          <FormError message={cError} />
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Raison sociale"><TextInput value={company.name ?? ''} onChange={(e) => setC('name', e.target.value)} required /></Field>
            <Field label="Nom commercial"><TextInput value={company.commercialName ?? ''} onChange={(e) => setC('commercialName', e.target.value)} /></Field>
            <Field label="Forme juridique"><TextInput value={company.legalForm ?? ''} onChange={(e) => setC('legalForm', e.target.value)} placeholder="SASU a capital variable" /></Field>
            <Field label="Capital social (FCFA)"><TextInput type="number" min="0" step="1" value={company.capital ?? ''} onChange={(e) => setC('capital', e.target.value)} /></Field>
            <Field label="RCCM"><TextInput value={company.rccm ?? ''} onChange={(e) => setC('rccm', e.target.value)} placeholder="SN DKR 2026 B 2269" /></Field>
            <Field label="NINEA"><TextInput value={company.ninea ?? ''} onChange={(e) => setC('ninea', e.target.value)} /></Field>
            <Field label="President"><TextInput value={company.president ?? ''} onChange={(e) => setC('president', e.target.value)} /></Field>
            <Field label="Telephone"><TextInput value={company.phone ?? ''} onChange={(e) => setC('phone', e.target.value)} /></Field>
            <Field label="E-mail"><TextInput type="email" value={company.email ?? ''} onChange={(e) => setC('email', e.target.value)} /></Field>
            <Field label="Pays"><TextInput value={company.country ?? ''} onChange={(e) => setC('country', e.target.value)} placeholder="Senegal" /></Field>
            <Field label="Devise"><TextInput value={company.currency ?? ''} onChange={(e) => setC('currency', e.target.value)} placeholder="FCFA" /></Field>
            <Field label="Adresse"><TextInput value={company.address ?? ''} onChange={(e) => setC('address', e.target.value)} /></Field>
          </div>
          <div className="mt-6 flex items-center gap-4">
            <SubmitButton loading={cSaving}>Enregistrer la fiche</SubmitButton>
            {cSaved && <span className="text-sm text-green-700">Fiche enregistree.</span>}
          </div>
        </form>
      )}

      {error && <p className="mt-6 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {form && (
        <form onSubmit={submit} className="mt-6 max-w-3xl rounded-xl bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-slate-800">Parametres financiers</h2>
          <p className="mb-4 text-sm text-slate-500">Appliques au calcul de la synthese mensuelle du journal.</p>
          <FormError message={error} />
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Devise"><TextInput value={form.currency} onChange={(e) => set('currency', e.target.value)} required /></Field>
            <Field label="Taux de commission" hint="0.18 = 18%"><TextInput type="number" step="0.01" min="0" max="1" value={form.commissionRate} onChange={(e) => set('commissionRate', e.target.value)} required /></Field>
            <Field label={`Salaire chauffeur (${form.currency})`}><TextInput type="number" step="1" min="0" value={form.driverSalary} onChange={(e) => set('driverSalary', e.target.value)} /></Field>
            <Field label={`Prime chauffeur (${form.currency})`}><TextInput type="number" step="1" min="0" value={form.driverBonus} onChange={(e) => set('driverBonus', e.target.value)} /></Field>
            <Field label={`Reserve vehicule (${form.currency})`}><TextInput type="number" step="1" min="0" value={form.vehicleReserve} onChange={(e) => set('vehicleReserve', e.target.value)} /></Field>
            <Field label={`Autres charges fixes (${form.currency})`}><TextInput type="number" step="1" min="0" value={form.otherFixedCharges} onChange={(e) => set('otherFixedCharges', e.target.value)} /></Field>
          </div>
          <div className="mt-6 flex items-center gap-4">
            <SubmitButton loading={saving}>Enregistrer</SubmitButton>
            {saved && <span className="text-sm text-green-700">Parametres enregistres.</span>}
          </div>
        </form>
      )}
    </AppShell>
  );
}
