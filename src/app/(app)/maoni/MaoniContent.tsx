'use client';

import { useEffect, useRef, useState } from 'react';
import { myFeedback, submitFeedback, extractErrorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { getInitial } from '@/lib/initials';
import { parseServerDate } from '@/lib/dates';
import { useLive } from '@/lib/liveSocket';
import { useUnreadStore } from '@/lib/unreadStore';
import s from '../user.module.css';

type FeedbackItem = {
  id?: string;
  feedback_id?: string;
  message: string;
  created_at: string;
  status: string;
  admin_reply?: string;
  admin_replied_at?: string;
};

function fmtDateTime(iso: string): string {
  const d = parseServerDate(iso);
  if (!d) return iso;
  return d.toLocaleString('sw-TZ', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export default function MaoniContent() {
  const { user } = useAuth();
  const initials = getInitial(user?.full_name);
  const { subscribe } = useLive();

  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [history, setHistory] = useState<FeedbackItem[]>([]);
  const [loadingHist, setLoadingHist] = useState(true);
  const sentTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function loadHistory() {
    myFeedback()
      .then((data: any) => {
        const list = data?.items ?? data?.feedback ?? data?.results ?? data;
        setHistory(Array.isArray(list) ? list : []);
      })
      .catch(() => {})
      .finally(() => setLoadingHist(false));
  }

  useEffect(() => { loadHistory(); }, []);
  useEffect(() => { useUnreadStore.getState().clear('/maoni'); }, []);
  useEffect(() => () => { if (sentTimer.current) clearTimeout(sentTimer.current); }, []);

  // Jibu la admin linafika papo hapo (WebSocket)
  useEffect(() => {
    const un = subscribe('notification', (p: any) => {
      if (p?.type === 'feedback.replied') loadHistory();
    });
    return () => un();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subscribe]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim()) return;
    setSending(true);
    setErr(null);
    setSent(false);
    try {
      await submitFeedback({ subject: 'Maoni', message: message.trim() });
      if (sentTimer.current) clearTimeout(sentTimer.current);
      setSent(true);
      sentTimer.current = setTimeout(() => setSent(false), 4000);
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
        <form onSubmit={handleSubmit} style={{ padding: 18 }}>
          <p style={{ margin: 0, fontSize: 14, color: '#4a5568', lineHeight: 1.5 }}>
            Una wazo, ushauri au tatizo? Tuandikie, tutakujibu.
          </p>

          {err && (
            <div style={{ background: '#fff5f5', border: '1px solid #feb2b2', borderRadius: 4, padding: '8px 12px', fontSize: 13, color: '#c53030', marginTop: 12 }}>
              {err}
            </div>
          )}
          {sent && (
            <div style={{ background: '#f0fff4', border: '1px solid #9ae6b4', borderRadius: 4, padding: '8px 12px', fontSize: 13, color: '#2f855a', marginTop: 12 }}>
              Maoni yako yametumwa. Tutakujibu hivi karibuni.
            </div>
          )}

          <label className={s.label} style={{ margin: '14px 0 6px' }}>Ujumbe wako <span className={s.req}>*</span></label>
          <div className={`${s.inp} ${s.textarea}`} style={{ height: 110 }}>
            <textarea
              value={message}
              onChange={e => { setMessage(e.target.value); if (sent) setSent(false); }}
              placeholder="Andika maoni au tatizo lako kwa ufupi"
              rows={4}
            />
          </div>

          <button
            type="submit"
            className={`${s.btn}${canSubmit ? ' ' + s.btnFill : ' ' + s.btnDis}`}
            disabled={!canSubmit}
            style={{ display: 'flex', width: '100%', marginTop: 14 }}
          >
            {sending ? <><span className={s.spin} /> Inatuma...</> : 'Tuma'}
          </button>
        </form>
      </div>

      {/* Feedback history */}
      <div className={s.card} style={{ padding: 18, marginTop: 16 }}>
        <div style={{ fontWeight: 600, fontSize: 15, color: '#1a202c', marginBottom: 10 }}>Maoni yangu</div>
        {loadingHist ? (
          <div className={s.loadRow}><span className={s.spin} /> Inapakia...</div>
        ) : history.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '28px 10px', color: '#718096' }}>
            <div style={{ fontWeight: 600, color: '#4a5568' }}>Bado hakuna maoni</div>
            <div style={{ fontSize: 13, marginTop: 4 }}>Maoni utakayotuma yataonekana hapa.</div>
          </div>
        ) : (
          history.map(item => (
            <div key={item.id || item.feedback_id} className={s.threadItem}>
              {/* Thread header */}
              <div className={s.threadHdr}>
                <span>{fmtDateTime(item.created_at)}</span>
                {item.admin_reply
                  ? <span className={s.stGreen}>Admin amejibu</span>
                  : <span className={s.stRed}>Inasubiri jibu</span>}
              </div>

              {/* User message */}
              <div className={s.msgRow}>
                <div className={s.msgAv}>{initials}</div>
                <div className={s.msgContent}>
                  <div className={s.msgLabel}>Wewe</div>
                  <div>{item.message}</div>
                </div>
              </div>

              {/* Admin reply */}
              {item.admin_reply && (
                <div className={`${s.msgRow} ${s.adminReply}`}>
                  <div className={`${s.msgAv} ${s.msgAvAdmin}`}>A</div>
                  <div className={s.msgContent}>
                    <div className={s.msgLabel}>
                      Admin
                      {item.admin_replied_at && (
                        <span style={{ fontSize: 12, color: '#718096', fontWeight: 400 }}>
                          {' '}· amejibu {fmtDateTime(item.admin_replied_at)}
                        </span>
                      )}
                    </div>
                    <div>{item.admin_reply}</div>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

    </div>
  );
}
