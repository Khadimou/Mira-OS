'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

type User = { email: string; firstName: string; lastName: string; roles: string[] };

export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem('mira_user');
    if (stored) setUser(JSON.parse(stored));
  }, []);

  return (
    <main className="min-h-screen bg-slate-100">
      <header className="border-b bg-white px-8 py-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-mira-600">MIRA OS</p>
            <h1 className="text-2xl font-bold text-slate-900">Command Center</h1>
          </div>
          <div className="text-right text-sm text-slate-500">
            <p>{user ? `${user.firstName} ${user.lastName}` : 'Utilisateur'}</p>
            <p>{user?.roles?.join(', ')}</p>
          </div>
        </div>
      </header>

      <section className="grid gap-4 p-8 md:grid-cols-4">
        {[
          ['Véhicules actifs', '1'],
          ['CA mois', '0 €'],
          ['Dépenses mois', '0 €'],
          ['Alertes ouvertes', '0'],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
          </div>
        ))}
      </section>

      <section className="px-8">
        <div className="mb-6 grid gap-4 md:grid-cols-3 lg:grid-cols-6">
          <Link href="/vehicles" className="rounded-xl bg-white p-5 font-semibold text-mira-700 shadow-sm hover:bg-mira-50">Véhicules →</Link>
          <Link href="/drivers" className="rounded-xl bg-white p-5 font-semibold text-mira-700 shadow-sm hover:bg-mira-50">Chauffeurs →</Link>
          <Link href="/revenues" className="rounded-xl bg-white p-5 font-semibold text-mira-700 shadow-sm hover:bg-mira-50">Recettes →</Link>
          <Link href="/expenses" className="rounded-xl bg-white p-5 font-semibold text-mira-700 shadow-sm hover:bg-mira-50">Dépenses →</Link>
          <Link href="/suppliers" className="rounded-xl bg-white p-5 font-semibold text-mira-700 shadow-sm hover:bg-mira-50">Fournisseurs →</Link>
          <Link href="/login" className="rounded-xl bg-white p-5 font-semibold text-slate-500 shadow-sm hover:bg-slate-50">Changer de session</Link>
        </div>
        <div className="rounded-xl bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Mégane 001</h2>
          <p className="mt-2 text-sm text-slate-500">Renault Mégane E-Tech — AA-001-AA — ACTIVE</p>
          <p className="mt-4 text-sm text-slate-400">
            Phase 1 en cours : auth, RBAC, core et audit trail.
          </p>
        </div>
      </section>
    </main>
  );
}
