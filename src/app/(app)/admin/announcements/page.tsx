'use client';

import { useEffect, useRef, useState } from 'react';
import {
  sendAnnouncement, previewAnnouncement, adminListAnnouncements, adminUsers,
  adminDeleteAnnouncement, adminResendAnnouncement, adminDeleteAllAnnouncements,
  extractErrorMessage,
  type AnnouncementPayload,
} from '@/lib/api';
import { conversationTime } from '@/lib/dates';
import { useT } from '@/lib/i18n';
import { API_URL } from '@/lib/config';
import {
  MessageSquare, Send, Trash2, RefreshCw, Users, Clock, User, Search,
  CheckCircle2, AlertTriangle, Loader2, ChevronLeft, ChevronRight, Link2,
  Filter, Calendar, ChevronDown, ChevronUp,
} from 'lucide-react';

// ── Sub-audience options per idara ─────────────────────────────────────────
type SubOpt =
  | { type: 'sector'; value: string; label: string }
  | { type: 'cadres'; values: string[]; label: string }
  | { type: 'audiences'; values: string[]; label: string }   // sets multiple audience values
  | { type: 'audience'; value: string; label: string };       // switches main audience

const SUB_OPTS: Record<string, SubOpt[]> = {
  health: [
    { type: 'sector', value: '', label: 'Zote (Afya)' },
    { type: 'sector', value: 'wizara_afya', label: 'Wizara ya Afya' },
    { type: 'sector', value: 'tamisemi', label: 'TAMISEMI' },
  ],
  education: [
    { type: 'cadres', values: [], label: 'Zote (Msingi/Sek/Lab)' },
    { type: 'cadres', values: ['TEACHER_PRIMARY', 'TEACHER_SPECIAL'], label: 'Elimu ya Msingi' },
    { type: 'cadres', values: ['TEACHER_SECONDARY'], label: 'Elimu ya Sekondari' },
    { type: 'cadres', values: ['LAB_TECH_SCHOOL'], label: 'Lab Tech (Shule)' },
    { type: 'audience', value: 'higher_edu', label: '🎓 Elimu ya Juu' },
  ],
  higher_edu: [
    { type: 'audiences', values: ['tcu', 'nactvet', 'veta'], label: 'Zote (Elimu ya Juu)' },
    { type: 'audiences', values: ['tcu'], label: 'TCU' },
    { type: 'audiences', values: ['nactvet'], label: 'NACTVET' },
    { type: 'audiences', values: ['veta'], label: 'VETA' },
  ],
  kilimo: [
    { type: 'cadres', values: [], label: 'Zote (Kilimo)' },
    { type: 'cadres', values: ['AFISA_KILIMO'], label: 'Afisa Kilimo' },
    { type: 'cadres', values: ['AFISA_MIFUGO'], label: 'Afisa Mifugo' },
    { type: 'cadres', values: ['BVM'], label: 'Bwana Mifugo (BVM)' },
    { type: 'cadres', values: ['AFISA_UVUVI'], label: 'Afisa Uvuvi' },
    { type: 'cadres', values: ['AFISA_USHIRIKA'], label: 'Afisa Ushirika' },
    { type: 'cadres', values: ['MHANDISI_KILIMO'], label: 'Mhandisi Kilimo' },
    { type: 'cadres', values: ['AFISA_MAZINGIRA'], label: 'Afisa Mazingira' },
    { type: 'cadres', values: ['MTAALAMU_MBEGU'], label: 'Mtaalamu Mbegu' },
  ],
  public_service: [
    { type: 'cadres', values: [], label: 'Zote (Umma)' },
    { type: 'cadres', values: ['VEO'], label: 'VEO' },
    { type: 'cadres', values: ['MEO'], label: 'MEO' },
    { type: 'cadres', values: ['WEO'], label: 'WEO' },
    { type: 'cadres', values: ['HRO'], label: 'HRO' },
    { type: 'cadres', values: ['AO'], label: 'AO' },
  ],
};

// Idara zilizo na sub-options (single-select)
const SINGLE_AUD_WITH_SUBS = Object.keys(SUB_OPTS);

