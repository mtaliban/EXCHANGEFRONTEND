'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { login, login2FA } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import AdminCode from '@/components/admin/AdminCode';
import PublicLayout from '@/components/public/PublicLayout';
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
  const setAuth = useAuth((st) => st.setAuth);

  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [emptyErr, setEmptyErr] = useState(false);
  const [modal, setModal] = useState<Modal | null>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const cancelledRef = useRef(false);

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

  function isNetworkErr(err: unknown) {
    const e = err as Record<string, unknown>;
    return (
      !e?.response &&
      (e?.message === 'Network Error' ||
        e?.code === 'ERR_NETWORK' ||
        e?.code === 'ERR_CONNECTION_REFUSED')
    );
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    cancelledRef.current = false;
    setLoading(true);
    try {
      const res: any = await login(phone.trim());
      if (cancelledRef.current) return;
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
    } catch (err: unknown) {
      if (cancelledRef.current) return;
      if (isNetworkErr(err)) {
        setModal({ kind: 'network' });
      } else {
        setModal({ kind: 'notfound', phone: phone.trim() });
      }
    } finally {
      if (!cancelledRef.current) setLoading(false);
    }
  }

  function ghairi() {
    cancelledRef.current = true;
    setLoading(false);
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
      <div className={s.wrap}>
        <div className={s.card}>

          {/* ── LEFT SIDEBAR (desktop) ── */}
          <aside className={s.sidebar}>
            <div className={s.sideLogoWrap}>
              <Image
                src="/images/LOGOL.png"
                alt="Kubadilishana Portal"
                width={110}
                height={110}
                priority
              />
            </div>
            <p className={s.sideTitle}>Kubadilishana Vituo</p>
            <p className={s.sideSub}>Ingia kwenye akaunti yako</p>
          </aside>

          {/* ── RIGHT CONTENT ── */}
          <div className={s.content}>

            {/* Mobile page header */}
            <div className={s.mobileHdr}>
              <div className={s.logoWrap}>
                <Image
                  src="/images/LOGOL.png"
                  alt="Kubadilishana Portal"
                  width={96}
                  height={96}
                  priority
                  className={s.logoImg}
                />
              </div>
            </div>

            {/* Step header */}
            <div className={s.stepHdr}>
              <div>
                <h2 className={s.stepTitle}>Ingia</h2>
                <p className={s.stepSub}>Weka namba yako ya simu kuingia</p>
              </div>
            </div>

          {/* Form */}
          <form
            className={s.inputArea}
            onSubmit={twoFA ? (e) => e.preventDefault() : onSubmit}
            noValidate
          >
            <label htmlFor="phone" className={s.label}>
              {isEmail ? 'Email ya Admin' : 'Namba ya Simu'}{' '}
              <span className={s.req}>*</span>
            </label>

            <div className={`${s.inp} ${emptyErr ? s.inpErr : ''}`}>
              {isEmail ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                  stroke="#4a5568" strokeWidth="2" strokeLinecap="round"
                  strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="14" rx="2"/>
                  <path d="m3 7 9 6 9-6"/>
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                  stroke="#4a5568" strokeWidth="1.7" strokeLinecap="round"
                  strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z"/>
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
                <div className={s.forgotRow}>
                  <Link href="/forgot-number" className={s.forgotLink}>
                    Umesahau namba? Bonyeza hapa
                  </Link>
                </div>

                <div className={s.btnWrap}>
                  <button
                    type="submit"
                    className={`${s.btn} ${loading || !phone.trim() ? s.btnLoading : s.btnNormal}`}
                    disabled={loading}
                  >
                    {loading ? 'Inaingia...' : 'Ingia'}
                  </button>
                </div>

                <div className={s.regRow}>
                  Huna akaunti?{' '}
                  <Link href="/register" className={s.forgotLink}>Jisajili sasa</Link>
                </div>
              </>
            )}
          </form>
          </div>
        </div>
      </div>

      {/* ── Bottom sheet loading overlay ── */}
      {loading && (
        <>
          <div className={s.overlay} />
          <div className={s.sheet}>
            <div className={s.sheetHandle} />
            <div className={s.sheetRow}>
              <div className={s.sheetLogo}>
                <Image
                  src="/images/LOGOL.png"
                  alt="Kubadilishana Portal"
                  width={56}
                  height={56}
                />
              </div>
              <div className={s.sheetInfo}>
                <div className={s.sheetTitle}>Inaingia&hellip;</div>
                <div className={s.sheetPhone}>{phone.trim()}</div>
              </div>
              <div className={s.sheetSpinner} aria-hidden="true" />
            </div>
            <div className={s.progressBar}>
              <div className={s.progressInner} />
            </div>
            <div className={s.sheetCancel} role="button" tabIndex={0}
              onClick={ghairi}
              onKeyDown={(e) => e.key === 'Enter' && ghairi()}>
              Ghairi
            </div>
          </div>
        </>
      )}

      {/* ── Error modals ── */}
      {modal && (
        <div className={s.modalOverlay} onClick={closeModal}>
          <div className={s.pop} onClick={(e) => e.stopPropagation()}>

            {/* Namba si sahihi */}
            {modal.kind === 'invalid' && (
              <>
                <div className={`${s.ck} ${s.ckRed}`}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none"
                    stroke="#e53e3e" strokeWidth="2.5" strokeLinecap="round"
                    aria-hidden="true">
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

            {/* Akaunti haipo */}
            {modal.kind === 'notfound' && (
              <>
                <div className={`${s.ck} ${s.ckBlue}`}>
                  <span className={s.ckLetter} style={{ color: '#0d4a8b' }}>i</span>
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

            {/* Hakuna mtandao */}
            {modal.kind === 'network' && (
              <>
                <div className={`${s.ck} ${s.ckOrange}`}>
                  <span className={s.ckLetter} style={{ color: '#dd6b20' }}>!</span>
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
