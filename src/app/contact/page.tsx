"use client";

import Link from "next/link";
import AppIcon from "@/components/app/AppIcon";
import PublicLayout from "@/components/public/PublicLayout";
import { usePublicLang } from "@/components/public/PublicLang";
import { CONTACT } from "@/lib/contact";
import s from "@/components/public/public.module.css";

const TXT = {
  sw: {
    pageTitle: "WASILIANA NASI",
    crumb: "Nyumbani",
    crumbPage: "Wasiliana Nasi",
    h1: "Tuko Karibu Nawe",
    phone: "Simu",
    call: "Piga simu",
    whatsapp: "WhatsApp",
    msg: "Tuma ujumbe",
    email: "Barua Pepe",
    mail: "Tuma barua pepe",
    office: "Ofisi",
  },
  en: {
    pageTitle: "CONTACT US",
    crumb: "Home",
    crumbPage: "Contact Us",
    h1: "We Are Close to You",
    phone: "Phone",
    call: "Call now",
    whatsapp: "WhatsApp",
    msg: "Send a message",
    email: "Email",
    mail: "Send an email",
    office: "Office",
  },
};

export default function WasilianaPage() {
  const { lang } = usePublicLang();
  const t = TXT[lang];

  const NJIA = [
    { icon: "phone", label: t.phone, value: CONTACT.simuLabel, href: `tel:${CONTACT.simu}`, btn: t.call },
    { icon: "msg", label: t.whatsapp, value: CONTACT.whatsappLabel, href: `https://wa.me/${CONTACT.whatsapp}`, btn: t.msg, ext: true },
    { icon: "mail", label: t.email, value: CONTACT.email, href: `mailto:${CONTACT.email}`, btn: t.mail },
    { icon: "pin", label: t.office, value: CONTACT.ofisi },
  ];

  return (
    <PublicLayout active="/contact">
      <div className={s.ptitle}>
        <div className={`${s.wrap} ${s.ptitleIn}`}>
          <span className={s.ptitleL}>{t.pageTitle}</span>
          <span className={s.crumb}>
            <Link href="/">{t.crumb}</Link> / <b>{t.crumbPage}</b>
          </span>
        </div>
      </div>

      <div className={s.pgWrap}>
        <h2 className={s.secH}>{t.h1}</h2>
        <div className={s.ul} />

        <div className={s.ctcGrid}>
          {NJIA.map((n) => (
            <div key={n.icon} className={s.ctcCrd}>
              <div className={s.ctcIc}>
                <AppIcon name={n.icon} size={24} />
              </div>
              <div style={{ fontWeight: 600, color: "#1a202c", fontSize: 15 }}>{n.label}</div>
              <div className={s.ctcVal}>{n.value}</div>
              {n.href && (
                <a
                  href={n.href}
                  className={s.btnCallOut}
                  style={{ marginTop: 12, padding: "0 18px" }}
                  {...(n.ext ? { target: "_blank", rel: "noreferrer" } : {})}
                >
                  <AppIcon name={n.icon} size={14} />
                  {n.btn}
                </a>
              )}
            </div>
          ))}
        </div>
      </div>
    </PublicLayout>
  );
}
