'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { getMe, getNeedsPrompt } from '@/lib/api';
import { useT } from '@/lib/i18n';
import Spinner from '@/components/Spinner';
import { ProfileGateModal, HasMatchPromptModal } from '@/components/PromptModals';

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
  const [hydrated, setHydrated] = useState(() => useAuth.persist.hasHydrated());
  const [promptData, setPromptData] = useState<{
    needs_profile_completion: boolean;
    needs_has_match_prompt: boolean;
    missing_fields: string[];
  } | null>(null);

  // Wait for localStorage rehydration before checking auth
  useEffect(() => {
    if (useAuth.persist.hasHydrated()) {
      setHydrated(true);
      return;
    }
    const unsub = useAuth.persist.onFinishHydration(() => setHydrated(true));
    return unsub;
  }, []);

  // Redirect only if truly no credentials (after hydration)
  useEffect(() => {
    if (!hydrated || token) return;
    const path = window.location.pathname;
    // Don't save /login as return URL (causes redirect loop)
    if (path && path !== '/login' && path !== '/register' && path !== '/forgot-password' && path !== '/reset-password') {
      try { sessionStorage.setItem('kv_return_to', path); } catch {}
    }
    router.replace('/login');
  }, [hydrated, token, router]);

  // Admin guard: mtu wa kawaida haingii kwenye /admin/*
  // NB: TUMA render-time check pamoja na useEffect ili isionekane content
  // kabla ya ku-redirect.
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
      .then((me) => {
        setUser(me);
        if (!me.is_admin) {
          getNeedsPrompt().then(setPromptData).catch(() => {});
        }
      })
      .catch(() => {
        verifiedRef.current = false;
        logout();
        router.replace('/login');
      });
  }, [token, setUser, logout, router]);

  // Show spinner while hydration is in progress — NOT a redirect
  if (!hydrated) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Spinner label={t('msg.loading')} />
      </div>
    );
  }

  // Only block the render if we truly have nothing yet (after hydration)
  if (!token) return null;
  if (!user) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Spinner label={t('msg.loading')} />
      </div>
    );
  }

  // Block rendering kabla ya ku-redirect — mtu wa kawaida haioni admin content
  if (isAdminPath && !isAdmin) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Spinner label={t('msg.loading')} />
      </div>
    );
  }

  // Show profile gate modal first, then has_match prompt
  const showProfileGate = !!(promptData?.needs_profile_completion && promptData.missing_fields.length > 0);
  const showHasMatchPrompt = !showProfileGate && !!promptData?.needs_has_match_prompt;

  return (
    <>
      {children}
      {showProfileGate && (
        <ProfileGateModal
          missingFields={promptData!.missing_fields}
          onDone={() => setPromptData((p) => p ? { ...p, needs_profile_completion: false, missing_fields: [] } : p)}
        />
      )}
      {showHasMatchPrompt && (
        <HasMatchPromptModal
          onDone={() => setPromptData((p) => p ? { ...p, needs_has_match_prompt: false } : p)}
        />
      )}
    </>
  );
}
