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

  return (
    <div className={s.wrap}>

      {/* Intro */}
      <div className={s.card} style={{ padding: '12px 14px' }}>
        <p style={{ margin: 0, fontSize: 14, color: '#2d3748', lineHeight: 1.6 }}>
          Changia <strong>TZS 2,500</strong> upate namba za watu wa kubadilishana nao.
        </p>
      </div>

      {/* Step 1 — Pay card */}
      <div className={s.card}>
        <div className={s.secHdr}>Lipa kwa namba hii (M-Pesa, Tigo Pesa, Airtel Money, Halopesa)</div>
        <div style={{ padding: '12px 14px' }}>
          <p className={s.bigPhone}>{payPhone}</p>
          <p style={{ margin: '0 0 10px', fontSize: 13, color: '#4a5568' }}>
            Jina: Hamisi Selemani Hamisi
          </p>
          <button type="button" className={`${s.btn} ${s.btnSm}`} onClick={copyPhone}>
            {copied ? (
              <>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#2f855a" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                Imenakiliwa!
              </>
            ) : 'Nakili namba'}
          </button>
        </div>
      </div>

      {/* Steps guide */}
      <div className={s.card}>
        <div className={s.secHdr}>Jinsi ya kufanya</div>
        <table className={s.stepsTable} style={{ margin: 0, border: 'none' }}>
          <tbody>
            <tr>
              <td className={s.stepsNum}>1</td>
              <td><strong>Lipa</strong> — Tuma TZS 2,500 kwenda namba hapo juu.</td>
            </tr>
            <tr>
              <td className={s.stepsNum}>2</td>
              <td><strong>Nakili SMS</strong> — Nakili SMS nzima ya uthibitisho uliyopokea.</td>
            </tr>
            <tr>
              <td className={s.stepsNum}>3</td>
              <td><strong>Thibitisha</strong> — Bandika SMS hapa chini, kisha bonyeza Thibitisha.</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Verification form */}
      <div className={s.card}>
        <div className={s.secHdr}>Thibitisha malipo yako</div>
        <form onSubmit={handleSubmit} style={{ padding: '12px 14px' }}>
          {err && (
            <div style={{ background: '#fff5f5', border: '1px solid #feb2b2', borderRadius: 4, padding: '8px 12px', fontSize: 13, color: '#c53030', marginBottom: 12 }}>
              {err}
            </div>
          )}
          {sent && (
            <div style={{ background: '#f0fff4', border: '1px solid #9ae6b4', borderRadius: 4, padding: '8px 12px', fontSize: 13, color: '#2f855a', marginBottom: 12 }}>
              Malipo yako yametumwa. Admin ataangalia na kuthibitisha.
            </div>
          )}

          <label className={s.label}>Kiasi (TZS) <span className={s.req}>*</span></label>
          <div className={`${s.inp} ${s.inpDs}`}>
            <input value="2,500" readOnly disabled />
          </div>

          <label className={s.label}>Namba ya simu uliyolipia</label>
          <div className={s.inp}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.87 9.91a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.78 1h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.91a16 16 0 0 0 6.29 6.29l1.17-1.17a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
            <input
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="Mfano: 0712 345 678"
              inputMode="tel"
            />
          </div>

          <label className={s.label}>SMS ya malipo <span className={s.req}>*</span></label>
          <div className={`${s.inp} ${s.textarea}`}>
            <textarea
              value={sms}
              onChange={e => setSms(e.target.value)}
              placeholder="Bandika SMS nzima uliyopokea baada ya kulipa"
              rows={4}
            />
          </div>
          <p className={s.fieldNote}>Nakili SMS nzima — mfano: &quot;Umefanikiwa kulipa TZS 2,500 kwenda 0763795801…&quot;</p>

          <div style={{ marginTop: 14, display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="submit"
              className={`${s.btn}${canSubmit ? ' ' + s.btnFill : ' ' + s.btnDis}`}
              disabled={!canSubmit}
            >
              {sending ? <><span className={s.spin} /> Inatuma...</> : 'Thibitisha'}
            </button>
          </div>
        </form>
      </div>

      {/* Payment history */}
      <div className={s.card}>
        <div className={s.secHdr}>Malipo yangu</div>
        <div style={{ padding: '0 0 4px' }}>
          {loadingHist ? (
            <div className={s.loadRow}><span className={s.spin} /> Inapakia...</div>
          ) : history.length === 0 ? (
            <div className={s.empty}>
              <p className={s.emptyTitle}>Hakuna malipo bado.</p>
            </div>
          ) : (
            <table className={s.histTable} style={{ marginBottom: 0 }}>
              <thead>
                <tr>
                  <th>Na.</th>
                  <th>Tarehe</th>
                  <th>TZS</th>
                  <th>Hali</th>
                </tr>
              </thead>
              <tbody>
                {history.map((d, i) => (
                  <tr key={d.order_id}>
                    <td>{i + 1}</td>
                    <td>{fmtDate(d.created_at)}</td>
                    <td>{d.amount.toLocaleString()}</td>
                    <td>{statusBadge(d.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Contact */}
      <div className={s.card}>
        <div className={s.secHdr}>Maswali au matatizo?</div>
        <table className={s.kv} style={{ marginBottom: 0 }}>
          <tbody>
            <tr>
              <td>Simu</td>
              <td><a href={`tel:${CONTACT.simuLabel}`} style={{ color: '#0d4a8b', fontWeight: 600 }}>{CONTACT.simuLabel}</a></td>
            </tr>
            <tr>
              <td>WhatsApp</td>
              <td><a href={`https://wa.me/${CONTACT.whatsapp}`} target="_blank" rel="noreferrer" style={{ color: '#2f855a', fontWeight: 600 }}>{CONTACT.whatsappLabel}</a></td>
            </tr>
          </tbody>
        </table>
      </div>

    </div>
  );
}
