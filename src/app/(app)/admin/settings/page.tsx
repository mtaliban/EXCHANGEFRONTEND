'use client';

import { useEffect, useRef, useState } from 'react';
import {
  getContactSettings, updateContactSettings,
  getHasMatchPromptSettings, updateHasMatchPromptSettings,
  getBoardFilterSettings, updateBoardFilterSettings,
  resetHasMatchForPrompt,
} from '@/lib/api';
import { Settings, Shield, CheckCircle2, AlertTriangle, Loader2, Users, RotateCcw } from 'lucide-react';

function Toggle({ enabled, onChange, disabled }: { enabled: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button type="button" disabled={disabled}
      onClick={() => onChange(!enabled)}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-brand-blue focus:ring-offset-2 disabled:opacity-50 ${enabled ? 'bg-brand-blue' : 'bg-brand-grey-300'}`}>
      <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-md transition-transform ${enabled ? 'translate-x-6' : 'translate-x-1'}`} />
    </button>
  );
}

function StatusMsg({ result }: { result: { ok: boolean; msg: string } | null }) {
  if (!result) return null;
  return (
    <span className={`text-xs font-semibold flex items-center gap-1 ${result.ok ? 'text-green-600' : 'text-brand-red'}`}>
      {result.ok ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
      {result.msg}
    </span>
  );
}

export default function AdminSettingsPage() {
  // ── Contact settings ──
  const [requirePayment, setRequirePayment] = useState<boolean | null>(null);
  const [contactPrice, setContactPrice] = useState(2500);
  const [savingContact, setSavingContact] = useState(false);
  const [contactResult, setContactResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const contactTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── has_match prompt ──
  const [hmpEnabled, setHmpEnabled] = useState<boolean | null>(null);
  const [savingHmp, setSavingHmp] = useState(false);
  const [hmpResult, setHmpResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [resetting, setResetting] = useState(false);

  // ── board filter ──
  const [hideWamepata, setHideWamepata] = useState<boolean | null>(null);
  const [savingBf, setSavingBf] = useState(false);
  const [bfResult, setBfResult] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    getContactSettings().then((d: any) => {
      setRequirePayment(d.require_payment);
      if (d.contact_price) setContactPrice(d.contact_price);
    }).catch(() => { setRequirePayment(true); });
    getHasMatchPromptSettings().then((d) => setHmpEnabled(d.enabled)).catch(() => { setHmpEnabled(false); });
    getBoardFilterSettings().then((d) => setHideWamepata(d.hide_wamepata)).catch(() => { setHideWamepata(false); });
  }, []);

  async function saveContact(rp: boolean, price: number) {
    setSavingContact(true); setContactResult(null);
    try {
      await updateContactSettings(rp, price);
      setContactResult({ ok: true, msg: 'Imehifadhiwa ✓' });
      setTimeout(() => setContactResult(null), 3000);
    } catch { setContactResult({ ok: false, msg: 'Imeshindwa kuhifadhi' }); }
    finally { setSavingContact(false); }
  }

  function onTogglePayment(val: boolean) {
    setRequirePayment(val as boolean);
    if (contactTimer.current) clearTimeout(contactTimer.current);
    contactTimer.current = setTimeout(() => saveContact(val, contactPrice), 600);
  }

  function onPriceBlur() {
    saveContact(requirePayment ?? true, contactPrice);
  }

  async function toggleHmp(val: boolean) {
    setHmpEnabled(val);
    setSavingHmp(true); setHmpResult(null);
    try {
      await updateHasMatchPromptSettings(val);
      // Re-fetch kutoka DB ili kuthibitisha imehifadhiwa kweli
      const fresh = await getHasMatchPromptSettings();
      setHmpEnabled(fresh.enabled);
      if (fresh.enabled !== val) {
        setHmpResult({ ok: false, msg: `DB ina ${fresh.enabled ? 'ON' : 'OFF'} — kuhifadhi kumeshindwa` });
      } else {
        setHmpResult({ ok: true, msg: 'Imehifadhiwa ✓' });
        setTimeout(() => setHmpResult(null), 3000);
      }
    } catch (e: any) {
      setHmpResult({ ok: false, msg: `Imeshindwa: ${e?.response?.status ?? 'network'}` });
      // Revert optimistic update
      getHasMatchPromptSettings().then((d) => setHmpEnabled(d.enabled)).catch(() => {});
    }
    finally { setSavingHmp(false); }
  }

  async function doResetHasMatch() {
    if (!window.confirm('Futa majibu yote ya has_match (isipokuwa "amepata") — users wote wataona swali tena. Endelea?')) return;
    setResetting(true);
    try {
      const r = await resetHasMatchForPrompt();
      setHmpResult({ ok: true, msg: `Imefutwa: users ${r.reset_count} wataona swali` });
      setTimeout(() => setHmpResult(null), 5000);
    } catch { setHmpResult({ ok: false, msg: 'Reset imeshindwa' }); }
    finally { setResetting(false); }
  }

  async function toggleBf(val: boolean) {
    setHideWamepata(val);
    setSavingBf(true); setBfResult(null);
    try {
      await updateBoardFilterSettings(val);
      setBfResult({ ok: true, msg: 'Imehifadhiwa ✓' });
      setTimeout(() => setBfResult(null), 3000);
    } catch { setBfResult({ ok: false, msg: 'Imeshindwa kuhifadhi' }); }
    finally { setSavingBf(false); }
  }

  return (
    <div className="p-4 md:p-6 max-w-2xl space-y-6">
      <div className="mb-5">
        <h1 className="text-2xl font-bold text-brand-grey-900 flex items-center gap-2">
          <Settings size={22} className="text-brand-blue" />
          Mipangilio ya Mfumo
        </h1>
        <p className="text-brand-grey-500 text-sm mt-1">
          Dhibiti mipangilio ya jumla ya jukwaa.
        </p>
      </div>

      {/* ── Contact Settings ── */}
      <section className="bg-white rounded-2xl border border-brand-grey-200 p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2 mb-1">
          <Shield size={18} className="text-brand-blue" />
          <h2 className="font-bold text-brand-grey-900">Ruhusa ya Mawasiliano</h2>
        </div>
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-brand-grey-800">Lazima alipie kupata namba</div>
            <div className="text-xs text-brand-grey-500 mt-0.5">
              Kama imewashwa: watumiaji wanahitaji kuthibitisha malipo kabla ya kupata namba za wengine.
            </div>
          </div>
          <div className="flex items-center gap-2">
            {savingContact && <Loader2 size={13} className="animate-spin text-brand-grey-400" />}
            {requirePayment === null
              ? <div className="h-6 w-11 rounded-full bg-brand-grey-200 animate-pulse" />
              : <Toggle enabled={requirePayment} onChange={onTogglePayment} disabled={savingContact} />}
          </div>
        </div>
        {requirePayment && (
          <div className="flex items-center gap-3">
            <label className="text-sm font-semibold text-brand-grey-700 whitespace-nowrap">Bei ya Malipo (TZS)</label>
            <input
              type="number" min={100} step={100}
              className="input text-sm w-32"
              value={contactPrice}
              onChange={(e) => setContactPrice(Number(e.target.value))}
              onBlur={onPriceBlur}
            />
            <StatusMsg result={contactResult} />
          </div>
        )}
        {!requirePayment && <StatusMsg result={contactResult} />}
      </section>

      {/* ── has_match Prompt ── */}
      <section className="bg-white rounded-2xl border border-brand-grey-200 p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2 mb-1">
          <Users size={18} className="text-green-600" />
          <h2 className="font-bold text-brand-grey-900">Swali la Kupata Mwenzi</h2>
        </div>
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-brand-grey-800">Uliza &quot;Umepata mtu wa kubadilishana?&quot; akiingia</div>
            <div className="text-xs text-brand-grey-500 mt-0.5">
              Kama imewashwa: watumiaji wanaoingia kwa mara ya kwanza wataulizwa kama wamepata mtu wa kubadilishana.
            </div>
          </div>
          <div className="flex items-center gap-2">
            {savingHmp && <Loader2 size={13} className="animate-spin text-brand-grey-400" />}
            {hmpEnabled === null
              ? <div className="h-6 w-11 rounded-full bg-brand-grey-200 animate-pulse" />
              : <Toggle enabled={hmpEnabled} onChange={toggleHmp} disabled={savingHmp} />}
          </div>
        </div>
        <StatusMsg result={hmpResult} />
        <div className="pt-1 border-t border-brand-grey-100">
          <div className="text-xs text-brand-grey-500 mb-2">
            Users ambao wameshaweka jibu (hajapata/hajajibu) wataonekana kama wameshaulizwa. Bonyeza hapa kuwarudishia swali wote:
          </div>
          <button
            onClick={doResetHasMatch}
            disabled={resetting}
            className="flex items-center gap-2 text-xs font-semibold text-orange-600 border border-orange-200 bg-orange-50 hover:bg-orange-100 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
          >
            {resetting ? <Loader2 size={13} className="animate-spin" /> : <RotateCcw size={13} />}
            Reset majibu — wote waone swali tena (isipokuwa walioweka &quot;Nimepata&quot;)
          </button>
        </div>
      </section>

      {/* ── Board Filter ── */}
      <section className="bg-white rounded-2xl border border-brand-grey-200 p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2 mb-1">
          <Shield size={18} className="text-purple-500" />
          <h2 className="font-bold text-brand-grey-900">Chujio la Dashboard (Wamepata)</h2>
        </div>
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-brand-grey-800">Ficha waliokwisha pata kutoka dashboard</div>
            <div className="text-xs text-brand-grey-500 mt-0.5">
              Kama imewashwa: watumiaji walioweka &quot;Nimepata mtu&quot; hawataonekana kwenye orodha ya dashboard ya wengine.
            </div>
          </div>
          <div className="flex items-center gap-2">
            {savingBf && <Loader2 size={13} className="animate-spin text-brand-grey-400" />}
            {hideWamepata === null
              ? <div className="h-6 w-11 rounded-full bg-brand-grey-200 animate-pulse" />
              : <Toggle enabled={hideWamepata} onChange={toggleBf} disabled={savingBf} />}
          </div>
        </div>
        <StatusMsg result={bfResult} />
      </section>
    </div>
  );
}
