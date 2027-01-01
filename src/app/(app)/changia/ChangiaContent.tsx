'use client';

import { useEffect, useRef, useState } from 'react';
import { getDonationInfo, myDonations, submitDonation, extractErrorMessage } from '@/lib/api';
import { CONTACT } from '@/lib/contact';
import s from '../user.module.css';

type Donation = {
  order_id: string;
  amount: number;
  phone?: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
};

function fmtDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('sw-TZ', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch { return iso; }
}

function statusBadge(status: string) {
  if (status === 'approved') return <span className={s.stGreen}>Imethibitishwa</span>;
  if (status === 'rejected') return <span className={s.stRed}>Ilikataliwa</span>;
  return <span className={s.stRed} style={{ color: '#c05621' }}>Inasubiri</span>;
}

export default function ChangiaContent() {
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

  useEffect(() => {
    getDonationInfo().then(info => { if (info.phone) setPayPhone(info.phone); }).catch(() => {});
    myDonations()
      .then((data: any) => {
        const list = data?.donations ?? data?.results ?? data;
        setHistory(Array.isArray(list) ? list : []);
      })
      .catch(() => {})
      .finally(() => setLoadingHist(false));
  }, []);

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
      setSent(true);
      setPhone('');
      setSms('');
      myDonations()
        .then((data: any) => {
          const list = data?.donations ?? data?.results ?? data;
          setHistory(Array.isArray(list) ? list : []);
        })
        .catch(() => {});
    } catch (ex) {
      setErr(extractErrorMessage(ex, 'Imeshindikana kutuma. Jaribu tena.'));
    } finally {
      setSending(false);
    }
  }

  const canSubmit = sms.trim().length > 5 && !sending;

  const tdBorder = '1px solid #D6DEEE';
  const tdPad = '9px 10px';
  const tdBg = '#F4F6F9';

  return (
    <div style={{ padding: '4px 16px 20px' }}>

      {/* Intro text */}
      <p style={{ margin: '14px 0 0', fontSize: 14, color: '#718096', lineHeight: 1.6 }}>
        Changia <strong style={{ color: '#1a202c' }}>TZS 2,500</strong> upate namba za watu wa kubadilishana nao.
      </p>

      {/* Payment box */}
      <div style={{ border: '1px solid #D6DEEE', borderRadius: 4, padding: 16, textAlign: 'center', marginTop: 14 }}>
        <p style={{ margin: 0, fontSize: 13, color: '#718096' }}>Tuma kupitia M-Pesa, Tigo Pesa, Airtel Money au Halopesa</p>
        <p style={{ margin: '6px 0 0', fontSize: 26, fontWeight: 800, color: '#1a202c', letterSpacing: 1 }}>{payPhone}</p>
        <p style={{ margin: '4px 0 0', fontSize: 13.5, color: '#718096' }}>
          Jina: <strong style={{ color: '#1a202c' }}>Hamisi Selemani Hamisi</strong>
        </p>
        <button
          type="button"
          onClick={copyPhone}
          style={{
            marginTop: 12, height: 30, padding: '0 16px',
            border: '1px solid #B9C6E3', borderRadius: 4,
            display: 'inline-flex', alignItems: 'center', gap: 6,
            fontSize: 13, fontWeight: 700, color: copied ? '#2f855a' : '#0d4a8b',
            background: '#fff', cursor: 'pointer', fontFamily: 'inherit',
          }}
        >
          {copied ? (
            <>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#2f855a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
              Imenakiliwa!
            </>
          ) : 'Nakili namba'}
        </button>
      </div>

      {/* Steps table */}
      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 12, fontSize: 14 }}>
        <thead>
          <tr>
            <th style={{ border: tdBorder, padding: '9px 8px', background: tdBg, fontSize: 12.5, fontWeight: 700, textAlign: 'center', color: '#1a202c', width: 36 }}>Na.</th>
            <th style={{ border: tdBorder, padding: '9px 12px', background: tdBg, fontSize: 12.5, fontWeight: 700, textAlign: 'left', color: '#1a202c' }}>Hatua</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style={{ border: tdBorder, padding: tdPad, textAlign: 'center', fontWeight: 700, color: '#1a202c' }}>1</td>
            <td style={{ border: tdBorder, padding: tdPad }}><strong>Lipa</strong> — Tuma TZS 2,500 kwenda namba hapo juu.</td>
          </tr>
          <tr>
            <td style={{ border: tdBorder, padding: tdPad, textAlign: 'center', fontWeight: 700, color: '#1a202c' }}>2</td>
            <td style={{ border: tdBorder, padding: tdPad }}><strong>Nakili SMS</strong> — Nakili SMS nzima ya uthibitisho.</td>
          </tr>
          <tr>
            <td style={{ border: tdBorder, padding: tdPad, textAlign: 'center', fontWeight: 700, color: '#1a202c' }}>3</td>
            <td style={{ border: tdBorder, padding: tdPad }}><strong>Thibitisha</strong> — Bandika SMS hapa chini, bonyeza Thibitisha.</td>
          </tr>
        </tbody>
      </table>

      {/* Thibitisha malipo heading */}
      <div style={{ fontSize: 16, fontWeight: 700, color: '#1a202c', marginTop: 20 }}>Thibitisha malipo yako</div>

      {/* Error / success banners */}
      {err && (
        <div style={{ background: '#fff5f5', border: '1px solid #feb2b2', borderRadius: 4, padding: '8px 12px', fontSize: 13, color: '#c53030', marginTop: 10 }}>
          {err}
        </div>
      )}
      {sent && (
        <div style={{ background: '#f0fff4', border: '1px solid #9ae6b4', borderRadius: 4, padding: '8px 12px', fontSize: 13, color: '#2f855a', marginTop: 10 }}>
          Malipo yako yametumwa. Admin ataangalia na kuthibitisha.
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {/* Kiasi */}
        <div style={{ marginTop: 16 }}>
          <label style={{ display: 'block', fontSize: 14, fontWeight: 600, color: '#1a202c', marginBottom: 6 }}>
            Kiasi (TZS) <span style={{ color: '#c53030' }}>*</span>
          </label>
          <div style={{ height: 48, border: '1.5px solid #B9C6E3', borderRadius: 4, display: 'flex', alignItems: 'center', gap: 10, padding: '0 13px', background: '#F2F4F7' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#718096" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
              <circle cx="12" cy="12" r="8.5"/>
              <path d="M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.6 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1 0-2-.5-2.5-1.5M12 6.5V8M12 16v1.5"/>
            </svg>
            <input
              value="2,500"
              readOnly
              disabled
              style={{ flex: 1, border: 0, outline: 0, fontSize: 15, fontWeight: 700, color: '#1a202c', background: 'transparent', fontFamily: 'inherit' }}
            />
          </div>
        </div>

        {/* Phone */}
        <div style={{ marginTop: 16 }}>
          <label style={{ display: 'block', fontSize: 14, fontWeight: 600, color: '#1a202c', marginBottom: 6 }}>
            Namba ya simu uliyolipia <span style={{ color: '#c53030' }}>*</span>
          </label>
          <div style={{ height: 48, border: '1.5px solid #B9C6E3', borderRadius: 4, display: 'flex', alignItems: 'center', gap: 10, padding: '0 13px', background: '#fff' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#718096" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
              <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z"/>
            </svg>
            <input
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="Mfano: 0712 345 678"
              inputMode="tel"
              style={{ flex: 1, border: 0, outline: 0, fontSize: 14, color: '#1a202c', background: 'transparent', fontFamily: 'inherit' }}
            />
          </div>
        </div>

        {/* SMS textarea */}
        <div style={{ marginTop: 16 }}>
          <label style={{ display: 'block', fontSize: 14, fontWeight: 600, color: '#1a202c', marginBottom: 6 }}>
            SMS ya malipo <span style={{ color: '#c53030' }}>*</span>
          </label>
          <textarea
            value={sms}
            onChange={e => setSms(e.target.value)}
            placeholder="Bandika SMS nzima uliyopokea baada ya kulipa"
            rows={4}
            style={{ width: '100%', minHeight: 84, border: '1.5px solid #B9C6E3', borderRadius: 4, padding: '11px 13px', fontSize: 14, color: '#1a202c', fontFamily: 'inherit', boxSizing: 'border-box', resize: 'vertical', outline: 0 }}
          />
          <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#718096' }}>
            Nakili SMS nzima — mfano: &quot;Umefanikiwa kulipa TZS 2,500 kwenda 0763795801…&quot;
          </p>
        </div>

        {/* Submit button */}
        <div style={{ marginTop: 14, display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="submit"
            disabled={!canSubmit}
            style={{
              height: 38, padding: '0 22px', border: '1.5px solid #B9C6E3', borderRadius: 4,
              fontSize: 14, fontWeight: 700, cursor: canSubmit ? 'pointer' : 'default',
              color: canSubmit ? '#0d4a8b' : '#a0aec0',
              background: '#fff', fontFamily: 'inherit',
              display: 'inline-flex', alignItems: 'center', gap: 6,
            }}
          >
            {sending ? (
              <>
                <span className={s.spin} /> Inatuma...
              </>
            ) : 'Thibitisha'}
          </button>
        </div>
      </form>

      {/* Malipo yangu */}
      <div style={{ fontSize: 16, fontWeight: 700, color: '#1a202c', marginTop: 20 }}>Malipo yangu</div>
      <div style={{ marginTop: 10 }}>
        {loadingHist ? (
          <div className={s.loadRow}><span className={s.spin} /> Inapakia...</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <colgroup>
              <col style={{ width: 36 }} />
              <col />
              <col style={{ width: 62 }} />
              <col style={{ width: 118 }} />
            </colgroup>
            <thead>
              <tr>
                <th style={{ border: tdBorder, padding: '9px 8px', background: tdBg, fontSize: 12.5, fontWeight: 700, textAlign: 'center', color: '#1a202c' }}>Na.</th>
                <th style={{ border: tdBorder, padding: '9px 12px', background: tdBg, fontSize: 12.5, fontWeight: 700, textAlign: 'left', color: '#1a202c' }}>Tarehe</th>
                <th style={{ border: tdBorder, padding: '9px 8px', background: tdBg, fontSize: 12.5, fontWeight: 700, textAlign: 'center', color: '#1a202c' }}>TZS</th>
                <th style={{ border: tdBorder, padding: '9px 8px', background: tdBg, fontSize: 12.5, fontWeight: 700, textAlign: 'center', color: '#1a202c' }}>Hali</th>
              </tr>
            </thead>
            <tbody>
              {history.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ border: tdBorder, padding: '18px 12px', textAlign: 'center', color: '#718096', fontSize: 13.5 }}>
                    Hakuna malipo bado.
                  </td>
                </tr>
              ) : (
                history.map((d, i) => (
                  <tr key={d.order_id}>
                    <td style={{ border: tdBorder, padding: tdPad, textAlign: 'center', fontWeight: 700, color: '#1a202c' }}>{i + 1}</td>
                    <td style={{ border: tdBorder, padding: tdPad, color: '#55617F' }}>{fmtDate(d.created_at)}</td>
                    <td style={{ border: tdBorder, padding: tdPad, textAlign: 'center', fontWeight: 700, color: '#1a202c' }}>{d.amount.toLocaleString()}</td>
                    <td style={{ border: tdBorder, padding: tdPad, textAlign: 'center' }}>{statusBadge(d.status)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Maswali au matatizo */}
      <div style={{ fontSize: 16, fontWeight: 700, color: '#1a202c', marginTop: 20 }}>Maswali au matatizo?</div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14, marginTop: 10 }}>
        <tbody>
          <tr>
            <td style={{ border: tdBorder, padding: tdPad, width: '50%', verticalAlign: 'top' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#718096" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                  <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z"/>
                </svg>
                <span style={{ fontSize: 12.5, color: '#718096' }}>Simu</span>
              </div>
              <a href={`tel:${CONTACT.simuLabel}`} style={{ display: 'block', marginTop: 4, fontWeight: 700, color: '#0d4a8b', textDecoration: 'none', fontSize: 14 }}>
                {CONTACT.simuLabel}
              </a>
            </td>
            <td style={{ border: tdBorder, padding: tdPad, width: '50%', verticalAlign: 'top' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="#25D366" style={{ flexShrink: 0 }}>
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.297-.497.1-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                </svg>
                <span style={{ fontSize: 12.5, color: '#718096' }}>WhatsApp</span>
              </div>
              <a href={`https://wa.me/${CONTACT.whatsapp}`} target="_blank" rel="noreferrer" style={{ display: 'block', marginTop: 4, fontWeight: 700, color: '#2f855a', textDecoration: 'none', fontSize: 14 }}>
                {CONTACT.whatsappLabel}
              </a>
            </td>
          </tr>
        </tbody>
      </table>

    </div>
  );
}
