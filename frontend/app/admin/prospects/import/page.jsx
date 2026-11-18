'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Upload, Loader2, CheckCircle } from 'lucide-react';
import AdminShell from '@/components/admin/AdminShell';
import { adminFetch } from '@/lib/adminApi';
import { BUTTON } from '@/components/admin/prospectUi';

export default function ImportProspectsPage() {
  const router = useRouter();
  const [data, setData] = useState(null);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  const readFile = async e => {
    setError(''); setResult(null); setData(null);
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    try {
      const parsed = JSON.parse(await file.text());
      if (!Array.isArray(parsed.companies) || !Array.isArray(parsed.contacts)) throw new Error('shape');
      setData(parsed);
    } catch {
      setError('That file is not a prospects import file. Choose the admin-import.json file from the leads folder.');
    }
  };

  const upload = async () => {
    setBusy(true); setError('');
    const res = await adminFetch('/admin/prospects/import', { method: 'POST', body: JSON.stringify(data) });
    setBusy(false);
    if (res.status === 401) { router.push('/admin/login'); return; }
    if (!res.ok) { setError(`Import failed (${res.status}). Nothing was lost; try again.`); return; }
    setResult(await res.json());
  };

  return (
    <AdminShell>
      <Link href="/admin/prospects" className="inline-flex items-center gap-2 text-sm text-frost-500 hover:text-white transition-colors font-inter mb-5"><ArrowLeft size={16} /> All prospects</Link>
      <div className="max-w-2xl bg-white/5 border border-white/10 rounded-xl p-6 sm:p-8">
        <h1 className="font-fraunces text-2xl text-white mb-2">Import research</h1>
        <p className="text-sm text-frost-500 font-inter mb-2">Loads companies, named contacts and account briefs from a research file.</p>
        <p className="text-sm text-frost-500 font-inter mb-6">Safe to repeat: research fields are refreshed, but your stages, notes, next steps, activity and anything you've typed against a contact are kept. Priorities you've changed are kept too.</p>

        <label className="block border-2 border-dashed border-white/15 hover:border-white/30 rounded-xl p-8 text-center cursor-pointer transition-colors">
          <Upload className="mx-auto text-frost-500 mb-2" size={24} />
          <span className="block text-sm text-white font-inter">{fileName || 'Choose admin-import.json'}</span>
          <input type="file" accept="application/json,.json" onChange={readFile} className="sr-only" />
        </label>

        {data && !result && (
          <div className="mt-6">
            <p className="text-sm text-white font-inter mb-4">Ready to import <strong>{data.companies.length}</strong> companies and <strong>{data.contacts.length}</strong> contacts{data.generated_at ? ` (prepared ${new Date(data.generated_at).toLocaleDateString('en-GB')})` : ''}.</p>
            <button onClick={upload} disabled={busy} className={BUTTON}>{busy && <Loader2 size={14} className="animate-spin" />} {busy ? 'Importing…' : 'Import now'}</button>
          </div>
        )}

        {error && <p className="mt-4 text-sm text-rose-300 font-inter" role="alert">{error}</p>}

        {result && (
          <div className="mt-6 flex items-start gap-3">
            <CheckCircle className="text-emerald-400 shrink-0" size={22} />
            <div>
              <p className="text-white font-inter">Import complete.</p>
              <p className="text-sm text-frost-500 font-inter">{result.companies_created} new companies, {result.companies_updated} updated, {result.contacts} contacts.</p>
              <Link href="/admin/prospects" className="inline-block mt-3 text-sm text-neon-500 hover:underline font-inter">Go to prospects</Link>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
