'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

type Vehicle = {
  id: string;
  brand: string;
  model: string;
  year: number;
  plate: string;
  vin: string;
  mileage: number;
  status: string;
};

export default function VehiclesPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch<Vehicle[]>('/vehicles').then(setVehicles).catch((err) => setError(err.message));
  }, []);

  return (
    <main className="min-h-screen bg-slate-100 p-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <Link href="/dashboard" className="text-sm text-mira-600">← Dashboard</Link>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">Véhicules</h1>
        </div>
        <Link href="/vehicles/new" className="rounded-lg bg-mira-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-mira-700">+ Nouveau véhicule</Link>
      </div>

      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}

      <div className="overflow-hidden rounded-xl bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="p-4">Véhicule</th>
              <th className="p-4">Plaque</th>
              <th className="p-4">VIN</th>
              <th className="p-4">Km</th>
              <th className="p-4">Statut</th>
            </tr>
          </thead>
          <tbody>
            {vehicles.map((vehicle) => (
              <tr key={vehicle.id} className="border-t hover:bg-slate-50">
                <td className="p-4 font-medium">
                  <Link className="text-mira-700 hover:underline" href={`/vehicles/${vehicle.id}`}>
                    {vehicle.brand} {vehicle.model} ({vehicle.year})
                  </Link>
                </td>
                <td className="p-4">{vehicle.plate}</td>
                <td className="p-4 font-mono text-xs">{vehicle.vin}</td>
                <td className="p-4">{vehicle.mileage.toLocaleString('fr-FR')}</td>
                <td className="p-4"><span className="rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-700">{vehicle.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
