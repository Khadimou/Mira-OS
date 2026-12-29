'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { Field, TextInput, SubmitButton, FormError } from '@/components/Form';

type Config = {
  currency: string;
  commissionRate: number;
  driverSalary: number;
  driverBonus: number;
  vehicleReserve: number;
  otherFixedCharges: number;
};

export default function SettingsPage() {
  const [form, setForm] = useState<Config | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    apiFetch<Config>('/settings/config').then(setForm).catch((e) => setError(e.message));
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

  const set = (k: keyof Config, v: string) =>
    setForm((f) => (f ? { ...f, [k]: k === 'currency' ? v : Number(v) } : f));

  return (
    <main className="min-h-screen bg-slate-100 p-8">
      <Link href="/dashboard" className="text-sm text-mira-600">&larr; Dashboard</Link>
      <h1 className="mt-2 text-3xl font-bold text-slate-900">Parametres financiers</h1>
      <p className="mt-1 text-sm text-slate-500">Appliques au calcul de la synthese mensuelle du journal.</p>

      {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {form && (
        <form onSubmit={submit} className="mt-6 max-w-xl rounded-xl bg-white p-6 shadow-sm">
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
    </main>
  );
}
