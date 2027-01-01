'use client';

import { useEffect, useState } from 'react';
import { myFeedback, submitFeedback, extractErrorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { getInitial } from '@/lib/initials';
import s from '../user.module.css';

type FeedbackItem = {
  feedback_id: string;
  message: string;
  created_at: string;
  status: string;
  admin_reply?: string;
  admin_replied_at?: string;
};

function fmtDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('sw-TZ', {
      day: 'numeric', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  } catch { return iso; }
}

export default function MaoniContent() {
  const { user } = useAuth();
  const initials = getInitial(user?.full_name);

  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [history, setHistory] = useState<FeedbackItem[]>([]);
  const [loadingHist, setLoadingHist] = useState(true);

  function loadHistory() {
    setLoadingHist(true);
    myFeedback()
      .then((data: any) => {
        const list = data?.feedback ?? data?.results ?? data;
        setHistory(Array.isArray(list) ? list : []);
      })
      .catch(() => {})
      .finally(() => setLoadingHist(false));
  }

  useEffect(() => { loadHistory(); }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim()) return;
    setSending(true);
    setErr(null);
    setSent(false);
    try {
      await submitFeedback({ subject: 'Maoni', message: message.trim() });
      setSent(true);
      setMessage('');
      loadHistory();
    } catch (ex) {
      setErr(extractErrorMessage(ex, 'Imeshindikana kutuma. Jaribu tena.'));
    } finally {
      setSending(false);
    }
  }

  const canSubmit = message.trim().length > 2 && !sending;

  return (
    <div className={s.wrap}>

      {/* Write feedback card */}
      <div className={s.card}>
        <div className={s.secHdr}>Andika maoni yako</div>
        <form onSubmit={handleSubmit} style={{ padding: '12px 14px' }}>
          <p style={{ margin: '0 0 10px', fontSize: 13.5, color: '#4a5568', lineHeight: 1.5 }}>
            Una wazo, ushauri au tatizo? Tuandikie, tutakujibu.
          </p>

          {err && (
            <div style={{ background: '#fff5f5', border: '1px solid #feb2b2', borderRadius: 4, padding: '8px 12px', fontSize: 13, color: '#c53030', marginBottom: 12 }}>
              {err}
            </div>
          )}
          {sent && (
            <div style={{ background: '#f0fff4', border: '1px solid #9ae6b4', borderRadius: 4, padding: '8px 12px', fontSize: 13, color: '#2f855a', marginBottom: 12 }}>
              Maoni yako yametumwa. Tutakujibu hivi karibuni.
            </div>
          )}

          <label className={s.label}>Ujumbe wako <span className={s.req}>*</span></label>
          <div className={`${s.inp} ${s.textarea}`}>
            <textarea
              value={message}
              onChange={e => setMessage(e.target.value)}
              placeholder="Andika maoni au tatizo lako kwa ufupi"
              rows={4}
            />
          </div>

          <div style={{ marginTop: 14, display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="submit"
              className={`${s.btn}${canSubmit ? ' ' + s.btnFill : ' ' + s.btnDis}`}
              disabled={!canSubmit}
            >
              {sending ? <><span className={s.spin} /> Inatuma...</> : 'Tuma'}
            </button>
          </div>
        </form>
      </div>

      {/* Feedback history */}
      <div className={s.card}>
        <div className={s.secHdr}>Maoni yangu</div>
        <div style={{ padding: '4px 0' }}>
          {loadingHist ? (
            <div className={s.loadRow}><span className={s.spin} /> Inapakia...</div>
          ) : history.length === 0 ? (
            <div className={s.empty}>
              <p className={s.emptyTitle}>Bado hakuna maoni</p>
              <p className={s.emptyBody}>Maoni utakayotuma yataonekana hapa.</p>
            </div>
          ) : (
            <div style={{ padding: '4px 12px 12px' }}>
              {history.map(item => (
                <div key={item.feedback_id} className={s.threadItem}>
                  {/* Thread header */}
                  <div className={s.threadHdr}>
                    <span>{fmtDateTime(item.created_at)}</span>
                    {item.admin_reply
                      ? <span className={s.stGreen}>Admin amejibu</span>
                      : <span className={s.stRed} style={{ color: '#c05621', borderColor: '#f6ad55', background: '#fffaf0' }}>Inasubiri jibu</span>}
                  </div>

                  {/* User message */}
                  <div className={s.msgRow}>
                    <div className={s.msgAv}>{initials}</div>
                    <div className={s.msgContent}>
                      <div className={s.msgLabel}>Wewe:</div>
                      {item.message}
                    </div>
                  </div>

                  {/* Admin reply */}
                  {item.admin_reply && (
                    <div className={`${s.msgRow} ${s.adminReply}`}>
                      <div className={`${s.msgAv} ${s.msgAvAdmin}`}>A</div>
                      <div className={s.msgContent}>
                        <div className={s.msgLabel}>
                          Admin{item.admin_replied_at ? ` · amejibu ${fmtDateTime(item.admin_replied_at)}` : ''}:
                        </div>
                        {item.admin_reply}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
