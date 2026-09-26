"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Field, TextInput, Select, SubmitButton, FormError } from "@/components/Form";

type Vehicle = { id: string; brand: string; model: string; plate: string };
type Tracker = {
  id: string;
  provider: string;
  deviceId: string;
  imei?: string | null;
  status: string;
  lastSeenAt?: string | null;
  lastLat?: string | number | null;
  lastLng?: string | number | null;
  vehicle?: Vehicle | null;
};

const STATUS_LABELS: Record<string, string> = { ACTIVE: "Actif", INACTIVE: "Inactif", DISCONNECTED: "Deconnecte" };
const STATUS_COLORS: Record<string, string> = {
  ACTIVE: "bg-green-100 text-green-700",
  INACTIVE: "bg-gray-100 text-gray-600",
  DISCONNECTED: "bg-red-100 text-red-700",
};

export default function TrackersPage() {
  const [trackers, setTrackers] = useState<Tracker[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ vehicleId: "", provider: "Teltonika", deviceId: "", imei: "" });

  const load = useCallback(() => {
    apiFetch<Tracker[]>("/trackers").then(setTrackers).catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    load();
    apiFetch<Vehicle[]>("/vehicles").then((v) => {
      setVehicles(v);
      setForm((f) => (f.vehicleId ? f : { ...f, vehicleId: v[0]?.id ?? "" }));
    }).catch(() => {});
  }, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setSaving(true);
    try {
      const body: Record<string, string> = { vehicleId: form.vehicleId, provider: form.provider, deviceId: form.deviceId };
      if (form.imei.trim()) body.imei = form.imei.trim();
      await apiFetch("/trackers", { method: "POST", body: JSON.stringify(body) });
      setForm((f) => ({ ...f, deviceId: "", imei: "" }));
      load();
    } catch (err) { setError((err as Error).message); }
    finally { setSaving(false); }
  }

  async function updateStatus(id: string, status: string) {
    try { await apiFetch(`/trackers/${id}`, { method: "PATCH", body: JSON.stringify({ status }) }); load(); }
    catch (err) { setError((err as Error).message); }
  }

  async function remove(id: string) {
    if (!confirm("Supprimer ce traceur et toutes ses positions ?")) return;
    try { await apiFetch(`/trackers/${id}`, { method: "DELETE" }); load(); }
    catch (err) { setError((err as Error).message); }
  }

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Link href="/dashboard" className="text-sm text-gray-500 hover:text-gray-800">&larr; Tableau de bord</Link>
          <h1 className="text-2xl font-semibold">Traceurs GPS</h1>
        </div>
        <Link href="/map" className="text-sm rounded bg-blue-600 text-white px-3 py-1.5 hover:bg-blue-500">Voir la carte</Link>
      </div>

      {error && <FormError message={error} />}

      <div className="grid gap-6 lg:grid-cols-3">
        <form onSubmit={submit} className="lg:col-span-1 rounded-lg bg-white border p-4 space-y-3 h-fit">
          <h2 className="font-medium">Ajouter un traceur</h2>
          <Field label="Vehicule">
            <Select value={form.vehicleId} onChange={(e) => setForm({ ...form, vehicleId: e.target.value })} required>
              {vehicles.map((v) => <option key={v.id} value={v.id}>{v.brand} {v.model} ({v.plate})</option>)}
            </Select>
          </Field>
          <Field label="Fournisseur">
            <TextInput value={form.provider} onChange={(e) => setForm({ ...form, provider: e.target.value })} required />
          </Field>
          <Field label="Device ID">
            <TextInput value={form.deviceId} onChange={(e) => setForm({ ...form, deviceId: e.target.value })} required />
          </Field>
          <Field label="IMEI (optionnel)">
            <TextInput value={form.imei} onChange={(e) => setForm({ ...form, imei: e.target.value })} />
          </Field>
          <SubmitButton loading={saving}>Ajouter</SubmitButton>
        </form>

        <div className="lg:col-span-2 rounded-lg bg-white border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-left">
              <tr>
                <th className="px-4 py-2 font-medium">Vehicule</th>
                <th className="px-4 py-2 font-medium">Device</th>
                <th className="px-4 py-2 font-medium">Statut</th>
                <th className="px-4 py-2 font-medium">Derniere position</th>
                <th className="px-4 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {trackers.map((t) => (
                <tr key={t.id} className="border-t">
                  <td className="px-4 py-2">{t.vehicle ? `${t.vehicle.brand} ${t.vehicle.model}` : "-"}<div className="text-xs text-gray-400">{t.vehicle?.plate}</div></td>
                  <td className="px-4 py-2">{t.deviceId}<div className="text-xs text-gray-400">{t.provider}</div></td>
                  <td className="px-4 py-2">
                    <select value={t.status} onChange={(e) => updateStatus(t.id, e.target.value)} className={`rounded px-2 py-1 text-xs ${STATUS_COLORS[t.status] ?? ""}`}>
                      {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </td>
                  <td className="px-4 py-2 text-xs text-gray-500">
                    {t.lastSeenAt ? new Date(t.lastSeenAt).toLocaleString("fr-FR") : "jamais"}
                  </td>
                  <td className="px-4 py-2 text-right">
                    <button onClick={() => remove(t.id)} className="text-xs text-red-600 hover:underline">Supprimer</button>
                  </td>
                </tr>
              ))}
              {trackers.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">Aucun traceur enregistre</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
