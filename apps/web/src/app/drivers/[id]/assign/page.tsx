'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { Field, TextInput, Select, SubmitButton, FormError } from '@/components/Form';
import AppShell from '@/components/AppShell';

type Vehicle = { id: string; brand: string; model: string; plate: string; status: string };

export default function AssignVehiclePage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const driverId = params.id;
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    vehicleId: '',
    type: 'freelance',
    startDate: new Date().toISOString().slice(0, 10),
  });

  useEffect(() => {
    apiFetch<Vehicle[]>('/vehicles')
      .then((list) => {
        const usable = list.filter((v) => v.status === 'ACTIVE');
        setVehicles(usable);
        if (usable[0]) setForm((f) => ({ ...f, vehicleId: usable[0].id }));
      })
      .catch((err) => setError(err.message));
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await apiFetch(`/drivers/${driverId}/assign-vehicle`, {
        method: 'POST',
        body: JSON.stringify({
          vehicleId: form.vehicleId,
          type: form.type,
          startDate: new Date(form.startDate).toISOString(),
        }),
      });
      router.push('/drivers');
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }

  return (
    <AppShell title="Affecter un véhicule">
      <Link href="/drivers" className="mb-5 inline-block text-sm font-medium text-mira-600 hover:text-mira-700">← Chauffeurs</Link>

      <form onSubmit={submit} className="mt-6 max-w-xl space-y-5 rounded-xl bg-white p-6 shadow-sm">
        <FormError message={error} />

        <Field label="Véhicule" hint="véhicules actifs uniquement">
          <Select value={form.vehicleId} onChange={(e) => setForm((f) => ({ ...f, vehicleId: e.target.value }))} required>
            <option value="" disabled>Sélectionner…</option>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>{v.brand} {v.model} · {v.plate}</option>
            ))}
          </Select>
        </Field>

        <Field label="Type de contrat">
          <Select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}>
            <option value="freelance">Freelance</option>
            <option value="employee">Salarié</option>
            <option value="lease">Location</option>
          </Select>
        </Field>

        <Field label="Date de début">
          <TextInput type="date" value={form.startDate} onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))} required />
        </Field>

        {!vehicles.length && !error && (
          <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-700">Aucun véhicule actif disponible.</p>
        )}

        <div className="flex items-center gap-3 pt-2">
          <SubmitButton loading={loading}>Affecter</SubmitButton>
          <Link href="/drivers" className="text-sm text-slate-500 hover:underline">Annuler</Link>
        </div>
      </form>
    </AppShell>
  );
}