// Main audience chips (fixed order)
const MAIN_AUDS = [
  { v: 'all', label: 'Wote' },
  { v: 'health', label: 'Afya' },
  { v: 'education', label: 'Elimu (Msingi/Sek)' },
  { v: 'tcu', label: 'TCU' },
  { v: 'nactvet', label: 'NACTVET' },
  { v: 'veta', label: 'VETA' },
  { v: 'kilimo', label: 'Kilimo & Ufugaji' },
  { v: 'public_service', label: 'Watumishi wa Umma' },
  { v: 'user', label: 'Mtu Mmoja' },
];

const QUICK_LINKS = [
  { label: 'Malizia Wasifu', url: '/profile' },
  { label: 'Dashboard', url: '/dashboard' },
];

function useLiveDepts() {
  useEffect(() => {
    let aborter: AbortController | null = null;
    let retry: any = null;
    let stopped = false;
    async function connect() {
      try {
        const raw = localStorage.getItem('kv_auth');
        let token: string | null = null;
        try { token = raw ? (JSON.parse(raw)?.state?.token || null) : null; } catch {}
        aborter = new AbortController();
        const res = await fetch(`${API_URL}/admin/live-events`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          signal: aborter.signal,
        });
        if (!res.ok || !res.body) throw new Error('failed');
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buf = '';
        while (!stopped) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += decoder.decode(value, { stream: true });
          let idx;
          while ((idx = buf.indexOf('\n\n')) !== -1) { buf = buf.slice(idx + 2); }
        }
      } catch {}
      if (!stopped) retry = setTimeout(connect, 3000);
    }
    connect();
    return () => { stopped = true; aborter?.abort(); if (retry) clearTimeout(retry); };
  }, []);
}

