"use client";

import Link from "next/link";
import AppIcon from "@/components/app/AppIcon";
import PublicLayout from "@/components/public/PublicLayout";
import { usePublicLang } from "@/components/public/PublicLang";
import s from "@/components/public/public.module.css";

const IDARA = [
  { icon: "steth", sw: "Watumishi wa Afya", en: "Health Workers", swD: "Wizara ya Afya na TAMISEMI", enD: "Ministry of Health & TAMISEMI" },
  { icon: "cap", sw: "Walimu", en: "Teachers", swD: "Walimu wa shule za msingi, sekondari na Lab Technician wa shule.", enD: "Primary, secondary school teachers and school lab technicians." },
  { icon: "building", sw: "Watumishi wa Umma", en: "Public Servants", swD: "VEO, WEO, MEO, HRO, AO na kada nyingine za utumishi wa umma.", enD: "VEO, WEO, MEO, HRO, AO and other public service cadres." },
  { icon: "wheat", sw: "Kilimo, Mifugo na Uvuvi", en: "Agriculture, Livestock & Fisheries", swD: "Maafisa kilimo, mifugo, uvuvi, ushirika na wataalamu wengine.", enD: "Agriculture, livestock, fisheries and cooperative officers." },
  { icon: "book", sw: "Vyuo Vikuu (TCU)", en: "Universities (TCU)", swD: "Wahadhiri na wakufunzi wa vyuo vikuu na vyuo vikuu vishiriki.", enD: "Lecturers and instructors at universities and constituent colleges." },
  { icon: "award", sw: "Vyuo vya Kati (NACTVET)", en: "Colleges (NACTVET)", swD: "Wakufunzi wa vyuo vya kati, vyuo vya afya na vyuo vya ualimu.", enD: "Instructors at colleges, health colleges and teacher colleges." },
  { icon: "clip", sw: "Ufundi Stadi (VETA)", en: "Vocational Training (VETA)", swD: "Walimu wa vyuo vya mafunzo ya ufundi stadi (VETA).", enD: "Teachers at vocational training colleges (VETA)." },
];

const HUDUMA_OFFER = [
  { icon: "swap", sw: "Kutafuta Mwenza", en: "Find a Partner", swD: "Tafuta mtu wa kubadilishana naye kituo cha kazi kwa urahisi na haraka.", enD: "Find someone to swap work stations with — easily and quickly." },
  { icon: "msg", sw: "Chat & Simu", en: "Chat & Calls", swD: "Ongea moja kwa moja kupitia chat au simu bila kutoa namba yako ya simu.", enD: "Talk directly through chat or calls without giving out your phone number." },
  { icon: "bell", sw: "Taarifa za Haraka", en: "Instant Notifications", swD: "Pokea arifa muhimu kuhusu maombi, ujumbe, na masasisho muhimu mara moja.", enD: "Get important alerts about requests, messages and updates the moment they happen." },
  { icon: "shieldOk", sw: "Uthibitisho", en: "Verification", swD: "Tunathibitisha watumiaji ili uwe na uhakika unazungumza na mtu halisi na waaminifu.", enD: "We verify users so you can be sure you are talking to a real and trustworthy person." },
];

const HATUA = [
  { sw: "Jisajili", en: "Sign Up", swD: "Fungua akaunti yako kwa dakika chache tu.", enD: "Open your account in just a few minutes." },
  { sw: "Tafuta Mwenza", en: "Find a Partner", swD: "Chagua aina ya mtu unayemtaka na uanze kutafuta.", enD: "Choose the kind of partner you want and start searching." },
  { sw: "Kubaliana", en: "Agree", swD: "Ongea, kubaliana, na endelea na hatua inayofuata kwa usalama.", enD: "Talk, agree, and move on to the next step safely." },
];

const TXT = {
  sw: {
    pageTitle: "HUDUMA ZETU",
    crumb: "Nyumbani",
    crumbPage: "Huduma Zetu",
    h1: "Kile Tunachotoa",
    lead: "Tunatoa huduma za kuaminika zinazokuunganisha na watu sahihi — iwe ni watumishi wa afya, walimu, au mtu wa kubadilishana naye kituo. Lengo letu ni kukufanya ujisikie salama, uunganishwe kwa urahisi, na upate msaada unapohitaji.",
    offerTitle: "Huduma Tunazotoa",
    how: "Jinsi Inavyofanya Kazi",
    endTitle: "Uko Tayari Kubadilisha Kituo?",
    endBtn: "Jisajili Sasa",
  },
  en: {
    pageTitle: "OUR SERVICES",
    crumb: "Home",
    crumbPage: "Our Services",
    h1: "What We Offer",
    lead: "We provide reliable services that connect you with the right people — whether that is health workers, teachers or a partner to swap stations with. Our goal is to make you feel safe, get matched easily, and find help when you need it.",
    offerTitle: "Services We Provide",
    how: "How It Works",
    endTitle: "Ready to Change Your Station?",
    endBtn: "Sign Up Now",
  },
};

export default function HudumaPage() {
  const { lang } = usePublicLang();
  const t = TXT[lang];

  return (
    <PublicLayout active="/services">
      {/* Page title bar */}
      <div className={s.ptitle}>
        <div className={`${s.wrap} ${s.ptitleIn}`}>
          <span className={s.ptitleL}>{t.pageTitle}</span>
          <span className={s.crumb}>
            <Link href="/">{t.crumb}</Link> / <b>{t.crumbPage}</b>
          </span>
        </div>
      </div>

      {/* Kile tunachotoa — idara 7 */}
      <section className={s.sectionTight}>
        <div className={s.wrap}>
          <h2 className={s.secH}>{t.h1}</h2>
          <div className={s.ul} />
          <p style={{ margin: "0 0 16px", fontSize: 14.5, lineHeight: 1.6, color: "#4a5568" }}>{t.lead}</p>
          <div className={s.deptBg} style={{ marginTop: 0 }}>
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

      {/* Huduma tunazotoa — 4 cards */}
      <section className={s.section}>
        <div className={s.wrap}>
          <h2 className={s.secH}>{t.offerTitle}</h2>
          <div className={s.ul} />
          <div className={s.svcOfferGrid}>
            {HUDUMA_OFFER.map((h) => (
              <div key={h.sw} className={s.svcOfferCard}>
                <span className={s.icCircle}>
                  <AppIcon name={h.icon} size={24} />
                </span>
                <b>{lang === "en" ? h.en : h.sw}</b>
                <p>{lang === "en" ? h.enD : h.swD}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Jinsi inavyofanya kazi — 3 steps */}
      <section className={s.section}>
        <div className={s.wrap}>
          <h2 className={s.secH}>{t.how}</h2>
          <div className={s.ul} />
          <div className={s.tipGrid3}>
            {HATUA.map((h, i) => (
              <div key={h.sw} className={s.tip}>
                <div className={s.tipHead}>
                  <span className={s.tipNum}>{i + 1}</span>
                  <b>{lang === "en" ? h.en : h.sw}</b>
                </div>
                <p className={s.tipBody}>{lang === "en" ? h.enD : h.swD}</p>
              </div>
            ))}
          </div>

          {/* CTA bordered box */}
          <div className={s.ctaBorder}>
            <b>{t.endTitle}</b>
            <Link href="/register" className={s.btnBig} style={{ height: 38, fontSize: 14 }}>
              {t.endBtn} <AppIcon name="arrowR" size={16} sw={2} />
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
