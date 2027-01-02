"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import AppIcon from "@/components/app/AppIcon";
import s from "./public.module.css";
import { CONTACT } from "@/lib/contact";
import { usePublicLang, type PubLang } from "./PublicLang";

export const PUBLIC_NAV = [
  { href: "/", icon: "home", sw: "Nyumbani", en: "Home" },
  { href: "/about", icon: "info", sw: "Kuhusu Sisi", en: "About Us" },
  { href: "/services", icon: "menu", sw: "Huduma Zetu", en: "Our Services" },
  { href: "/projects", icon: "grid", sw: "Miradi Yetu", en: "Our Projects" },
  { href: "/contact", icon: "phoneCall", sw: "Wasiliana Nasi", en: "Contact Us" },
];

const T = {
  sw: {
    menu: "Menyu",
    login: "Ingia",
    register: "Jisajili",
    phone: "Simu",
    whatsapp: "WhatsApp",
    email: "Barua Pepe",
    rights: "Haki zote zimehifadhiwa.",
    tagline1: "KUBADILISHANA PORTAL",
    tagline2: "MFUMO WA KUBADILISHANA VITUO VYA KAZI",
    tagline3: "KWA WATUMISHI WA UMMA",
  },
  en: {
    menu: "Menu",
    login: "Sign in",
    register: "Sign up",
    phone: "Phone",
    whatsapp: "WhatsApp",
    email: "Email",
    rights: "All rights reserved.",
    tagline1: "KUBADILISHANA PORTAL",
    tagline2: "STATION EXCHANGE SYSTEM FOR PUBLIC SERVANTS",
    tagline3: "TANZANIA",
  },
};

export default function PublicLayout({ active, children }: { active: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const { lang, setLang } = usePublicLang();
  const t = T[lang];

  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);

  const label = (n: (typeof PUBLIC_NAV)[number]) => (lang === "en" ? n.en : n.sw);

  return (
    <div className={s.shell}>
      {/* ── Banner (desktop) ── */}
      <div className={s.banner}>
        <div className={s.banIn}>
          <Image
            src="/images/LOGOL.png"
            alt="Kubadilishana Portal"
            width={62}
            height={62}
            className={s.banLogo}
            priority
          />
          <span className={s.banName}>Kubadilishana Portal</span>
          <div className={s.banTag}>
            {t.tagline1}<br />{t.tagline2}<br />{t.tagline3}
          </div>
        </div>
      </div>

      {/* ── Sticky nav ── */}
      <header className={s.header}>
        <div className={s.headerIn}>
          {/* Desktop inline links */}
          <nav className={s.desktopNav}>
            {PUBLIC_NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={`${s.navItem} ${active === n.href ? s.navItemOn : ""}`}
              >
                <AppIcon name={n.icon} size={15} />
                {label(n)}
              </Link>
            ))}
          </nav>

          {/* Desktop login/register */}
          <div className={s.desktopNavBtns}>
            <span className={s.navSep} />
            <Link href="/login" className={s.btnLogin}>
              <AppIcon name="login" size={15} />
              {t.login}
            </Link>
            <Link href="/register" className={s.btnRegister}>
              <AppIcon name="userPlus" size={15} />
              {t.register}
            </Link>
          </div>

          {/* Mobile: hamburger LEFT, lang toggle RIGHT */}
          <button
            className={`${s.menuBtn} ${open ? s.menuBtnOn : ""}`}
            aria-label={t.menu}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            <span className={`${s.burger} ${open ? s.burgerX : ""}`}><i /><i /><i /></span>
          </button>
          <span className={s.spacer} />
          <div className={s.lang}>
            {(["SW", "EN"] as const).map((l) => (
              <button
                key={l}
                className={(lang === "sw" ? "SW" : "EN") === l ? s.langOn : ""}
                aria-pressed={(lang === "sw" ? "SW" : "EN") === l}
                onClick={() => setLang(l.toLowerCase() as PubLang)}
              >
                {l}
              </button>
            ))}
          </div>

          {/* Mobile popup */}
          <nav className={`${s.pop} ${open ? s.popOpen : ""}`} aria-hidden={!open}>
            {PUBLIC_NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setOpen(false)}
                tabIndex={open ? 0 : -1}
                className={`${s.popItem} ${active === n.href ? s.popItemOn : ""}`}
              >
                <span className={s.popIc}><AppIcon name={n.icon} size={18} /></span>
                <span style={{ flex: 1 }}>{label(n)}</span>
                <AppIcon name="arrowR" size={15} />
              </Link>
            ))}
            <div className={s.popBtns}>
              <Link href="/login" className={s.btnOut} tabIndex={open ? 0 : -1}>
                <AppIcon name="login" size={15} /> {t.login}
              </Link>
              <Link href="/register" className={s.btnPrimary} tabIndex={open ? 0 : -1}>
                <AppIcon name="userPlus" size={15} /> {t.register}
              </Link>
            </div>
          </nav>
        </div>
      </header>
      <div className={`${s.overlay} ${open ? s.overlayOn : ""}`} onClick={() => setOpen(false)} />

      <main style={{ flex: 1 }}>{children}</main>

      {/* ── Footer ── */}
      <footer className={s.footer}>
        <div className={s.footInner}>
          <div className={s.footLeft}>
            <span>Copyright © 2026 Kubadilishana Portal<span className={s.footPipe}> | </span></span>
            <span>{t.rights}</span>
          </div>
          <div className={s.footRight}>
            <span>Simu: {CONTACT.simuLabel} · WhatsApp: {CONTACT.whatsappLabel}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
