'use client';

import { useEffect, useRef, useState } from 'react';
import { getDonationInfo, myDonations, submitDonation, extractErrorMessage, bustGetCache } from '@/lib/api';
import { CONTACT } from '@/lib/contact';
import { parseServerDate } from '@/lib/dates';
import { useLive } from '@/lib/liveSocket';
import { useUnreadStore } from '@/lib/unreadStore';
import s from '../user.module.css';

type Donation = {
  order_id: string;
  amount: number;
  phone?: string;
  status: 'verifying' | 'approved' | 'rejected';
  created_at: string;
};

function fmtNum(n: string): string {
  const d = (n || '').replace(/\D/g, '');
  return d.length === 10 ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}` : (n || '');
}

function fmtDate(iso: string): string {
  const d = parseServerDate(iso);
  if (!d) return iso;
  return d.toLocaleDateString('sw-TZ', { day: 'numeric', month: 'short', year: 'numeric' });
}

function statusBadge(status: string) {
  if (status === 'approved') return <span className={s.stGreen}>Imethibitishwa</span>;
  if (status === 'rejected') return <span className={s.stRed}>Ilikataliwa</span>;
  return <span className={s.stRed}>Inasubiri</span>;
}

export default function ChangiaContent() {
  const { subscribe } = useLive();
  const [payPhone, setPayPhone] = useState(CONTACT.simuLabel);
  const [copied, setCopied] = useState(false);
  const [phone, setPhone] = useState('');
  const [sms, setSms] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [history, setHistory] = useState<Donation[]>([]);
  const [loadingHist, setLoadingHist] = useState(true);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function loadHistory() {
    return myDonations()
      .then((data: any) => {
        const list = Array.isArray(data) ? data : (data?.donations ?? data?.payments ?? data?.results ?? []);
        setHistory(Array.isArray(list) ? list : []);
      })
      .catch(() => {})
      .finally(() => setLoadingHist(false));
  }

  useEffect(() => {
    getDonationInfo().then(info => { if (info.phone) setPayPhone(info.phone); }).catch(() => {});
    loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { useUnreadStore.getState().clear('/changia'); }, []);

  // Real-time: admin akithibitisha/kukataa
  useEffect(() => {
    const un = subscribe('notification', (p: any) => {
      if (p?.type === 'payment.approved' || p?.type === 'payment.rejected' || p?.type === 'payment.submitted' || p?.type === 'payment.reply') {
        bustGetCache();
        loadHistory();
      }
    });
    return () => un();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subscribe]);

  function copyPhone() {
    navigator.clipboard.writeText(payPhone).catch(() => {});
    setCopied(true);
    if (copyTimer.current) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied(false), 2000);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!sms.trim()) return;
    setSending(true);
    setErr(null);
    try {
      await submitDonation({ amount: 2500, phone: phone || undefined, sms_text: sms, purpose: 'contact' });
      bustGetCache();
      setSent(true);
      setPhone('');
      setSms('');
      loadHistory();
    } catch (ex) {
      setErr(extractErrorMessage(ex, 'Imeshindikana kutuma. Jaribu tena.'));
    } finally {
      setSending(false);
    }
  }

  const canSubmit = sms.trim().length > 5 && !sending;

  const tdBorder = '1px solid #dfe3e8';
  const tdPad = '11px 12px';
  const tdBg = '#f1f3f6';
  const thStyle: React.CSSProperties = {
    border: tdBorder, padding: tdPad, background: tdBg, fontSize: 12, fontWeight: 600,
    textAlign: 'left', color: '#2d3748', letterSpacing: '.3px', textTransform: 'uppercase',
  };
  const labelStyle: React.CSSProperties = { display: 'block', fontSize: 13, color: '#2d3748', margin: '14px 0 6px' };
  const inpStyle: React.CSSProperties = {
    height: 38, border: '1px solid #cbd5e0', borderRadius: 4, display: 'flex', alignItems: 'center',
    gap: 10, padding: '0 12px', fontSize: 13, background: '#fff', color: '#1a202c',
  };

  return (
    <div className={s.wrap}>

      {/* Intro */}
      <p style={{ margin: '0 0 14px', fontSize: 14, color: '#4a5568' }}>
        Changia TZS 2,500 upate namba za watu wa kubadilishana nao.
      </p>

      {/* Namba ya malipo + hatua */}
      <div className={s.card} style={{ padding: 18 }}>
        <p style={{ margin: 0, fontSize: 13, color: '#4a5568' }}>
          Lipa kwa namba hii (M-Pesa, Tigo Pesa, Airtel Money, Halopesa)
        </p>
        <p style={{ margin: '6px 0 2px', fontSize: 26, fontWeight: 700, color: '#0d4a8b' }}>{fmtNum(payPhone)}</p>
        <p style={{ margin: 0, fontSize: 13, color: '#4a5568' }}>
          Jina: <strong style={{ color: '#1a202c' }}>Hamisi Selemani Hamisi</strong>
        </p>
        <button
          type="button"
          onClick={copyPhone}
          className={`${s.btn} ${s.btnSm}`}
          style={{ marginTop: 10, color: copied ? '#2f855a' : '#0d4a8b' }}
        >
          {copied ? 'Imenakiliwa!' : 'Nakili namba'}
        </button>

        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 14, fontSize: 13.5 }}>
          <thead>
            <tr>
              <th style={{ ...thStyle, textAlign: 'center', width: 48 }}>Na.</th>
              <th style={thStyle}>Hatua</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ border: tdBorder, padding: tdPad, textAlign: 'center', color: '#4a5568' }}>1</td>
              <td style={{ border: tdBorder, padding: tdPad }}><strong>Lipa</strong> — Tuma TZS 2,500 kwenda namba hapo juu.</td>
            </tr>
            <tr>
              <td style={{ border: tdBorder, padding: tdPad, textAlign: 'center', color: '#4a5568' }}>2</td>
              <td style={{ border: tdBorder, padding: tdPad }}><strong>Nakili SMS</strong> — Nakili SMS nzima ya uthibitisho.</td>
            </tr>
            <tr>
              <td style={{ border: tdBorder, padding: tdPad, textAlign: 'center', color: '#4a5568' }}>3</td>
              <td style={{ border: tdBorder, padding: tdPad }}><strong>Thibitisha</strong> — Bandika SMS hapa chini, bonyeza Thibitisha.</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Thibitisha malipo yako */}
      <div className={s.card} style={{ padding: 18, marginTop: 16 }}>
        <div style={{ fontWeight: 600, fontSize: 15, color: '#1a202c' }}>Thibitisha malipo yako</div>

        {err && (
          <div style={{ background: '#fff5f5', border: '1px solid #feb2b2', borderRadius: 4, padding: '8px 12px', fontSize: 13, color: '#c53030', marginTop: 10 }}>
            {err}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <label style={labelStyle}>Kiasi (TZS) <span style={{ color: '#e53e3e' }}>*</span></label>
          <div style={{ ...inpStyle, background: '#edf2f7' }}>2,500</div>

          <label style={labelStyle}>Namba ya simu uliyolipia <span style={{ color: '#e53e3e' }}>*</span></label>
          <div style={inpStyle}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4a5568" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
              <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z" />
            </svg>
            <input
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="Mfano: 0712 345 678"
              inputMode="tel"
              style={{ flex: 1, border: 0, outline: 0, fontSize: 13, color: '#1a202c', background: 'transparent', fontFamily: 'inherit', minWidth: 0 }}
            />
          </div>

          <label style={labelStyle}>SMS ya malipo <span style={{ color: '#e53e3e' }}>*</span></label>
          <div style={{ ...inpStyle, height: 84, alignItems: 'flex-start', paddingTop: 10, lineHeight: 1.45 }}>
            <textarea
              value={sms}
              onChange={e => setSms(e.target.value)}
              placeholder="Bandika SMS nzima uliyopokea baada ya kulipa"
              style={{ flex: 1, border: 0, outline: 0, fontSize: 13, color: '#1a202c', background: 'transparent', fontFamily: 'inherit', resize: 'none', width: '100%', height: '100%', lineHeight: 1.45 }}
            />
          </div>

          <button
            type="submit"
            disabled={!canSubmit}
            className={`${s.btn}${canSubmit ? ' ' + s.btnFill : ' ' + s.btnDis}`}
            style={{ display: 'flex', width: '100%', marginTop: 16 }}
          >
            {sending ? <><span className={s.spin} /> Inatuma...</> : 'Thibitisha'}
          </button>
        </form>
      </div>

      {/* Malipo yangu */}
      <div className={s.card} style={{ padding: 18, marginTop: 16 }}>
        <div style={{ fontWeight: 600, fontSize: 15, color: '#1a202c', marginBottom: 10 }}>Malipo yangu</div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr>
              <th style={{ ...thStyle, textAlign: 'center' }}>Na.</th>
              <th style={thStyle}>Tarehe</th>
              <th style={{ ...thStyle, textAlign: 'center' }}>TZS</th>
              <th style={{ ...thStyle, textAlign: 'center' }}>Hali</th>
            </tr>
          </thead>
          <tbody>
            {loadingHist ? (
              <tr>
                <td colSpan={4} style={{ border: tdBorder, textAlign: 'center', color: '#718096', padding: 20 }}>
                  <span className={s.spin} /> Inapakia...
                </td>
              </tr>
            ) : history.length === 0 ? (
              <tr>
                <td colSpan={4} style={{ border: tdBorder, textAlign: 'center', color: '#718096', padding: 20 }}>
                  Hakuna malipo bado.
                </td>
              </tr>
            ) : (
              history.map((d, i) => (
                <tr key={d.order_id}>
                  <td style={{ border: tdBorder, padding: tdPad, textAlign: 'center' }}>{i + 1}</td>
                  <td style={{ border: tdBorder, padding: tdPad }}>{fmtDate(d.created_at)}</td>
                  <td style={{ border: tdBorder, padding: tdPad, textAlign: 'center' }}>{d.amount?.toLocaleString()}</td>
                  <td style={{ border: tdBorder, padding: tdPad, textAlign: 'center' }}>{statusBadge(d.status)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Maswali au matatizo? */}
      <div className={s.card} style={{ padding: 18, marginTop: 16 }}>
        <div style={{ fontWeight: 600, fontSize: 15, color: '#1a202c', marginBottom: 10 }}>Maswali au matatizo?</div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <tbody>
            <tr>
              <td style={{ border: tdBorder, padding: '9px 12px', color: '#4a5568', width: '34%', background: '#f7f8fa' }}>Simu</td>
              <td style={{ border: tdBorder, padding: '9px 12px', fontWeight: 600, color: '#1a202c' }}>
                <a href={`tel:${CONTACT.simuLabel}`} style={{ color: '#1a202c', textDecoration: 'none' }}>{CONTACT.simuLabel}</a>
              </td>
            </tr>
            <tr>
              <td style={{ border: tdBorder, padding: '9px 12px', color: '#4a5568', width: '34%', background: '#f7f8fa' }}>WhatsApp</td>
              <td style={{ border: tdBorder, padding: '9px 12px', fontWeight: 600, color: '#1a202c' }}>
                <a href={`https://wa.me/${CONTACT.whatsapp}`} target="_blank" rel="noreferrer" style={{ color: '#1a202c', textDecoration: 'none' }}>{CONTACT.whatsappLabel}</a>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Imetumwa (window) */}
      {sent && (
        <div className={s.overlay} style={{ padding: 0 }} onClick={() => setSent(false)}>
          <div className={s.pop} style={{ width: '78%', maxWidth: 'none' }} onClick={e => e.stopPropagation()}>
            <div style={{ width: 60, height: 60, borderRadius: '50%', border: '3px solid #90b4e8', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px' }}>
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#3b6fc0" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5 9-10" /></svg>
            </div>
            <p className={s.popTitle} style={{ fontSize: 19 }}>Imetumwa</p>
            <p className={s.popBody} style={{ fontSize: 14, margin: '5px 0 16px' }}>Tutathibitisha malipo yako hivi punde.</p>
            <button
              type="button"
              onClick={() => setSent(false)}
              className={`${s.popBtn} ${s.popBtnBlue}`}
              style={{ height: 36, padding: '0 30px' }}
            >
              Sawa
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
