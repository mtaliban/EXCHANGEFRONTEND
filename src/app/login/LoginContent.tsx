'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { login, login2FA } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import PublicLayout from '@/components/public/PublicLayout';
import AdminCode from '@/components/admin/AdminCode';
import s from './login.module.css';

/* ---------- Modal types ---------- */
type ModalKind = 'invalid' | 'notfound' | 'network';
interface Modal { kind: ModalKind; phone?: string }

/* ---------- Phone validation ---------- */
function isValidPhone(v: string) {
  return /^(\+?255|0)\d{9}$/.test(v.replace(/[\s-]/g, ''));
}

export default function LoginContent() {
  const router = useRouter();
  const setAuth = useAuth((s) => s.setAuth);

  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [emptyErr, setEmptyErr] = useState(false);  // inline "inahitajika" error
  const [modal, setModal] = useState<Modal | null>(null);
  const phoneRef = useRef<HTMLInputElement>(null);

  const [twoFA, setTwoFA] = useState<{ email: string } | null>(null);
  const isEmail = phone.includes('@');

  /* Namba kutoka URL ?phone= */
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const p = new URLSearchParams(window.location.search).get('phone');
    if (p) setPhone(decodeURIComponent(p));
  }, []);

  function onChange(v: string) {
    setPhone(v);
    setEmptyErr(false);
  }

  /* Validate on submit */
  function validate(): boolean {
    const v = phone.trim();
    if (!v) {
      setEmptyErr(true);
      phoneRef.current?.focus();
      return false;
    }
    if (!isEmail && !isValidPhone(v)) {
      setModal({ kind: 'invalid' });
      return false;
    }
    return true;
  }

  function isNetworkErr(err: any) {
    return (
      !err?.response &&
      (err?.message === 'Network Error' ||
        err?.code === 'ERR_NETWORK' ||
        err?.code === 'ERR_CONNECTION_REFUSED')
    );
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const res: any = await login(phone.trim());
      if (res.two_factor_required) {
        setTwoFA({ email: res.email });
        setLoading(false);
        return;
      }
      setAuth(res.access_token, {
        user_id: res.user_id,
        full_name: res.full_name,
        phone_primary: res.phone_primary || phone.trim(),
        category: (res.category as 'health' | 'education') || undefined,
        cadre_code: res.cadre_code,
        is_admin: res.is_admin,
        is_verified: res.is_verified,
      });
      const ret = sessionStorage.getItem('kv_return_to');
      if (ret) { sessionStorage.removeItem('kv_return_to'); router.push(ret); }
      else router.push(res.is_admin ? '/admin' : '/dashboard');
    } catch (err: any) {
      if (isNetworkErr(err)) {
        setModal({ kind: 'network' });
      } else {
        setModal({ kind: 'notfound', phone: phone.trim() });
      }
    } finally {
      setLoading(false);
    }
  }

  /* ---------- Admin 2FA ---------- */
  async function thibitishaCode(code: string): Promise<boolean> {
    try {
      const res = await login2FA(twoFA!.email, code);
      setAuth(res.access_token, {
        user_id: res.user_id,
        full_name: res.full_name,
        phone_primary: res.phone_primary || twoFA!.email,
        category: (res.category as 'health' | 'education') || undefined,
        cadre_code: res.cadre_code,
        is_admin: res.is_admin,
        is_verified: res.is_verified,
      });
      return true;
    } catch { return false; }
  }

  function ingiaAdmin() {
    const ret = sessionStorage.getItem('kv_return_to');
    if (ret) { sessionStorage.removeItem('kv_return_to'); router.push(ret); }
    else router.push('/admin');
  }

  async function tumaCodeUpya() { await login(twoFA!.email); }
  function rudiKuingia() { setTwoFA(null); }

  const closeModal = () => setModal(null);

  return (
    <PublicLayout active="/login">
      <div className={s.loginWrap}>
        <div className={s.card}>

          {/* Logo + heading */}
          <div className={s.logoCenter}>
            <Image
              src="/images/LOGOL.png"
              alt="Kubadilishana Portal"
              width={160}
              height={160}
              priority
              className={s.logoImg}
            />
            <div className={s.cardTitle}>Ingia</div>
            <div className={s.cardSub}>Weka namba yako ya simu kuingia</div>
          </div>

          <form onSubmit={twoFA ? (e) => e.preventDefault() : onSubmit} noValidate>
            <label htmlFor="phone" className={s.label}>
              {isEmail ? 'Email ya Admin' : 'Namba ya Simu'}{' '}
              <span className={s.req}>*</span>
            </label>

            <div className={`${s.inp} ${emptyErr ? s.inpErr : ''}`}>
              {isEmail ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>
                </svg>
              )}
              <input
                ref={phoneRef}
                id="phone"
                name="phone"
                type="text"
                inputMode={isEmail ? 'email' : 'tel'}
                autoComplete={isEmail ? 'email' : 'tel'}
                placeholder={isEmail ? 'admin@kubadilishana.go.tz' : 'Weka namba ya simu'}
                value={phone}
                onChange={(e) => onChange(e.target.value)}
                disabled={!!twoFA || loading}
              />
            </div>

            {/* Inline error — tupu tu (page 7) */}
            {emptyErr && (
              <p className={s.fieldMsg}>Namba ya simu inahitajika.</p>
            )}

            {twoFA ? (
              <AdminCode
                thibitisha={thibitishaCode}
                umeingia={ingiaAdmin}
                tumaUpya={tumaCodeUpya}
                rudi={rudiKuingia}
              />
            ) : (
              <>
                {/* Forgot — kulia, JUU ya button */}
                <div className={s.forgotRow}>
                  <Link href="/forgot-number" className={s.forgotLink}>
                    Umesahau namba? Bonyeza hapa
                  </Link>
                </div>

                <button
                  type="submit"
                  className={`${s.btn} ${loading ? s.btnOn : s.btnDis}`}
                  disabled={loading}
                >
                  {loading ? 'Inaingia…' : 'Ingia'}
                </button>

                <div className={s.regRow}>
                  Huna akaunti?{' '}
                  <Link href="/register" className={s.regLink}>Jisajili sasa</Link>
                </div>
              </>
            )}
          </form>
        </div>
      </div>

      {/* ── Modals ── */}
      {modal && (
        <div className={s.overlay} onClick={closeModal}>
          <div className={s.pop} onClick={(e) => e.stopPropagation()}>

            {/* Page 8: Namba si sahihi */}
            {modal.kind === 'invalid' && (
              <>
                <div className={`${s.ck} ${s.ckRed}`}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#e53e3e" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                    <path d="M18 6 6 18M6 6l12 12"/>
                  </svg>
                </div>
                <div className={s.popTitle}>Namba si sahihi</div>
                <div className={s.popBody}>Tafadhali andika namba sahihi ya simu yenye tarakimu 10.</div>
                <div className={s.popBtns}>
                  <button className={`${s.popBtn} ${s.popBtnBlue}`} onClick={closeModal}>Sawa</button>
                </div>
              </>
            )}

            {/* Page 9: Akaunti haipo */}
            {modal.kind === 'notfound' && (
              <>
                <div className={`${s.ck} ${s.ckBlue}`}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0d4a8b" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>
                  </svg>
                </div>
                <div className={s.popTitle}>Akaunti haipo</div>
                <div className={s.popBody}>
                  Hakuna akaunti iliyosajiliwa kwa namba{' '}
                  <b>{modal.phone}</b>.
                </div>
                <div className={s.popBtns}>
                  <button className={`${s.popBtn} ${s.popBtnOut}`} onClick={closeModal}>Ghairi</button>
                  <Link href="/register" className={`${s.popBtn} ${s.popBtnBlue}`}>Jisajili</Link>
                </div>
              </>
            )}

            {/* Page 10: Hakuna mtandao */}
            {modal.kind === 'network' && (
              <>
                <div className={`${s.ck} ${s.ckOrange}`}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#dd6b20" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                    <path d="M12 9v4M12 17v.5"/><circle cx="12" cy="12" r="9"/>
                  </svg>
                </div>
                <div className={s.popTitle}>Hakuna mtandao</div>
                <div className={s.popBody}>Angalia muunganisho wako wa intaneti kisha ujaribu tena.</div>
                <div className={s.popBtns}>
                  <button className={`${s.popBtn} ${s.popBtnBlue}`} onClick={closeModal}>Jaribu tena</button>
                </div>
              </>
            )}

          </div>
        </div>
      )}
    </PublicLayout>
  );
}
