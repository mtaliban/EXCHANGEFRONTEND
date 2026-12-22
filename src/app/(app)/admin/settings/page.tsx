'use client';

import { useEffect, useState } from 'react';
import {
  getContactSettings, updateContactSettings,
  getProfileGateSettings, updateProfileGateSettings,
  notifyIncompleteProfiles,
} from '@/lib/api';
import { Settings, Shield, Bell, CheckCircle2, AlertTriangle, Loader2, Send } from 'lucide-react';

function Toggle({ enabled, onChange, disabled }: { enabled: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button type="button" disabled={disabled}
      onClick={() => onChange(!enabled)}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-brand-blue focus:ring-offset-2 disabled:opacity-50 ${enabled ? 'bg-brand-blue' : 'bg-brand-grey-300'}`}>
      <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-md transition-transform ${enabled ? 'translate-x-6' : 'translate-x-1'}`} />
    </button>
  );
}

export default function AdminSettingsPage() {
  // ── Contact settings ──
  const [requirePayment, setRequirePayment] = useState(true);
  const [savingContact, setSavingContact] = useState(false);
  const [contactResult, setContactResult] = useState<{ ok: boolean; msg: string } | null>(null);

  // ── Profile gate ──
  const [gateEnabled, setGateEnabled] = useState(false);
  const [gateMessage, setGateMessage] = useState('');
  const [savingGate, setSavingGate] = useState(false);
  const [gateResult, setGateResult] = useState<{ ok: boolean; msg: string } | null>(null);

  // ── Notify incomplete ──
  const [notifying, setNotifying] = useState(false);
  const [notifyResult, setNotifyResult] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    getContactSettings().then((d) => setRequirePayment(d.require_payment)).catch(() => {});
    getProfileGateSettings().then((d) => { setGateEnabled(d.enabled); setGateMessage(d.message || ''); }).catch(() => {});
  }, []);

  async function saveContact() {
    setSavingContact(true); setContactResult(null);
    try {
      await updateContactSettings(requirePayment);
      setContactResult({ ok: true, msg: 'Imehifadhiwa ✓' });
    } catch { setContactResult({ ok: false, msg: 'Imeshindwa kuhifadhi' }); }
    finally { setSavingContact(false); }
  }

  async function saveGate() {
    setSavingGate(true); setGateResult(null);
    try {
      await updateProfileGateSettings({ enabled: gateEnabled, message: gateMessage });
      setGateResult({ ok: true, msg: 'Imehifadhiwa ✓' });
    } catch { setGateResult({ ok: false, msg: 'Imeshindwa kuhifadhi' }); }
    finally { setSavingGate(false); }
  }

  async function sendNotifyIncomplete() {
    setNotifying(true); setNotifyResult(null);
    try {
      const r = await notifyIncompleteProfiles();
      setNotifyResult({ ok: true, msg: `SMS ${r.sent} kati ya watumiaji ${r.total_users} wasiomaliza profile` });
    } catch { setNotifyResult({ ok: false, msg: 'Imeshindwa kutuma' }); }
    finally { setNotifying(false); }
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
          <Toggle enabled={requirePayment} onChange={setRequirePayment} disabled={savingContact} />
        </div>
        <div className="flex items-center gap-3">
          <button onClick={saveContact} disabled={savingContact}
            className="btn-primary text-sm px-4 flex items-center gap-1.5">
            {savingContact ? <Loader2 size={14} className="animate-spin" /> : null}
            Hifadhi
          </button>
          {contactResult && (
            <span className={`text-xs font-semibold flex items-center gap-1 ${contactResult.ok ? 'text-green-600' : 'text-brand-red'}`}>
              {contactResult.ok ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
              {contactResult.msg}
            </span>
          )}
        </div>
      </section>

      {/* ── Profile Gate ── */}
      <section className="bg-white rounded-2xl border border-brand-grey-200 p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2 mb-1">
          <Shield size={18} className="text-orange-500" />
          <h2 className="font-bold text-brand-grey-900">Profile Gate (Lazima Jaza Wasifu)</h2>
        </div>
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-brand-grey-800">Zuia app hadi wasifu ukamilike</div>
            <div className="text-xs text-brand-grey-500 mt-0.5">
              Kama imewashwa: watumiaji hawataweza kutumia app hadi wajaze taarifa zote muhimu.
            </div>
          </div>
          <Toggle enabled={gateEnabled} onChange={setGateEnabled} disabled={savingGate} />
        </div>
        <div>
          <label className="label">Ujumbe wa Profile Gate <span className="text-brand-grey-400 font-normal">(hiari)</span></label>
          <input type="text" className="input text-sm"
            value={gateMessage}
            onChange={(e) => setGateMessage(e.target.value)}
            placeholder="Tafadhali kamilisha taarifa zako ili uweze kutumia mfumo."
            maxLength={300}
          />
        </div>
        <div className="flex items-center gap-3">
          <button onClick={saveGate} disabled={savingGate}
            className="btn-primary text-sm px-4 flex items-center gap-1.5">
            {savingGate ? <Loader2 size={14} className="animate-spin" /> : null}
            Hifadhi
          </button>
          {gateResult && (
            <span className={`text-xs font-semibold flex items-center gap-1 ${gateResult.ok ? 'text-green-600' : 'text-brand-red'}`}>
              {gateResult.ok ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
              {gateResult.msg}
            </span>
          )}
        </div>
      </section>

      {/* ── Notify Incomplete Profiles ── */}
      <section className="bg-white rounded-2xl border border-brand-grey-200 p-5 shadow-sm space-y-3">
        <div className="flex items-center gap-2 mb-1">
          <Bell size={18} className="text-amber-500" />
          <h2 className="font-bold text-brand-grey-900">Arifu Wasifu Usio Kamili</h2>
        </div>
        <p className="text-sm text-brand-grey-600">
          Tuma SMS kwa watumiaji wote ambao hawajakamilisha taarifa zao (profile_complete = false).
        </p>
        <div className="flex items-center gap-3">
          <button onClick={sendNotifyIncomplete} disabled={notifying}
            className="btn-primary text-sm px-4 flex items-center gap-1.5">
            {notifying ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
            Tuma SMS
          </button>
          {notifyResult && (
            <span className={`text-xs font-semibold flex items-center gap-1 ${notifyResult.ok ? 'text-green-600' : 'text-brand-red'}`}>
              {notifyResult.ok ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
              {notifyResult.msg}
            </span>
          )}
        </div>
      </section>
    </div>
  );
}
