"use client";

import Link from "next/link";
import AppIcon from "@/components/app/AppIcon";
import PublicLayout from "@/components/public/PublicLayout";
import { usePublicLang } from "@/components/public/PublicLang";
import { CONTACT } from "@/lib/contact";
import s from "@/components/public/public.module.css";

const TAKWIMU = [
  { n: "26", sw: "Mikoa Yote", en: "All Regions" },
  { n: "188", sw: "Wilaya", en: "Districts" },
  { n: "25,000+", sw: "Shule", en: "Schools" },
  { n: "14,000+", sw: "Vituo vya Afya", en: "Health Facilities" },
];

const IDARA = [
  { icon: "steth", sw: "Watumishi wa Afya", en: "Health Workers", swD: "Wizara ya Afya na TAMISEMI", enD: "Ministry of Health & TAMISEMI" },
  { icon: "cap", sw: "Walimu", en: "Teachers", swD: "Walimu wa shule za msingi, sekondari na Lab Technician wa shule.", enD: "Primary, secondary school teachers and school lab technicians." },
  { icon: "building", sw: "Watumishi wa Umma", en: "Public Servants", swD: "VEO, WEO, MEO, HRO, AO na kada nyingine za utumishi wa umma.", enD: "VEO, WEO, MEO, HRO, AO and other public service cadres." },
  { icon: "wheat", sw: "Kilimo, Mifugo na Uvuvi", en: "Agriculture, Livestock & Fisheries", swD: "Maafisa kilimo, mifugo, uvuvi, ushirika na wataalamu wengine.", enD: "Agriculture, livestock, fisheries and cooperative officers." },
  { icon: "book", sw: "Vyuo Vikuu (TCU)", en: "Universities (TCU)", swD: "Wahadhiri na wakufunzi wa vyuo vikuu na vyuo vikuu vishiriki.", enD: "Lecturers and instructors at universities and constituent colleges." },
  { icon: "award", sw: "Vyuo vya Kati (NACTVET)", en: "Colleges (NACTVET)", swD: "Wakufunzi wa vyuo vya kati, vyuo vya afya na vyuo vya ualimu.", enD: "Instructors at colleges, health colleges and teacher colleges." },
  { icon: "clip", sw: "Ufundi Stadi (VETA)", en: "Vocational Training (VETA)", swD: "Walimu wa vyuo vya mafunzo ya ufundi stadi (VETA).", enD: "Teachers at vocational training colleges (VETA)." },
];

const TXT = {
  sw: {
    h1: "Badilisha Kituo Chako cha Kazi",
    em: "kwa Urahisi",
    lead: "Jukwaa la kwanza Tanzania kwa watumishi wa Serikali (Afya, Elimu na Nyingine) kutafuta wa kubadilishana naye kituo cha kazi kwa haraka na uwazi.",
    pills: ["Jisajili", "Chagua Unakotaka", "Tafuta Mwenza"],
    cta1: "Anza Sasa — Jisajili Bure",
    cta2: "Angalia Huduma",
    howTitle: "Jinsi Inavyofanya Kazi",
    howSub: "Hatua 4 rahisi kupata mtu wa kubadilishana naye kituo.",
    steps: [
      { t: "Jisajili", d: "Chagua idara na kada yako, weka kituo cha sasa." },
      { t: "Chagua Unakotaka", d: "Onyesha mikoa/wilaya au vituo unavyotaka kwenda." },
      { t: "Tafuta Mwenza", d: "Orodha inaonesha watumishi wenye kada sawa nawe wanaotaka kuja kwako." },
      { t: "Wasiliana", d: "Tuma ujumbe au piga simu — thibitisha na mmoja." },
    ],
    deptTitle: "Idara Tunazohudumia",
    contactTitle: "Wasiliana Nasi",
    contactSub: "Tuko karibu nawe — piga simu, tuma ujumbe au tembelea ofisi yetu.",
    phone: "Simu",
    call: "Piga simu",
    whatsapp: "WhatsApp",
    msg: "Tuma ujumbe",
    email: "Barua Pepe",
    mail: "Tuma barua pepe",
    office: "Ofisi",
  },
  en: {
    h1: "Change Your Work Station",
    em: "with Ease",
    lead: "Tanzania's first platform for government employees (Health, Education and others) to find someone to swap work stations with — fast and transparent.",
    pills: ["Sign Up", "Choose Your Destination", "Find a Partner"],
    cta1: "Start Now — Sign Up Free",
    cta2: "View Services",
    howTitle: "How It Works",
    howSub: "Four simple steps to find someone to swap your station with.",
    steps: [
      { t: "Sign Up", d: "Choose your department and cadre, and add your current station." },
      { t: "Choose Your Destination", d: "Show the regions/districts or stations you want to move to." },
      { t: "Find a Partner", d: "The list shows employees in the same cadre as you who want to come to your area." },
      { t: "Get in Touch", d: "Send a message or make a call — confirm with one person." },
    ],
    deptTitle: "Departments We Serve",
    contactTitle: "Contact Us",
    contactSub: "We are close to you — call, send a message or visit our office.",
    phone: "Phone",
    call: "Call now",
    whatsapp: "WhatsApp",
    msg: "Send a message",
    email: "Email",
    mail: "Send an email",
    office: "Office",
  },
};

