'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { Field, TextInput, Select, SubmitButton, FormError } from '@/components/Form';
import AppShell from '@/components/AppShell';

type Company = { id: string; name: string };
type User = { id: string; email: string; firstName: string; lastName: string };

export default function NewDriverPage() {
  const router = useRouter();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [mode, setMode] = useState<'new' | 'existing'>('new');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [newUser, setNewUser] = useState({ companyId: '', email: '', firstName: '', lastName: '', password: '' });
  const [existingUserId, setExistingUserId] = useState('');
  const [profile, setProfile] = useState({ licenseNumber: '', licenseExpiry: '', phone: '', dateOfBirth: '', address: '', nationalId: '', hireDate: '', emergencyContact: '', emergencyPhone: '' });

  useEffect(() => {
    apiFetch<Company[]>('/companies')
      .then((list) => {
        setCompanies(list);
        if (list[0]) setNewUser((u) => ({ ...u, companyId: list[0].id }));
      })
      .catch((err) => setError(err.message));
    apiFetch<User[]>('/users').then(setUsers).catch(() => {});
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const commonProfile = {
        licenseNumber: profile.licenseNumber,
        licenseExpiry: new Date(profile.licenseExpiry).toISOString(),
        ...(profile.phone ? { phone: profile.phone } : {}),
        ...(profile.dateOfBirth ? { dateOfBirth: new Date(profile.dateOfBirth).toISOString() } : {}),
        ...(profile.address ? { address: profile.address } : {}),
        ...(profile.nationalId ? { nationalId: profile.nationalId } : {}),
        ...(profile.hireDate ? { hireDate: new Date(profile.hireDate).toISOString() } : {}),
        ...(profile.emergencyContact ? { emergencyContact: profile.emergencyContact } : {}),
        ...(profile.emergencyPhone ? { emergencyPhone: profile.emergencyPhone } : {}),
      };
      // Creation atomique cote API : user + chauffeur dans une seule transaction
      if (mode === 'new') {
        await apiFetch('/drivers', {
          method: 'POST',
          body: JSON.stringify({ user: newUser, ...commonProfile }),
        });
      } else {
        if (!existingUserId) throw new Error('Utilisateur non résolu');
        await apiFetch('/drivers', {
          method: 'POST',
          body: JSON.stringify({ userId: existingUserId, ...commonProfile }),
        });
      }
      router.push('/drivers');
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }

  return (
    <AppShell title="Nouveau chauffeur">
      <Link href="/drivers" className="mb-5 inline-block text-sm font-medium text-mira-600 hover:text-mira-700">← Chauffeurs</Link>

      <form onSubmit={submit} className="mt-6 max-w-2xl space-y-6 rounded-xl bg-white p-6 shadow-sm">
        <FormError message={error} />

        <div>
          <span className="mb-2 block text-sm font-semibold text-slate-700">Compte utilisateur</span>
          <div className="flex gap-2">
            <button type="button" onClick={() => setMode('new')}
              className={`rounded-lg px-4 py-2 text-sm font-medium ${mode === 'new' ? 'bg-mira-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
              Nouvel utilisateur
            </button>
            <button type="button" onClick={() => setMode('existing')}
              className={`rounded-lg px-4 py-2 text-sm font-medium ${mode === 'existing' ? 'bg-mira-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
              Utilisateur existant
            </button>
          </div>
        </div>

        {mode === 'new' ? (
          <div className="space-y-5 rounded-lg border border-slate-200 p-4">
            <Field label="Société">
              <Select value={newUser.companyId} onChange={(e) => setNewUser((u) => ({ ...u, companyId: e.target.value }))} required>
                <option value="" disabled>Sélectionner…</option>
                {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Prénom">
                <TextInput value={newUser.firstName} onChange={(e) => setNewUser((u) => ({ ...u, firstName: e.target.value }))} required />
              </Field>
              <Field label="Nom">
                <TextInput value={newUser.lastName} onChange={(e) => setNewUser((u) => ({ ...u, lastName: e.target.value }))} required />
              </Field>
            </div>
            <Field label="Email">
              <TextInput type="email" value={newUser.email} onChange={(e) => setNewUser((u) => ({ ...u, email: e.target.value }))} required />
            </Field>
            <Field label="Mot de passe" hint="8 caractères minimum">
              <TextInput type="password" value={newUser.password} onChange={(e) => setNewUser((u) => ({ ...u, password: e.target.value }))} minLength={8} required />
            </Field>
          </div>
        ) : (
          <div className="rounded-lg border border-slate-200 p-4">
            <Field label="Utilisateur">
              <Select value={existingUserId} onChange={(e) => setExistingUserId(e.target.value)} required>
                <option value="" disabled>Sélectionner…</option>
                {users.map((u) => <option key={u.id} value={u.id}>{u.firstName} {u.lastName} · {u.email}</option>)}
              </Select>
            </Field>
          </div>
        )}

        <div className="space-y-5">
          <span className="block text-sm font-semibold text-slate-700">Profil chauffeur</span>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="N° de permis">
              <TextInput value={profile.licenseNumber} onChange={(e) => setProfile((p) => ({ ...p, licenseNumber: e.target.value }))} placeholder="FR123456789" required />
            </Field>
            <Field label="Expiration du permis">
              <TextInput type="date" value={profile.licenseExpiry} onChange={(e) => setProfile((p) => ({ ...p, licenseExpiry: e.target.value }))} required />
            </Field>
          </div>
          <Field label="Téléphone" hint="optionnel">
            <TextInput value={profile.phone} onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))} placeholder="+221 77 123 45 67" />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Date de naissance" hint="optionnel">
              <TextInput type="date" value={profile.dateOfBirth} onChange={(e) => setProfile((p) => ({ ...p, dateOfBirth: e.target.value }))} />
            </Field>
            <Field label="Date d'embauche" hint="optionnel">
              <TextInput type="date" value={profile.hireDate} onChange={(e) => setProfile((p) => ({ ...p, hireDate: e.target.value }))} />
            </Field>
          </div>
          <Field label="N° CNI / pièce d'identité" hint="optionnel">
            <TextInput value={profile.nationalId} onChange={(e) => setProfile((p) => ({ ...p, nationalId: e.target.value }))} />
          </Field>
          <Field label="Adresse" hint="optionnel">
            <TextInput value={profile.address} onChange={(e) => setProfile((p) => ({ ...p, address: e.target.value }))} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Contact d'urgence" hint="optionnel">
              <TextInput value={profile.emergencyContact} onChange={(e) => setProfile((p) => ({ ...p, emergencyContact: e.target.value }))} placeholder="Nom" />
            </Field>
            <Field label="Tél. d'urgence" hint="optionnel">
              <TextInput value={profile.emergencyPhone} onChange={(e) => setProfile((p) => ({ ...p, emergencyPhone: e.target.value }))} placeholder="+221 77 ..." />
            </Field>
          </div>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <SubmitButton loading={loading}>Créer le chauffeur</SubmitButton>
          <Link href="/drivers" className="text-sm text-slate-500 hover:underline">Annuler</Link>
        </div>
      </form>
    </AppShell>
  );
}
