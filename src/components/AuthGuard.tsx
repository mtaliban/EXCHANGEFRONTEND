'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { getMe, getNeedsPrompt } from '@/lib/api';
import { useT } from '@/lib/i18n';
import Spinner from '@/components/Spinner';
import { HasMatchPromptModal } from '@/components/PromptModals';

/**
 * Optimistic auth: if we have token+user in the store, render children immediately.
 * We refresh user info from the API once per session in the background.
 * If the refresh 401s, we log out.
 *
 * IMPORTANT: Wait for localStorage rehydration before redirecting.
 * Without this, a page refresh briefly sees token=null (before rehydration)
 * and redirects to /login — even though the token exists in localStorage.
 */
export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const t = useT();
  const router = useRouter();
  const { token, user, setUser, logout } = useAuth();
  const pathname = usePathname();
  const verifiedRef = useRef(false);
  const [hydrated, setHydrated] = useState(() =>
    typeof window !== 'undefined' && !!useAuth.persist?.hasHydrated?.()
  );
  const [promptData, setPromptData] = useState<{
    needs_profile_completion: boolean;
    needs_has_match_prompt: boolean;
    missing_fields: string[];
  } | null>(null);

  // Wait for localStorage rehydration before checking auth
  useEffect(() => {
    if (useAuth.persist?.hasHydrated?.()) {
      setHydrated(true);
      return;
    }
    const unsub = useAuth.persist?.onFinishHydration?.(() => setHydrated(true));
    if (!unsub) { setHydrated(true); return; }
    return unsub;
  }, []);

  // Redirect only if truly no credentials (after hydration)
  useEffect(() => {
    if (!hydrated || token) return;
    // User ametoka — futa flag ya prompt ili aiulizwe tena atakapoingia
    try { sessionStorage.removeItem('kv_hmp_answered'); } catch {}
    const path = window.location.pathname;
    if (path && path !== '/login' && path !== '/register' && path !== '/forgot-password' && path !== '/reset-password') {
      try { sessionStorage.setItem('kv_return_to', path); } catch {}
    }
    router.replace('/login');
  }, [hydrated, token, router]);

  // Admin guard: mtu wa kawaida haingii kwenye /admin/*
  const isAdminPath = hydrated && pathname?.startsWith('/admin');
  const isAdmin = (user as any)?.is_admin;
  useEffect(() => {
    if (!hydrated || !user || !pathname) return;
    if (isAdminPath && !isAdmin) {
      router.replace('/dashboard');
    }
  }, [hydrated, user, pathname, router, isAdminPath, isAdmin]);

  // Background refresh (once per session)
  useEffect(() => {
    if (!token || verifiedRef.current) return;
    verifiedRef.current = true;
    getMe()
      .then((me) => { setUser(me); })
      .catch((err) => {
        verifiedRef.current = false;
        const status = err?.response?.status ?? err?.status;
        if (status === 401) {
          logout();
          router.replace('/login');
        }
        // Kosa lingine (network, 500, nk.) — token bado halali, endelea tu
      });
  }, [token, setUser, logout, router]);

  // Re-fetch prompt settings kila pathname/user inabadilika — bypass cache ili
  // data iwe FRESH. user ipo kwenye deps: ikisasishwa (baada ya rehydration au
  // getMe), effect inafyatuka upya ili watumiaji wapata prompt mara ya kwanza.
  useEffect(() => {
    if (!token || !user || isAdmin) return;
    getNeedsPrompt(true).then(setPromptData).catch(() => {});
  }, [token, user, pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  // Real-time: admin akibadilisha has_match_prompt setting → modal inawaka/inazima
  // PAPO HAPO bila mtumiaji kurefresh au kubadilisha ukurasa.
  useEffect(() => {
    if (!token || !user || isAdmin) return;
    const handler = (e: Event) => {
      const p = (e as CustomEvent).detail;
      if (p?.setting === 'has_match_prompt') {
        getNeedsPrompt(true).then(setPromptData).catch(() => {});
      }
    };
    window.addEventListener('kv:settings-changed', handler);
    return () => window.removeEventListener('kv:settings-changed', handler);
  }, [token, user, isAdmin]); // eslint-disable-line react-hooks/exhaustive-deps

  // Show spinner while hydration is in progress
  if (!hydrated) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Spinner label={t('msg.loading')} />
      </div>
    );
  }

  if (!token) return null;
  if (!user) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Spinner label={t('msg.loading')} />
      </div>
    );
  }

  if (isAdminPath && !isAdmin) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Spinner label={t('msg.loading')} />
      </div>
    );
  }

  // Profile gate: inazuia dashboard KABISA — children hazionekani nyuma yake.
  // Admin akizima gate kwenye settings → pathname inabadilika → getNeedsPrompt()
  // inaitwa tena → modal inatoweka PAPO HAPO bila logout.
  // Onyesha prompt tu kama backend inasema "onyesha" NA user hajajibu session hii
  const alreadyAnswered = typeof window !== 'undefined' && !!sessionStorage.getItem('kv_hmp_answered');
  const showHasMatchPrompt = !!promptData?.needs_has_match_prompt && !alreadyAnswered;

  return (
    <>
      {children}
      {showHasMatchPrompt && (
        <HasMatchPromptModal
          onDone={() => {
            try { sessionStorage.setItem('kv_hmp_answered', '1'); } catch {}
            setPromptData((p) => p ? { ...p, needs_has_match_prompt: false } : p);
          }}
        />
      )}
    </>
  );
}