export default function HomePage() {
  const { lang } = usePublicLang();
  const t = TXT[lang];

  const NJIA = [
    { icon: "phone", t: t.phone, v: CONTACT.simuLabel, href: `tel:${CONTACT.simu}`, btn: t.call },
    { icon: "msg", t: t.whatsapp, v: CONTACT.whatsappLabel, href: `https://wa.me/${CONTACT.whatsapp}`, btn: t.msg, ext: true },
    { icon: "mail", t: t.email, v: CONTACT.email, href: `mailto:${CONTACT.email}`, btn: t.mail },
    { icon: "pin", t: t.office, v: CONTACT.ofisi },
  ];

  return (
    <PublicLayout active="/">
      {/* Hero + takwimu */}
      <section className={s.hero}>
        <div className={s.wrap}>
          <h1 className={s.h1}>{t.h1} <em>{t.em}</em></h1>
          <p className={s.lead}>{t.lead}</p>
          <div className={s.pills}>
            {t.pills.map((h, i) => <span key={h}><b>{i + 1}</b>{h}</span>)}
          </div>
          <div className={s.heroBtns}>
            <Link href="/register" className={s.btnBig}>{t.cta1} <AppIcon name="arrowR" size={16} sw={2} /></Link>
            <Link href="/services" className={s.btnBigOut}>{t.cta2}</Link>
          </div>
          <div className={s.statsCard}>
            {TAKWIMU.map((x) => (
              <div key={x.n} className={s.statItem}>
                <b>{x.n}</b>
                <span>{lang === "en" ? x.en : x.sw}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Jinsi inavyofanya kazi */}
      <section className={s.section}>
        <div className={s.wrap}>
          <h2 className={s.h2}>{t.howTitle}</h2>
          <p className={s.h2Sub}>{t.howSub}</p>
          <div className={s.tipGrid}>
            {t.steps.map((h, i) => (
              <div key={h.t} className={s.tip}>
                <div className={s.tipHead}>
                  <span className={s.tipNum}>{i + 1}</span>
                  <b>{h.t}</b>
                </div>
                <p className={s.tipBody}>{h.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Idara tunazohudumia */}
      <section className={s.deptSec}>
        <div className={s.wrap}>
          <h2 className={s.h2}>{t.deptTitle}</h2>
          <div className={s.deptBg}>
            <div className={s.deptGrid}>
              {IDARA.map((d) => (
                <div key={d.sw} className={s.deptCard}>
                  <span className={s.deptIc}>
                    <AppIcon name={d.icon} size={22} />
                  </span>
                  <div className={s.deptInfo}>
                    <b>{lang === "en" ? d.en : d.sw}</b>
                    <span>{lang === "en" ? d.enD : d.swD}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Wasiliana nasi */}
      <section className={s.homeContactSec}>
        <div className={s.wrap}>
          <h2 className={s.h2}>{t.contactTitle}</h2>
          <p className={s.h2Sub}>{t.contactSub}</p>
          <div className={s.homeContactGrid}>
            {NJIA.map((n) => (
              <div key={n.icon} className={s.contactCrd}>
                <span className={s.icCircle}>
                  <AppIcon name={n.icon} size={24} />
                </span>
                <b>{n.t}</b>
                <span className={s.contactCrdVal}>{n.v}</span>
                {n.href && (
                  <a
                    href={n.href}
                    className={s.contactCrdBtn}
                    {...(n.ext ? { target: "_blank", rel: "noreferrer" } : {})}
                  >
                    {n.btn}
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
