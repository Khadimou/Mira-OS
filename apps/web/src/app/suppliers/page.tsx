'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { Field, TextInput, Select, SubmitButton, FormError } from '@/components/Form';

type Supplier = {
  id: string;
  name: string;
  type?: string;
  contact?: string;
  notes?: string;
  _count: { expenses: number };
};

const TYPES: Record<string, string> = {
  garage: 'Garage', insurance: 'Assurance', fuel: 'Carburant', other: 'Autre',
};

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', type: 'garage', contact: '', notes: '' });

  const load = useCallback(() => {
    apiFetch<Supplier[]>('/suppliers').then(setSuppliers).catch((e) => setError(e.message));
  }, []);
  useEffect(() => { load(); }, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setSaving(true);
    try {
      await apiFetch('/suppliers', {
        method: 'POST',
        body: JSON.stringify({
          name: form.name,
          type: form.type,
          ...(form.contact ? { contact: form.contact } : {}),
          ...(form.notes ? { notes: form.notes } : {}),
        }),
      });
      setForm({ name: '', type: 'garage', contact: '', notes: '' });
      load();
    } catch (err) { setError((err as Error).message); }
    finally { setSaving(false); }
  }

  return (
    <main className="min-h-screen bg-slate-100 p-8">
      <Link href="/dashboard" className="text-sm text-mira-600">← Dashboard</Link>
      <h1 className="mt-2 text-3xl font-bold text-slate-900">Fournisseurs</h1>

      {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <form onSubmit={submit} className="mt-6 rounded-xl bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-slate-800">Nouveau fournisseur</h2>
        <FormError message={error} />
        <div className="grid gap-4 md:grid-cols-4">
          <Field label="Nom">
            <TextInput value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required />
          </Field>
          <Field label="Type">
            <Select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}>
              {Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </Field>
          <Field label="Contact">
            <TextInput value={form.contact} onChange={(e) => setForm((f) => ({ ...f, contact: e.target.value }))} placeholder="tél / email" />
          </Field>
          <Field label="Notes">
            <TextInput value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />
          </Field>
        </div>
        <div className="mt-4"><SubmitButton loading={saving}>Ajouter</SubmitButton></div>
      </form>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {suppliers.map((s) => (
          <div key={s.id} className="rounded-xl bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between">
              <h3 className="text-lg font-semibold text-slate-900">{s.name}</h3>
              <span className="rounded-full bg-mira-50 px-2 py-1 text-xs font-medium text-mira-700">{TYPES[s.type ?? ''] ?? s.type ?? '—'}</span>
            </div>
            {s.contact && <p className="mt-2 text-sm text-slate-500">{s.contact}</p>}
            {s.notes && <p className="mt-1 text-sm text-slate-400">{s.notes}</p>}
            <p className="mt-3 text-xs text-slate-400">{s._count.expenses} dépense(s)</p>
          </div>
        ))}
        {!suppliers.length && !error && (
          <div className="col-span-full rounded-xl bg-white p-8 text-center text-slate-400 shadow-sm">Aucun fournisseur</div>
        )}
      </div>
    </main>
  );
}
