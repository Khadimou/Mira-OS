'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { money, currentMonth } from '@/lib/format';
import { Field, Select, TextInput } from '@/components/Form';
import AppShell from '@/components/AppShell';

type Vehicle = { id: string; brand: string; model: string; plate: string };
type Synthesis = {
  month: string; currency: string; daysLogged: number;
  caBrut: number; commission: number; caApresCommission: number;
  carburant: number; autresDepenses: number; margeAvantChargesFixes: number;
  salaire: number; prime: number; reserve: number; autresChargesFixes: number;
  resultatEstime: number; kilometres: number; courses: number; versements: number;
};

export default function SynthesePage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [vehicleId, setVehicleId] = useState('');
  const [month, setMonth] = useState(currentMonth());
  const [data, setData] = useState<Synthesis | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const sp = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
    if (sp.get('month')) setMonth(sp.get('month')!);
    if (sp.get('vehicleId')) setVehicleId(sp.get('vehicleId')!);
    apiFetch<Vehicle[]>('/vehicles').then((list) => {
      setVehicles(list);
      if (!sp.get('vehicleId') && list[0]) setVehicleId(list[0].id);
    }).catch((e) => setError(e.message));
  }, []);

  const load = useCallback(() => {
    if (!vehicleId) return;
    apiFetch<Synthesis>(`/journal/synthesis?vehicleId=${vehicleId}&month=${month}`)
      .then(setData)
      .catch((e) => setError(e.message));
  }, [vehicleId, month]);

  useEffect(() => { load(); }, [load]);

  const cur = data?.currency ?? 'FCFA';

  return (
    <AppShell title="Synthese mensuelle" action={<Link href={`/journal?vehicleId=${vehicleId}&month=${month}`} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50">&larr; Journal</Link>}>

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

      {data && (
        <>
          <section className="mt-6 grid gap-4 md:grid-cols-4">
            <Kpi label="CA brut" value={money(data.caBrut, cur)} tone="green" />
            <Kpi label="CA apres commission" value={money(data.caApresCommission, cur)} />
            <Kpi label="Marge avant charges fixes" value={money(data.margeAvantChargesFixes, cur)} tone={data.margeAvantChargesFixes < 0 ? 'red' : 'mira'} />
            <Kpi label="Resultat estime" value={money(data.resultatEstime, cur)} tone={data.resultatEstime < 0 ? 'red' : 'green'} />
          </section>

          <section className="mt-4 grid gap-6 md:grid-cols-2">
            <div className="rounded-xl bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-semibold text-slate-900">Exploitation ({data.daysLogged} jours)</h2>
              <table className="w-full text-sm">
                <tbody>
                  <Row label="CA brut Yango" value={money(data.caBrut, cur)} />
                  <Row label="Commission Yango" value={`- ${money(data.commission, cur)}`} red />
                  <Row label="CA apres commission" value={money(data.caApresCommission, cur)} strong />
                  <Row label="Carburant" value={`- ${money(data.carburant, cur)}`} red />
                  <Row label="Autres depenses" value={`- ${money(data.autresDepenses, cur)}`} red />
                  <Row label="Marge avant charges fixes" value={money(data.margeAvantChargesFixes, cur)} strong />
                </tbody>
              </table>
            </div>

            <div className="rounded-xl bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-semibold text-slate-900">Charges fixes &amp; resultat</h2>
              <table className="w-full text-sm">
                <tbody>
                  <Row label="Salaire chauffeur" value={`- ${money(data.salaire, cur)}`} red />
                  <Row label="Prime chauffeur" value={`- ${money(data.prime, cur)}`} red />
                  <Row label="Reserve vehicule" value={`- ${money(data.reserve, cur)}`} red />
                  <Row label="Autres charges fixes" value={`- ${money(data.autresChargesFixes, cur)}`} red />
                  <Row label="Resultat estime" value={money(data.resultatEstime, cur)} strong />
                </tbody>
              </table>
            </div>
          </section>

          <section className="mt-4 grid gap-4 md:grid-cols-3">
            <Kpi label="Kilometres" value={`${data.kilometres.toLocaleString('fr-FR')} km`} small />
            <Kpi label="Courses" value={String(data.courses)} small />
            <Kpi label="Versements recus" value={money(data.versements, cur)} small />
          </section>
        </>
      )}
    </AppShell>
  );
}

function Kpi({ label, value, tone = 'slate', small }: { label: string; value: string; tone?: 'green' | 'red' | 'mira' | 'slate'; small?: boolean }) {
  const colors: Record<string, string> = { green: 'text-green-700', red: 'text-red-600', mira: 'text-mira-700', slate: 'text-slate-900' };
  return (
    <div className="rounded-xl bg-white p-6 shadow-sm">
      <p className="text-sm text-slate-500">{label}</p>
      <p className={`mt-2 font-bold ${small ? 'text-2xl' : 'text-3xl'} ${colors[tone]}`}>{value}</p>
    </div>
  );
}

function Row({ label, value, red, strong }: { label: string; value: string; red?: boolean; strong?: boolean }) {
  return (
    <tr className={`border-b last:border-0 ${strong ? 'font-semibold text-slate-900' : 'text-slate-600'}`}>
      <td className="py-2">{label}</td>
      <td className={`py-2 text-right ${red ? 'text-red-600' : ''}`}>{value}</td>
    </tr>
  );
}
