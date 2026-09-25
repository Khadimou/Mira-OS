'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';

type AuthResponse = {
  accessToken: string;
  user: { email: string; firstName: string; lastName: string; roles: string[] };
};

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('admin@mira.studio');
  const [password, setPassword] = useState('MiraAdmin2026!');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      const result = await apiFetch<AuthResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      localStorage.setItem('mira_access_token', result.accessToken);
      localStorage.setItem('mira_user', JSON.stringify(result.user));
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connexion impossible');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-950 px-4">
      <form onSubmit={onSubmit} className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wide text-mira-600">MIRA OS</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">Connexion</h1>
          <p className="mt-2 text-sm text-slate-500">Accès administration MIRA Mobility</p>
        </div>

        <label className="block text-sm font-medium text-slate-700">Email</label>
        <input
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-mira-500 focus:outline-none"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          type="email"
        />

        <label className="mt-4 block text-sm font-medium text-slate-700">Mot de passe</label>
        <input
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-mira-500 focus:outline-none"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          type="password"
        />

        {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        <button
          disabled={loading}
          className="mt-6 w-full rounded-lg bg-mira-600 px-4 py-2 font-semibold text-white hover:bg-mira-700 disabled:opacity-60"
        >
          {loading ? 'Connexion...' : 'Se connecter'}
        </button>

        <p className="mt-4 text-xs text-slate-400">Compte dev : admin@mira.studio / MiraAdmin2026!</p>
      </form>
    </main>
  );
}
