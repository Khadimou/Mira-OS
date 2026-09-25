'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

type Driver = {
  id: string;
  licenseNumber: string;
  licenseExpiry: string;
  phone?: string;
  user: { firstName: string; lastName: string; email: string };
  contracts: { id: string; vehicle: { brand: string; model: string; plate: string } }[];
};

export default function DriversPage() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch<Driver[]>('/drivers').then(setDrivers).catch((err) => setError(err.message));
  }, []);

  return (
    <main className="min-h-screen bg-slate-100 p-8">
      <Link href="/dashboard" className="text-sm text-mira-600">← Dashboard</Link>
      <h1 className="mt-2 text-3xl font-bold text-slate-900">Chauffeurs</h1>

      {error && <p className="mt-6 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {drivers.map((driver) => {
          const vehicle = driver.contracts[0]?.vehicle;
          return (
            <div key={driver.id} className="rounded-xl bg-white p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-slate-900">{driver.user.firstName} {driver.user.lastName}</h2>
              <p className="mt-1 text-sm text-slate-500">{driver.user.email}</p>
              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-slate-500">Permis</dt><dd>{driver.licenseNumber}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Expiration</dt><dd>{new Date(driver.licenseExpiry).toLocaleDateString('fr-FR')}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Véhicule</dt><dd>{vehicle ? `${vehicle.brand} ${vehicle.model} · ${vehicle.plate}` : 'Aucun'}</dd></div>
              </dl>
            </div>
          );
        })}
      </div>

      {!drivers.length && !error && (
        <div className="mt-6 rounded-xl bg-white p-8 text-center text-slate-500 shadow-sm">
          Aucun chauffeur créé pour l'instant.
        </div>
      )}
    </main>
  );
}
