'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { Field, TextInput, Select, SubmitButton, FormError } from '@/components/Form';
import AppShell from '@/components/AppShell';

type Vehicle = {
  id: string;
  brand: string;
  model: string;
  year: number;
  vin: string;
  plate: string;
  mileage: number;
  status: string;
  internalId?: string | null;
  fuelType?: string | null;
  transmission?: string | null;
  previousPlate?: string | null;
  firstRegistrationDate?: string | null;
  gpsProvider?: string | null;
};

export default function EditVehiclePage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [form, setForm] = useState({
    brand: '', model: '', year: 2024, vin: '', plate: '', mileage: 0, status: 'ACTIVE',
    internalId: '', fuelType: '', transmission: '', previousPlate: '', firstRegistrationDate: '', gpsProvider: '',
  });

  useEffect(() => {
    apiFetch<Vehicle>(`/vehicles/${id}`)
      .then((v) => {
        setForm({
          brand: v.brand, model: v.model, year: v.year, vin: v.vin,
          plate: v.plate, mileage: v.mileage, status: v.status,
          internalId: v.internalId ?? '', fuelType: v.fuelType ?? '',
          transmission: v.transmission ?? '', previousPlate: v.previousPlate ?? '',
          firstRegistrationDate: v.firstRegistrationDate ? v.firstRegistrationDate.slice(0, 10) : '',
          gpsProvider: v.gpsProvider ?? '',
        });
        setReady(true);
      })
      .catch((err) => setError(err.message));
  }, [id]);

  const update = (key: string, value: string | number) =>
    setForm((f) => ({ ...f, [key]: value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await apiFetch(`/vehicles/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          brand: form.brand,
          model: form.model,
          year: Number(form.year),
          vin: form.vin,
          plate: form.plate,
          mileage: Number(form.mileage),
          status: form.status,
          internalId: form.internalId || null,
          fuelType: form.fuelType || null,
          transmission: form.transmission || null,
          previousPlate: form.previousPlate || null,
          firstRegistrationDate: form.firstRegistrationDate ? new Date(form.firstRegistrationDate).toISOString() : null,
          gpsProvider: form.gpsProvider || null,
        }),
      });
      router.push(`/vehicles/${id}`);
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }

  return (
    <AppShell title="Modifier le véhicule">
      <Link href={`/vehicles/${id}`} className="mb-5 inline-block text-sm font-medium text-mira-600 hover:text-mira-700">← Fiche véhicule</Link>

      {!ready && !error && <p className="mt-6 text-slate-500">Chargement…</p>}

      {ready && (
        <form onSubmit={submit} className="mt-6 max-w-2xl space-y-5 rounded-xl bg-white p-6 shadow-sm">
          <FormError message={error} />

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Marque">
              <TextInput value={form.brand} onChange={(e) => update('brand', e.target.value)} required />
            </Field>
            <Field label="Modèle">
              <TextInput value={form.model} onChange={(e) => update('model', e.target.value)} required />
            </Field>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Année">
              <TextInput type="number" value={form.year} onChange={(e) => update('year', e.target.value)} min={1900} required />
            </Field>
            <Field label="Immatriculation">
              <TextInput value={form.plate} onChange={(e) => update('plate', e.target.value)} required />
            </Field>
          </div>

          <Field label="VIN" hint="17 caractères">
            <TextInput value={form.vin} onChange={(e) => update('vin', e.target.value.toUpperCase())} minLength={17} maxLength={17} required />
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Kilométrage">
              <TextInput type="number" value={form.mileage} onChange={(e) => update('mileage', e.target.value)} min={0} />
            </Field>
            <Field label="Statut">
              <Select value={form.status} onChange={(e) => update('status', e.target.value)}>
                <option value="ACTIVE">Actif</option>
                <option value="MAINTENANCE">Maintenance</option>
                <option value="INACTIVE">Inactif</option>
                <option value="SOLD">Vendu</option>
              </Select>
            </Field>
          </div>

          <div className="border-t border-slate-100 pt-5">
            <span className="mb-3 block text-sm font-semibold text-slate-700">Détails techniques</span>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Identifiant interne" hint="ex. MIR-VEH-001">
                <TextInput value={form.internalId} onChange={(e) => update('internalId', e.target.value)} placeholder="MIR-VEH-001" />
              </Field>
              <Field label="Motorisation">
                <TextInput value={form.fuelType} onChange={(e) => update('fuelType', e.target.value)} placeholder="1.5 dCi Diesel" />
              </Field>
              <Field label="Transmission">
                <TextInput value={form.transmission} onChange={(e) => update('transmission', e.target.value)} placeholder="Manuelle" />
              </Field>
              <Field label="Ancienne immatriculation">
                <TextInput value={form.previousPlate} onChange={(e) => update('previousPlate', e.target.value)} placeholder="DL-9337-E" />
              </Field>
              <Field label="1re mise en circulation">
                <TextInput type="date" value={form.firstRegistrationDate} onChange={(e) => update('firstRegistrationDate', e.target.value)} />
              </Field>
              <Field label="GPS / Télématique">
                <TextInput value={form.gpsProvider} onChange={(e) => update('gpsProvider', e.target.value)} placeholder="SenFlote" />
              </Field>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <SubmitButton loading={loading}>Enregistrer</SubmitButton>
            <Link href={`/vehicles/${id}`} className="text-sm text-slate-500 hover:underline">Annuler</Link>
          </div>
        </form>
      )}
    </AppShell>
  );
}
