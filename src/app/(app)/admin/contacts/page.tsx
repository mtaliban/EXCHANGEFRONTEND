'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { getAdminContacts, bustGetCache, previewContactsSms, sendContactsSms, extractErrorMessage } from '@/lib/api';
import { useT } from '@/lib/i18n';
import { parseServerDate } from '@/lib/dates';
import {
  Phone, MessageSquare, Globe, Clock, Filter,
  Users, TrendingUp, ChevronRight, ChevronDown,
} from 'lucide-react';
import Spinner from '@/components/Spinner';

const CONTACT_CONFIG: Record<string, { icon: any; color: string; label: string; bg: string }> = {
  call:    { icon: Phone,         color: 'text-green-700',   bg: 'bg-green-50 border-green-200',   label: 'Simu' },
  sms:     { icon: MessageSquare, color: 'text-blue-700',    bg: 'bg-blue-50 border-blue-200',     label: 'SMS' },
  whatsapp:{ icon: Globe,         color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200', label: 'WhatsApp' },
};

const ELIMU: Record<string, string> = {
  certificate: 'Cheti', diploma: 'Diploma', degree: 'Shahada',
  masters: 'Uzamili', phd: 'PhD', primary: 'Msingi', secondary: 'Sekondari',
};

function UserPanel({ label, accent, u, prefix }: { label: string; accent: 'grey' | 'blue'; u: any; prefix: string }) {
  const bg = accent === 'blue' ? 'bg-brand-blue-50' : 'bg-brand-grey-50';
  const hd = accent === 'blue' ? 'text-brand-blue font-semibold' : 'text-brand-grey-500 font-semibold';
  const dests: string[] = u[`${prefix}destinations`] || [];
  return (
    <div className={`${bg} px-3 py-2.5 space-y-1`}>
      <div className={`text-[9px] uppercase tracking-wider ${hd} mb-1`}>{label}</div>
      <div className="font-bold text-brand-grey-900 text-[13px] leading-snug">{u[`${prefix}full_name`] || '—'}</div>
      <div className="text-[11px] text-brand-grey-600">{u[`${prefix}cadre`] || '—'}</div>
      {/* Kituo cha sasa */}
      <div className="text-[11px] text-brand-grey-700 flex items-center gap-1 flex-wrap">
        <span className="font-semibold">Yuko:</span>
        <span>{u[`${prefix}region`] || '—'}{u[`${prefix}district`] ? ` · ${u[`${prefix}district`]}` : ''}{u[`${prefix}facility`] ? ` · ${u[`${prefix}facility`]}` : ''}</span>
      </div>
      {/* Anataka kwenda */}
      {dests.length > 0 && (
        <div className="text-[11px] text-brand-grey-700 flex items-center gap-1 flex-wrap">
          <span className="font-semibold">Kwenda:</span>
          <span>{dests.join(' / ')}</span>
        </div>
      )}
      {/* Ngazi + Elimu */}
      <div className="flex flex-wrap gap-1.5 mt-1">
        {u[`${prefix}salary_grade`] && (
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 font-semibold">
            {u[`${prefix}salary_grade`]}
          </span>
        )}
        {u[`${prefix}education_level`] && (
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 font-semibold">
            {ELIMU[u[`${prefix}education_level`]] || u[`${prefix}education_level`]}
          </span>
        )}
        <span className={`text-[10px] px-1.5 py-0.5 rounded-full border font-semibold ${
          u[`${prefix}has_match`] === 'amepata'
            ? 'bg-green-50 text-green-700 border-green-200'
            : 'bg-amber-50 text-amber-700 border-amber-200'
        }`}>
          {u[`${prefix}has_match`] === 'amepata' ? '✓ Amepata' : '✗ Hajapata'}
        </span>
        <span className={`text-[10px] px-1.5 py-0.5 rounded-full border font-semibold ${
          u[`${prefix}is_verified`]
            ? 'bg-green-50 text-green-700 border-green-200'
            : 'bg-red-50 text-red-600 border-red-200'
        }`}>
          {u[`${prefix}is_verified`] ? '✓ Amelipa' : '✗ Hajalipia'}
        </span>
      </div>
    </div>
  );
}

export default function AdminContactsPage() {
  const t = useT();
  const [contacts, setContacts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [sseConnected, setSseConnected] = useState(false);
  const lastEvent = useRef(0);
  const PAGE_SIZE = 20;

  const loadContacts = useCallback(async (bust = false) => {
    try {
      const data = await getAdminContacts(300, bust);
      setContacts(data.contacts || []);
    } catch { /* */ } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadContacts(true); }, [loadContacts]);

  // Real-time SSE — admin live events
  useEffect(() => {
    const raw = localStorage.getItem('kv_auth');
    if (!raw) return;
    let token: string | null = null;
    try { token = JSON.parse(raw)?.state?.token || null; } catch {}
    if (!token) return;
    let stopped = false;
    let retry: any = null;
    let aborter: AbortController | null = null;

    async function connect() {
      try {
        aborter = new AbortController();
        const res = await fetch(`/admin/live-events?token=${token}`, { signal: aborter.signal });
        if (!res.ok || !res.body) throw new Error('sse failed');
        setSseConnected(true);
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        while (!stopped) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let idx;
          while ((idx = buffer.indexOf('\n\n')) !== -1) {
            const chunk = buffer.slice(0, idx);
            buffer = buffer.slice(idx + 2);
            const line = chunk.split('\n').find((l) => l.startsWith('data: '));
            if (line) {
              const now = Date.now();
              if (now - lastEvent.current > 1500) {
                lastEvent.current = now;
                bustGetCache();
                loadContacts(true);
              }
            }
          }
        }
      } catch { /* */ }
      if (!stopped) {
        setSseConnected(false);
        retry = setTimeout(connect, 3000);
      }
    }
    connect();
    return () => { stopped = true; aborter?.abort(); if (retry) clearTimeout(retry); setSseConnected(false); };
  }, [loadContacts]);

  // Filter + search
  const filtered = contacts.filter((c) => {
    if (filterType && c.contact_type !== filterType) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        (c.from_full_name || '').toLowerCase().includes(q) ||
        (c.to_full_name || '').toLowerCase().includes(q) ||
        (c.from_phone || '').includes(q) ||
        (c.to_phone || '').includes(q)
      );
    }
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  // Stats
  const stats = {
    total: contacts.length,
    calls: contacts.filter((c) => c.contact_type === 'call').length,
    sms: contacts.filter((c) => c.contact_type === 'sms').length,
    whatsapp: contacts.filter((c) => c.contact_type === 'whatsapp').length,
  };

  // ── SMS Panel state ───────────────────────────────────────────────────────
  const [smsOpen, setSmsOpen] = useState(false);
  const [smsPeriod, setSmsPeriod] = useState('all');
  const [smsContactType, setSmsContactType] = useState('');
  const [smsMessage, setSmsMessage] = useState('');
  const [smsLink, setSmsLink] = useState('');
  const [smsPreview, setSmsPreview] = useState<{ count: number; phone_count: number } | null>(null);
  const [smsPreviewing, setSmsPreviewing] = useState(false);
  const [smsSending, setSmsSending] = useState(false);
  const [smsSendResult, setSmsSendResult] = useState<string | null>(null);
  const [smsSendError, setSmsSendError] = useState<string | null>(null);

  async function handleSmsPreview() {
    setSmsPreviewing(true);
    setSmsPreview(null);
    setSmsSendResult(null);
    setSmsSendError(null);
    try {
      const res = await previewContactsSms({
        period: smsPeriod,
        ...(smsContactType ? { contact_type: smsContactType } : {}),
      });
      setSmsPreview(res);
    } catch (e) {
      setSmsSendError(extractErrorMessage(e, 'Imeshindikana kupata idadi'));
    } finally {
      setSmsPreviewing(false);
    }
  }

  async function handleSmsSend() {
    if (!smsMessage.trim() || smsMessage.trim().length < 3) return;
    setSmsSending(true);
    setSmsSendResult(null);
    setSmsSendError(null);
    try {
      const res = await sendContactsSms({
        period: smsPeriod,
        ...(smsContactType ? { contact_type: smsContactType } : {}),
        message: smsMessage.trim(),
        ...(smsLink.trim() ? { link: smsLink.trim() } : {}),
      });
      setSmsSendResult(`SMS ${res.sent} zimetumwa kwa watu ${res.recipients}`);
      setSmsPreview(null);
    } catch (e) {
      setSmsSendError(extractErrorMessage(e, 'Imeshindikana kutuma SMS'));
    } finally {
      setSmsSending(false);
    }
  }

  function formatTime(ts: string) {
    if (!ts) return '—';
    const d = parseServerDate(ts) || new Date(ts);
    return d.toLocaleString('sw-TZ', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  if (loading) return <div className="p-10"><Spinner label={t('msg.loading')} /></div>;

  return (
    <div className="p-4 md:p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-2xl font-bold text-brand-grey-900 flex items-center gap-2">
          <Phone size={22} className="text-brand-blue" />
          Waliopigiana
          <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full border ${sseConnected ? 'bg-green-50 text-green-600 border-green-300' : 'bg-brand-grey-50 text-brand-grey-400 border-brand-grey-200'}`}>
            <span className={`w-2 h-2 rounded-full ${sseConnected ? 'bg-green-500 animate-pulse' : 'bg-brand-grey-300'}`} />
            {sseConnected ? 'LIVE' : 'Offline'}
          </span>
        </h1>
        <span className="text-xs font-semibold text-brand-grey-500">{filtered.length} / {contacts.length}</span>
      </div>

      {/* Stats — compact chips kama payments page */}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setFilterType('')}
          className={`inline-flex items-center gap-2 border rounded-full px-3 py-1.5 transition ${filterType === '' ? 'bg-brand-blue-50 border-brand-blue text-brand-blue' : 'bg-white border-brand-grey-200 text-brand-grey-600 hover:border-brand-blue'}`}>
          <TrendingUp size={13} className={filterType === '' ? 'text-brand-blue' : 'text-brand-grey-400'} />
          <span className="text-xs font-bold">{stats.total}</span>
          <span className="text-[10px]">Zote</span>
        </button>
        <button type="button" onClick={() => setFilterType(filterType === 'call' ? '' : 'call')}
          className={`inline-flex items-center gap-2 border rounded-full px-3 py-1.5 transition ${filterType === 'call' ? CONTACT_CONFIG.call.bg + ' ' + CONTACT_CONFIG.call.color + ' border' : 'bg-white border-brand-grey-200 text-brand-grey-600 hover:border-green-300'}`}>
          <Phone size={13} />
          <span className="text-xs font-bold">{stats.calls}</span>
          <span className="text-[10px]">Simu</span>
        </button>
        <button type="button" onClick={() => setFilterType(filterType === 'sms' ? '' : 'sms')}
          className={`inline-flex items-center gap-2 border rounded-full px-3 py-1.5 transition ${filterType === 'sms' ? CONTACT_CONFIG.sms.bg + ' ' + CONTACT_CONFIG.sms.color + ' border' : 'bg-white border-brand-grey-200 text-brand-grey-600 hover:border-blue-300'}`}>
          <MessageSquare size={13} />
          <span className="text-xs font-bold">{stats.sms}</span>
          <span className="text-[10px]">SMS</span>
        </button>
        <button type="button" onClick={() => setFilterType(filterType === 'whatsapp' ? '' : 'whatsapp')}
          className={`inline-flex items-center gap-2 border rounded-full px-3 py-1.5 transition ${filterType === 'whatsapp' ? CONTACT_CONFIG.whatsapp.bg + ' ' + CONTACT_CONFIG.whatsapp.color + ' border' : 'bg-white border-brand-grey-200 text-brand-grey-600 hover:border-emerald-300'}`}>
          <Globe size={13} />
          <span className="text-xs font-bold">{stats.whatsapp}</span>
          <span className="text-[10px]">WhatsApp</span>
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <input type="text" className="input text-xs py-1.5 w-full pl-8"
          placeholder="Tafuta kwa jina au namba ya simu..."
          value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <Filter size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-brand-grey-400" />
      </div>

      {/* ─── Cards (mobile + desktop) ─── */}
      {pageItems.length === 0 ? (
        <div className="bg-white rounded-2xl border border-brand-grey-200 p-8 text-center">
          <Phone size={28} className="mx-auto text-brand-grey-300 mb-2" />
          <p className="text-sm text-brand-grey-500 font-medium">Hakuna mawasiliano bado</p>
          <p className="text-[11px] text-brand-grey-400 mt-1">Watumiaji wataonekana hapa wanapotuma SIMU, SMS, au WhatsApp</p>
        </div>
      ) : (
        <div className="space-y-3">
          {pageItems.map((c, i) => {
            const ci = CONTACT_CONFIG[c.contact_type] || CONTACT_CONFIG.call;
            const Icon = ci.icon;
            return (
              <div key={c.call_id} className="bg-white rounded-2xl border border-brand-grey-200 shadow-sm overflow-hidden">
                {/* Header row */}
                <div className="flex items-center justify-between gap-2 px-3 py-2 bg-brand-grey-50 border-b border-brand-grey-100">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-brand-grey-400">{(safePage - 1) * PAGE_SIZE + i + 1}</span>
                    <span className={`inline-flex items-center gap-1 text-[11px] px-2.5 py-0.5 rounded-full font-semibold border ${ci.bg} ${ci.color}`}>
                      <Icon size={10} /> {ci.label}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] text-brand-grey-400">
                    <Clock size={10} /> {formatTime(c.initiated_at)}
                  </span>
                </div>
                {/* User panels */}
                <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-brand-grey-100">
                  {/* Mtumaji */}
                  <UserPanel label="Mtumaji" accent="grey" u={c} prefix="from_" />
                  {/* Mpokeaji */}
                  <UserPanel label="Mpokeaji" accent="blue" u={c} prefix="to_" />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination — numbers + Next */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-1 pt-2 flex-wrap">
          {Array.from({ length: totalPages }, (_, i) => i + 1).slice(0, 10).map((n) => (
            <button key={n} onClick={() => setPage(n)}
              className={`inline-flex items-center justify-center min-w-[32px] h-8 rounded-full text-xs font-bold transition ${
                n === safePage
                  ? 'bg-brand-blue text-white border border-brand-blue'
                  : 'border border-brand-grey-200 text-brand-grey-600 hover:border-brand-blue hover:text-brand-blue'
              }`}>
              {n}
            </button>
          ))}
          {totalPages > 10 && <span className="text-brand-grey-400 text-xs">...</span>}
          <button disabled={safePage >= totalPages} onClick={() => setPage(safePage + 1)}
            className="inline-flex items-center justify-center h-8 px-3 rounded-full border border-brand-grey-200 text-brand-grey-600 text-xs font-bold disabled:opacity-40 hover:border-brand-blue hover:text-brand-blue transition gap-1">
            {t('board.next')} <ChevronRight size={14} />
          </button>
        </div>
      )}

      {/* ─── SMS Panel ─── */}
      <div className="bg-white rounded-2xl border border-brand-grey-200 shadow-sm overflow-hidden">
        {/* Toggle header */}
        <button
          type="button"
          onClick={() => setSmsOpen((v) => !v)}
          className="w-full flex items-center justify-between px-4 py-3 hover:bg-brand-blue-50 transition"
        >
          <span className="text-sm font-bold text-brand-grey-900 flex items-center gap-2">
            <MessageSquare size={16} className="text-brand-blue" />
            Tuma SMS kwa Waliopigiana
          </span>
          <ChevronDown
            size={16}
            className={`text-brand-grey-400 transition-transform ${smsOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {smsOpen && (
          <div className="border-t border-brand-grey-100 px-4 py-4 space-y-4">
            {/* Period chips */}
            <div>
              <p className="text-[11px] font-semibold text-brand-grey-500 uppercase tracking-wider mb-2">Kipindi</p>
              <div className="flex flex-wrap gap-2">
                {[
                  { value: 'all', label: 'Zote' },
                  { value: 'today', label: 'Leo' },
                  { value: 'yesterday', label: 'Jana' },
                  { value: 'this_week', label: 'Wiki hii' },
                  { value: 'this_month', label: 'Mwezi huu' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => { setSmsPeriod(opt.value); setSmsPreview(null); }}
                    className={`text-xs px-3 py-1.5 rounded-full border font-semibold transition ${
                      smsPeriod === opt.value
                        ? 'bg-brand-blue-50 border-brand-blue text-brand-blue'
                        : 'bg-white border-brand-grey-200 text-brand-grey-600 hover:border-brand-blue'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Contact type chips */}
            <div>
              <p className="text-[11px] font-semibold text-brand-grey-500 uppercase tracking-wider mb-2">Aina ya Mawasiliano</p>
              <div className="flex flex-wrap gap-2">
                {[
                  { value: '', label: 'Zote' },
                  { value: 'call', label: 'Simu' },
                  { value: 'sms', label: 'SMS' },
                  { value: 'whatsapp', label: 'WhatsApp' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => { setSmsContactType(opt.value); setSmsPreview(null); }}
                    className={`text-xs px-3 py-1.5 rounded-full border font-semibold transition ${
                      smsContactType === opt.value
                        ? 'bg-brand-blue-50 border-brand-blue text-brand-blue'
                        : 'bg-white border-brand-grey-200 text-brand-grey-600 hover:border-brand-blue'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Preview button + result */}
            <div className="flex items-center gap-3 flex-wrap">
              <button
                type="button"
                onClick={handleSmsPreview}
                disabled={smsPreviewing}
                className="text-xs px-4 py-2 rounded-full border border-brand-blue text-brand-blue font-semibold hover:bg-brand-blue-50 transition disabled:opacity-50 flex items-center gap-2"
              >
                {smsPreviewing && <Spinner />}
                Angalia wangapi
              </button>
              {smsPreview && (
                <span className="text-xs font-bold text-brand-grey-700 bg-brand-grey-50 border border-brand-grey-200 rounded-full px-3 py-1.5">
                  Watu {smsPreview.count} ({smsPreview.phone_count} namba)
                </span>
              )}
            </div>

            {/* Message textarea */}
            <div>
              <label className="text-[11px] font-semibold text-brand-grey-500 uppercase tracking-wider block mb-1">
                Ujumbe <span className="text-red-500">*</span>
              </label>
              <textarea
                className="input w-full text-sm resize-none"
                rows={4}
                maxLength={460}
                placeholder="Andika ujumbe hapa... (hadi herufi 460)"
                value={smsMessage}
                onChange={(e) => setSmsMessage(e.target.value)}
              />
              <p className="text-[10px] text-brand-grey-400 mt-0.5 text-right">{smsMessage.length}/460</p>
            </div>

            {/* Link input */}
            <div>
              <label className="text-[11px] font-semibold text-brand-grey-500 uppercase tracking-wider block mb-1">
                Kiungo (hiari)
              </label>
              <input
                type="url"
                className="input w-full text-sm"
                placeholder="https://..."
                value={smsLink}
                onChange={(e) => setSmsLink(e.target.value)}
                maxLength={300}
              />
            </div>

            {/* Send button */}
            <button
              type="button"
              onClick={handleSmsSend}
              disabled={smsSending || smsMessage.trim().length < 3 || !smsPreview}
              className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {smsSending && <Spinner />}
              Tuma SMS
            </button>

            {/* Result / error */}
            {smsSendResult && (
              <div className="text-sm font-semibold text-green-700 bg-green-50 border border-green-200 rounded-xl px-4 py-3">
                {smsSendResult}
              </div>
            )}
            {smsSendError && (
              <div className="text-sm font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                {smsSendError}
              </div>
            )}
          </div>
        )}
      </div>

      <p className="text-[11px] text-brand-grey-400 text-center">
        Mawasiliano yote (SIMU, SMS, WhatsApp) yanaoneshwa hapa kwa real-time. Bofya aina ya kuichuja.
      </p>
    </div>
  );
}