export default function AdminAnnouncementsPage() {
  const t = useT();
  useLiveDepts();

  // Ujumbe
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [link, setLink] = useState('');

  // Walengwa — single-select kuu, kisha sub
  const [audience, setAudience] = useState<string>('all');
  const [subOpt, setSubOpt] = useState<SubOpt | null>(null);

  // User mmoja
  const [targetUser, setTargetUser] = useState('');
  const [targetUserId, setTargetUserId] = useState('');
  const [targetName, setTargetName] = useState('');
  const [results, setResults] = useState<any[] | null>(null);

  // Vichujio vya ziada
  const [registeredFrom, setRegisteredFrom] = useState('');
  const [registeredTo, setRegisteredTo] = useState('');
  const [hasMatchFilter, setHasMatchFilter] = useState('');
  const [isVerifiedFilter, setIsVerifiedFilter] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  // UI state
  const [sending, setSending] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [previewCount, setPreviewCount] = useState<number | null>(null);
  const [result, setResult] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [list, setList] = useState<any[]>([]);
  const [historyPage, setHistoryPage] = useState(1);
  const PAGE_SIZE = 6;
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deletingAll, setDeletingAll] = useState(false);

  async function reload() {
    try { const d = await adminListAnnouncements(); setList(d.announcements); } catch {}
  }
  useEffect(() => { reload(); }, []);

  // User search
  useEffect(() => {
    if (audience !== 'user' || targetUser.trim().length < 2) { setResults(null); return; }
    const id = setTimeout(async () => {
      try {
        const d = await adminUsers({ q: targetUser.trim(), limit: 10 }, true);
        setResults(d.users || []); setTargetName('');
      } catch { setTargetName(t('ann.search_error')); }
    }, 350);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetUser, audience]);

  function pickUser(u: any) {
    setTargetUserId(u._id);
    setTargetName(`${u.full_name} (${u.phone_primary})`);
    setResults(null);
  }

  function pickAudience(v: string) {
    setAudience(v);
    setSubOpt(null);
    setPreviewCount(null);
  }

  function buildPayload(): AnnouncementPayload {
    const payload: AnnouncementPayload = {
      title: title.trim(),
      message: message.trim(),
      channels: ['sms'],
    };
    if (link.trim()) payload.link = link.trim();

    if (audience === 'user') {
      payload.audience = 'user';
      payload.audiences = ['user'];
      payload.target_user_id = targetUserId;
    } else if (audience === 'all') {
      payload.audience = 'all';
      payload.audiences = ['all'];
    } else if (audience === 'higher_edu') {
      if (subOpt?.type === 'audiences') {
        payload.audiences = subOpt.values;
        payload.audience = subOpt.values[0];
      } else {
        payload.audiences = ['tcu', 'nactvet', 'veta'];
        payload.audience = 'tcu';
      }
    } else {
      payload.audience = audience;
      payload.audiences = [audience];
    }

    // Sub-audience (sector / cadres filters — not for higher_edu/user/all)
    if (subOpt && audience !== 'higher_edu') {
      if (subOpt.type === 'sector' && (subOpt as any).value) {
        payload.employment_sector_filter = (subOpt as any).value;
      } else if (subOpt.type === 'cadres' && (subOpt as any).values?.length > 0) {
        payload.cadre_codes_filter = (subOpt as any).values;
      }
    }

    // Vichujio vya ziada
    if (registeredFrom) payload.registered_from = registeredFrom;
    if (registeredTo) payload.registered_to = registeredTo;
    if (hasMatchFilter) payload.has_match_filter = hasMatchFilter;
    if (isVerifiedFilter === 'true') payload.is_verified_filter = true;
    if (isVerifiedFilter === 'false') payload.is_verified_filter = false;

    return payload;
  }

  async function preview() {
    if (!title.trim() || !message.trim()) return;
    setPreviewing(true); setPreviewCount(null);
    try { const r = await previewAnnouncement(buildPayload()); setPreviewCount(r.count); }
    catch { setPreviewCount(null); }
    finally { setPreviewing(false); }
  }

  async function submit() {
    if (!title.trim() || !message.trim()) return;
    if (audience === 'user' && !targetUserId) return;
    setSending(true); setResult(null);
    try {
      const res = await sendAnnouncement(buildPayload());
      const smsSent = res.sms_sent ?? res.sent_to;
      if ('sms_sent' in res && res.sms_sent === 0 && res.sent_to > 0) {
        setResult({ type: 'error', msg: `⚠️ Tangazo limehifadhiwa kwa ${res.sent_to} watu lakini SMS 0 zilitumwa — angalia salio la Africa's Talking.` });
      } else {
        setResult({ type: 'success', msg: `✅ SMS ${smsSent} zimetumwa (walengwa ${res.sent_to})` });
      }
      setTitle(''); setMessage(''); setLink('');
      setTargetName(''); setTargetUserId(''); setResults(null);
      setAudience('all'); setSubOpt(null);
      setRegisteredFrom(''); setRegisteredTo('');
      setHasMatchFilter(''); setIsVerifiedFilter('');
      setPreviewCount(null);
      reload();
    } catch (e: any) {
      setResult({ type: 'error', msg: extractErrorMessage(e, 'Imeshindwa kutuma SMS — jaribu tena') });
    } finally { setSending(false); }
  }

  async function resend(a: any) {
    setBusyId(a.announcement_id);
    try {
      const res = await adminResendAnnouncement(a.announcement_id);
      setResult({ type: 'success', msg: `SMS ${res.sent_to} walengwa` });
      reload();
    } catch (e: any) { setResult({ type: 'error', msg: extractErrorMessage(e, 'Imeshindwa kutuma tena') }); }
    finally { setBusyId(null); }
  }

  async function del(a: any) {
    setBusyId(a.announcement_id);
    try {
      await adminDeleteAnnouncement(a.announcement_id);
      setList((prev) => prev.filter((x) => x.announcement_id !== a.announcement_id));
    } catch { } finally { setBusyId(null); }
  }

  async function deleteAll() {
    if (!confirm('Futa matangazo YOTE? Haitaweza kurudishwa.')) return;
    setDeletingAll(true);
    try {
      const res = await adminDeleteAllAnnouncements();
      setList([]);
      setResult({ type: 'success', msg: `Matangazo ${res.deleted} yamefutwa` });
    } catch { setResult({ type: 'error', msg: 'Imeshindwa kufuta' }); }
    finally { setDeletingAll(false); }
  }

  const hasFilters = !!(registeredFrom || registeredTo || hasMatchFilter || isVerifiedFilter);

  return (
    <div className="p-4 md:p-6 max-w-3xl">
      <div className="mb-5">
        <h1 className="text-2xl font-bold text-brand-grey-900 flex items-center gap-2">
          <MessageSquare size={22} className="text-brand-blue" />
          Tuma SMS kwa Watumiaji
        </h1>
        <p className="text-brand-grey-500 text-sm mt-1">
          SMS zitatumwa moja kwa moja kwa simu za watumiaji kupitia Africa&apos;s Talking.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-brand-grey-200 p-4 md:p-5 space-y-4 shadow-sm">

        {/* Kichwa + Ujumbe */}
        <div>
          <label className="label">{t('ann.title_label')}</label>
          <input className="input" value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Mfano: Kumbusho la Kujisajili" maxLength={120} />
        </div>

        <div>
          <label className="label flex items-center justify-between">
            <span>Ujumbe wa SMS</span>
            <span className={`text-[11px] font-semibold ${message.length > 160 ? 'text-orange-600' : 'text-brand-grey-400'}`}>
              {message.length}/460 · {Math.ceil((message.length || 1) / 160)} SMS
            </span>
          </label>
          <textarea className="input min-h-[90px] resize-none" value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Ujumbe utakaotumwa kwa SMS (160 herufi = SMS moja)"
            maxLength={460} />
        </div>

        {/* Link */}
        <div>
          <label className="label flex items-center gap-1.5">
            <Link2 size={13} className="text-brand-grey-400" />
            Kiungo (Link)
            <span className="text-brand-grey-400 font-normal text-[11px]">— itaongezwa mwishoni mwa SMS (hiari)</span>
          </label>
          <input type="url" className="input text-sm" value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="https://esstranfer.com/..." maxLength={300} />
          <div className="flex flex-wrap gap-1.5 mt-1.5">
            <span className="text-[10px] text-brand-grey-400 self-center">Haraka:</span>
            {QUICK_LINKS.map((ql) => (
              <button key={ql.url} type="button"
                onClick={() => setLink(`https://esstranfer.com${ql.url}`)}
                className="text-[10px] px-2 py-0.5 rounded-full border border-brand-blue-200 text-brand-blue-700 bg-brand-blue-50 hover:bg-brand-blue-100 transition font-semibold">
                {ql.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Walengwa ── */}
        <div className="space-y-2">
          <label className="label">Walengwa — chagua idara</label>
          <div className="flex flex-wrap gap-1.5">
            {MAIN_AUDS.map((o) => (
              <button key={o.v} type="button" onClick={() => pickAudience(o.v)}
                className={`text-[11px] px-2.5 py-1 rounded-full font-semibold transition border ${
                  audience === o.v || (o.v === 'education' && audience === 'higher_edu')
                    ? 'bg-brand-blue text-white border-brand-blue'
                    : 'border-brand-grey-200 text-brand-grey-600 hover:border-brand-blue hover:bg-brand-blue-50'
                }`}>
                {o.label}
              </button>
            ))}
          </div>

          {/* Sub-audience chips — level 1 (education chips, plus Elimu ya Juu when in higher_edu) */}
          {(SUB_OPTS[audience] || audience === 'higher_edu') && (
            <div className="pl-2 border-l-2 border-brand-blue-200 ml-1 space-y-2">
              {/* Education chips shown when in higher_edu mode too (so context is visible) */}
              {(audience === 'education' || audience === 'higher_edu') && (
                <div>
                  <div className="text-[10px] text-brand-grey-500 mb-1 font-semibold uppercase tracking-wider">
                    Aina ya Elimu ↓
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {SUB_OPTS.education.map((so, i) => {
                      const isActive = (() => {
                        if (so.type === 'audience') return audience === so.value;
                        if (audience === 'higher_edu') return false;
                        return subOpt === so || (!subOpt && i === 0);
                      })();
                      return (
                        <button key={i} type="button"
                          onClick={() => {
                            if (so.type === 'audience') {
                              pickAudience((so as any).value);
                            } else {
                              setAudience('education');
                              setSubOpt(i === 0 ? null : so);
                              setPreviewCount(null);
                            }
                          }}
                          className={`text-[11px] px-2.5 py-1 rounded-full font-semibold transition border ${
                            isActive
                              ? 'bg-brand-blue-100 text-brand-blue-800 border-brand-blue-300'
                              : 'border-brand-grey-200 text-brand-grey-600 hover:border-brand-blue hover:bg-brand-blue-50'
                          }`}>
                          {so.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Higher edu chips — shown only when higher_edu is active */}
              {audience === 'higher_edu' && (
                <div className="pl-2 border-l-2 border-brand-blue-400 ml-1">
                  <div className="text-[10px] text-brand-grey-500 mb-1 font-semibold uppercase tracking-wider">
                    Aina ya Chuo ↓
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {SUB_OPTS.higher_edu.map((so, i) => {
                      const isActive = subOpt === so || (!subOpt && i === 0);
                      return (
                        <button key={i} type="button"
                          onClick={() => { setSubOpt(i === 0 ? null : so); setPreviewCount(null); }}
                          className={`text-[11px] px-2.5 py-1 rounded-full font-semibold transition border ${
                            isActive
                              ? 'bg-brand-blue-100 text-brand-blue-800 border-brand-blue-300'
                              : 'border-brand-grey-200 text-brand-grey-600 hover:border-brand-blue hover:bg-brand-blue-50'
                          }`}>
                          {so.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Other idara chips (health/kilimo/public_service) */}
              {!['education', 'higher_edu'].includes(audience) && SUB_OPTS[audience] && (
                <div>
                  <div className="text-[10px] text-brand-grey-500 mb-1 font-semibold uppercase tracking-wider">
                    Kuchagua zaidi ↓
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {SUB_OPTS[audience].map((so, i) => {
                      const isActive = subOpt === so || (!subOpt && i === 0);
                      return (
                        <button key={i} type="button"
                          onClick={() => { setSubOpt(i === 0 ? null : so); setPreviewCount(null); }}
                          className={`text-[11px] px-2.5 py-1 rounded-full font-semibold transition border ${
                            isActive
                              ? 'bg-brand-blue-100 text-brand-blue-800 border-brand-blue-300'
                              : 'border-brand-grey-200 text-brand-grey-600 hover:border-brand-blue hover:bg-brand-blue-50'
                          }`}>
                          {so.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* User search */}
        {audience === 'user' && (
          <div className="space-y-2">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-grey-400" />
              <input className="input pl-9" value={targetUser}
                onChange={(e) => { setTargetUser(e.target.value); setTargetName(''); }}
                placeholder="Tafuta jina au simu..." />
            </div>
            {results && results.length > 0 && (
              <div className="border border-brand-grey-200 rounded-lg divide-y divide-brand-grey-100 overflow-hidden">
                {results.map((u: any) => (
                  <button key={u._id} onClick={() => pickUser(u)}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-brand-blue-50 transition flex items-center justify-between gap-2">
                    <span className="font-medium text-brand-grey-900">{u.full_name}</span>
                    <span className="text-[11px] text-brand-grey-500">{u.phone_primary} · {u.cadre_code}</span>
                  </button>
                ))}
              </div>
            )}
            {results && results.length === 0 && (
              <div className="text-xs text-orange-600 flex items-center gap-1">
                <AlertTriangle size={12} /> Mtumiaji hajapatikana
              </div>
            )}
            {targetName && !results && (
              <div className="text-xs text-green-600 flex items-center gap-1">
                <CheckCircle2 size={12} /> {targetName}
              </div>
            )}
          </div>
        )}

        {/* Vichujio vya ziada */}
        {audience !== 'user' && (
          <div className="border border-brand-grey-200 rounded-xl overflow-hidden">
            <button type="button" onClick={() => setShowFilters(!showFilters)}
              className="w-full flex items-center justify-between px-3 py-2.5 bg-brand-grey-50 hover:bg-brand-grey-100 transition text-sm font-semibold text-brand-grey-700">
              <span className="flex items-center gap-2">
                <Filter size={14} className={hasFilters ? 'text-brand-blue' : 'text-brand-grey-400'} />
                Vichujio vya Ziada
                {hasFilters && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-brand-blue text-white font-bold">ipo</span>}
              </span>
              {showFilters ? <ChevronUp size={14} className="text-brand-grey-400" /> : <ChevronDown size={14} className="text-brand-grey-400" />}
            </button>

            {showFilters && (
              <div className="p-3 space-y-3 border-t border-brand-grey-200">
                {/* Tarehe */}
                <div>
                  <label className="label flex items-center gap-1 mb-1">
                    <Calendar size={12} /> Waliojisajili kati ya tarehe
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-[10px] text-brand-grey-500 mb-1 block">Kuanzia</span>
                      <input type="date" className="input text-sm"
                        value={registeredFrom} onChange={(e) => { setRegisteredFrom(e.target.value); setPreviewCount(null); }} />
                    </div>
                    <div>
                      <span className="text-[10px] text-brand-grey-500 mb-1 block">Hadi</span>
                      <input type="date" className="input text-sm"
                        value={registeredTo} onChange={(e) => { setRegisteredTo(e.target.value); setPreviewCount(null); }} />
                    </div>
                  </div>
                </div>

                {/* Hali ya match */}
                <div>
                  <label className="label mb-1">Hali ya Kupata Mwenzi</label>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { v: '', label: 'Wote' },
                      { v: 'hajapata', label: '✗ Hajapata' },
                      { v: 'amepata', label: '✓ Amepata' },
                    ].map((o) => (
                      <button key={o.v} type="button"
                        onClick={() => { setHasMatchFilter(o.v); setPreviewCount(null); }}
                        className={`text-[11px] px-2.5 py-1 rounded-full font-semibold transition border ${
                          hasMatchFilter === o.v
                            ? 'bg-brand-blue text-white border-brand-blue'
                            : 'border-brand-grey-200 text-brand-grey-600 hover:border-brand-blue hover:bg-brand-blue-50'
                        }`}>
                        {o.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Hali ya malipo */}
                <div>
                  <label className="label mb-1">Hali ya Malipo</label>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { v: '', label: 'Wote' },
                      { v: 'true', label: '✅ Wamelipa' },
                      { v: 'false', label: '❌ Hawajalipa' },
                    ].map((o) => (
                      <button key={o.v} type="button"
                        onClick={() => { setIsVerifiedFilter(o.v); setPreviewCount(null); }}
                        className={`text-[11px] px-2.5 py-1 rounded-full font-semibold transition border ${
                          isVerifiedFilter === o.v
                            ? 'bg-brand-blue text-white border-brand-blue'
                            : 'border-brand-grey-200 text-brand-grey-600 hover:border-brand-blue hover:bg-brand-blue-50'
                        }`}>
                        {o.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Preview + Submit */}
        <div className="flex items-center gap-3 pt-1 flex-wrap">
          {audience !== 'user' && (
            <button type="button" onClick={preview}
              disabled={previewing || !title.trim() || !message.trim()}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-grey-700 border border-brand-grey-200 px-3 py-2 rounded-xl hover:border-brand-blue hover:text-brand-blue transition disabled:opacity-40">
              {previewing ? <Loader2 size={14} className="animate-spin" /> : <Users size={14} />}
              Angalia wangapi
            </button>
          )}
          {previewCount !== null && (
            <span className="text-[12px] font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-200">
              👥 Watu {previewCount} watakapata SMS
            </span>
          )}
          <button onClick={submit}
            disabled={sending || !title.trim() || !message.trim() || (audience === 'user' && !targetUserId)}
            className="btn-primary flex items-center gap-1.5 px-5">
            {sending ? <><Loader2 size={14} className="animate-spin" /> Inatuma...</> : <><Send size={14} /> Tuma SMS</>}
          </button>
        </div>

        {result && (
          <div className={`text-sm font-semibold flex items-center gap-2 ${result.type === 'success' ? 'text-green-600' : 'text-brand-red'}`}>
            {result.type === 'success' ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />}
            {result.msg}
          </div>
        )}
      </div>

      {/* Historia */}
      <div className="flex items-center justify-between mt-8 mb-3">
        <h2 className="text-[11px] font-bold uppercase tracking-wider text-brand-grey-500 flex items-center gap-1.5">
          <Clock size={13} /> Historia ({list.length})
        </h2>
        {list.length > 0 && (
          <button onClick={deleteAll} disabled={deletingAll}
            className="inline-flex items-center gap-1 text-[11px] px-3 py-1.5 rounded-full bg-red-50 text-red-600 font-semibold border border-red-200 hover:bg-red-100 transition disabled:opacity-40">
            {deletingAll ? <Loader2 size={11} className="animate-spin" /> : <Trash2 size={11} />}
            Futa Zote
          </button>
        )}
      </div>

      {list.length === 0 ? (
        <div className="bg-white rounded-2xl border border-brand-grey-200 text-center py-10">
          <MessageSquare size={28} className="mx-auto text-brand-grey-300 mb-2" />
          <p className="text-sm text-brand-grey-500 font-medium">{t('ann.empty')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {list.slice((historyPage - 1) * PAGE_SIZE, historyPage * PAGE_SIZE).map((a) => (
            <div key={a.announcement_id} className="bg-white rounded-2xl border border-brand-grey-200 p-4 shadow-sm">
              <div className="flex items-center gap-2 flex-wrap mb-2">
                <MessageSquare size={14} className="text-brand-grey-400 flex-shrink-0" />
                <span className="font-bold text-brand-grey-900 text-sm">{a.title}</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-brand-blue-50 text-brand-blue-700 border border-brand-blue-100 font-semibold">
                  {(a.audiences || [a.audience] || []).join(', ')}
                </span>
                {a.employment_sector_filter && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 font-semibold">
                    {a.employment_sector_filter === 'wizara_afya' ? 'Wizara ya Afya' : a.employment_sector_filter}
                  </span>
                )}
                {(a.cadre_codes_filter || []).length > 0 && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 font-semibold">
                    {(a.cadre_codes_filter || []).join(', ')}
                  </span>
                )}
                {a.has_match_filter && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-semibold">
                    {a.has_match_filter}
                  </span>
                )}
              </div>
              <p className="text-[13px] text-brand-grey-700 whitespace-pre-wrap leading-relaxed">{a.message}</p>
              {a.link && (
                <div className="text-[11px] text-brand-blue mt-1 flex items-center gap-1 truncate">
                  <Link2 size={10} className="flex-shrink-0" /> {a.link}
                </div>
              )}
              <div className="flex items-center gap-3 flex-wrap mt-2 text-[11px] text-brand-grey-500">
                <span className="inline-flex items-center gap-1"><Users size={11} /> <b className="text-brand-grey-800">{a.recipient_count}</b></span>
                <span className="inline-flex items-center gap-1"><User size={11} /> {a.created_by_name || '—'}</span>
                <span className="inline-flex items-center gap-1"><Clock size={11} /> {conversationTime(a.created_at)}</span>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-brand-grey-100">
                <button onClick={() => resend(a)} disabled={busyId === a.announcement_id}
                  className="inline-flex items-center gap-1 text-[11px] px-3 py-1.5 rounded-full bg-brand-blue-50 text-brand-blue-700 font-semibold border border-brand-blue-200 hover:bg-brand-blue-100 transition disabled:opacity-40">
                  <RefreshCw size={11} /> {t('ann.resend')}
                </button>
                <button onClick={() => del(a)} disabled={busyId === a.announcement_id}
                  className="inline-flex items-center gap-1 text-[11px] px-3 py-1.5 rounded-full bg-brand-red-50 text-brand-red font-semibold border border-brand-red-200 hover:bg-brand-red-100 transition disabled:opacity-40">
                  <Trash2 size={11} /> {t('action.delete')}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {list.length > PAGE_SIZE && (
        <div className="flex items-center justify-center gap-2 pt-3">
          <button disabled={historyPage <= 1} onClick={() => setHistoryPage(historyPage - 1)}
            className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-brand-grey-200 disabled:opacity-40 hover:border-brand-blue transition">
            <ChevronLeft size={16} />
          </button>
          <span className="text-xs font-bold text-brand-grey-500 px-2">{historyPage} / {Math.ceil(list.length / PAGE_SIZE)}</span>
          <button disabled={historyPage >= Math.ceil(list.length / PAGE_SIZE)} onClick={() => setHistoryPage(historyPage + 1)}
            className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-brand-grey-200 disabled:opacity-40 hover:border-brand-blue transition">
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
