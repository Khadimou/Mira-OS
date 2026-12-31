'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { Field, TextInput, Select, SubmitButton, FormError } from '@/components/Form';
import AppShell from '@/components/AppShell';

type LegalEntity = { id: string; name: string; company: { name: string } };

export default function NewVehiclePage() {
  const router = useRouter();
  const [entities, setEntities] = useState<LegalEntity[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    legalEntityId: '',
    brand: '',
    model: '',
    year: new Date().getFullYear(),
    vin: '',
    plate: '',
    mileage: 0,
    status: 'ACTIVE',
    acquisitionDate: '',
    acquisitionCost: '',
    internalId: '',
    fuelType: '',
    transmission: '',
    previousPlate: '',
    firstRegistrationDate: '',
    gpsProvider: '',
  });

  useEffect(() => {
    apiFetch<LegalEntity[]>('/legal-entities')
      .then((list) => {
        setEntities(list);
        if (list[0]) setForm((f) => ({ ...f, legalEntityId: list[0].id }));
      })
      .catch((err) => setError(err.message));
  }, []);

  const update = (key: string, value: string | number) =>
    setForm((f) => ({ ...f, [key]: value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload: Record<string, unknown> = {
        legalEntityId: form.legalEntityId,
        brand: form.brand,
        model: form.model,
        year: Number(form.year),
        vin: form.vin,
        plate: form.plate,
        mileage: Number(form.mileage),
        status: form.status,
      };
      if (form.acquisitionDate) payload.acquisitionDate = new Date(form.acquisitionDate).toISOString();
      if (form.acquisitionCost !== '') payload.acquisitionCost = Number(form.acquisitionCost);
      if (form.internalId) payload.internalId = form.internalId;
      if (form.fuelType) payload.fuelType = form.fuelType;
      if (form.transmission) payload.transmission = form.transmission;
      if (form.previousPlate) payload.previousPlate = form.previousPlate;
      if (form.firstRegistrationDate) payload.firstRegistrationDate = new Date(form.firstRegistrationDate).toISOString();
      if (form.gpsProvider) payload.gpsProvider = form.gpsProvider;
      const created = await apiFetch<{ id: string }>('/vehicles', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      router.push(`/vehicles/${created.id}`);
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }

  return (
    <AppShell title="Nouveau véhicule">
      <Link href="/vehicles" className="mb-5 inline-block text-sm font-medium text-mira-600 hover:text-mira-700">← Véhicules</Link>

      <form onSubmit={submit} className="mt-6 max-w-2xl space-y-5 rounded-xl bg-white p-6 shadow-sm">
        <FormError message={error} />

        <Field label="Entité légale">
          <Select value={form.legalEntityId} onChange={(e) => update('legalEntityId', e.target.value)} required>
            <option value="" disabled>Sélectionner…</option>
            {entities.map((ent) => (
              <option key={ent.id} value={ent.id}>{ent.name} ({ent.company.name})</option>
            ))}
          </Select>
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Marque">
            <TextInput value={form.brand} onChange={(e) => update('brand', e.target.value)} placeholder="Renault" required />
          </Field>
          <Field label="Modèle">
            <TextInput value={form.model} onChange={(e) => update('model', e.target.value)} placeholder="Mégane E-Tech" required />
          </Field>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Année">
            <TextInput type="number" value={form.year} onChange={(e) => update('year', e.target.value)} min={1900} required />
          </Field>
          <Field label="Immatriculation">
            <TextInput value={form.plate} onChange={(e) => update('plate', e.target.value)} placeholder="AA-001-AA" required />
          </Field>
        </div>

        <Field label="VIN" hint="17 caractères">
          <TextInput value={form.vin} onChange={(e) => update('vin', e.target.value.toUpperCase())} minLength={17} maxLength={17} placeholder="VF1RFB00X00000001" required />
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

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Date d'acquisition" hint="optionnel">
            <TextInput type="date" value={form.acquisitionDate} onChange={(e) => update('acquisitionDate', e.target.value)} />
          </Field>
          <Field label="Coût d'acquisition (FCFA)" hint="optionnel">
            <TextInput type="number" value={form.acquisitionCost} onChange={(e) => update('acquisitionCost', e.target.value)} min={0} step="0.01" />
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
          <SubmitButton loading={loading}>Créer le véhicule</SubmitButton>
          <Link href="/vehicles" className="text-sm text-slate-500 hover:underline">Annuler</Link>
        </div>
      </form>
    </AppShell>
  );
}
