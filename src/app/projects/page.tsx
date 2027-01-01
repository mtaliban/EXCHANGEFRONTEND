"use client";

import Link from "next/link";
import AppIcon from "@/components/app/AppIcon";
import PublicLayout from "@/components/public/PublicLayout";
import { usePublicLang } from "@/components/public/PublicLang";
import s from "@/components/public/public.module.css";

const TLM_URL = "https://home-haji-downloads-fieldmanagementdockerysy-production.up.railway.app/curriculum/";

const SHUGHULI = {
  sw: [
    "Kushiriki mawazo (share your thoughts)",
    "Kuuliza maswali",
    "Kushirikisha mbinu za ufundishaji na ujifunzaji",
    "Kutoa mapendekezo ya kuboresha elimu na matumizi ya teknolojia",
  ],
  en: [
    "Share your thoughts",
    "Ask questions",
    "Share teaching and learning methods",
    "Give suggestions for improving education and the use of technology",
  ],
};

const STATS = [
  ["Schemes", "27"],
  ["Lesson Plans", "1,800"],
  ["Teachers", "737"],
  ["Logbook Entries", "12"],
  ["Lesson Notes", "108"],
];

const TXT = {
  sw: {
    pageTitle: "MIRADI YETU",
    crumb: "Nyumbani",
    crumbPage: "Miradi Yetu",
    h1: "Ramani ya Mfumo",
    title: "TLM Tanzania — Jukwaa la Walimu",
    status: "Inaendelea",
    p1: "Karibu TLM Tanzania! Ndani ya TLM Tanzania kuna walimu waajiriwa kutoka maeneo mbalimbali ya Tanzania, pamoja na wanafunzi wa vyuo, wahitimu, waombaji wa kazi na wadau wengine wa elimu.",
    p2: "Hii ni nafasi ya kujifunza, kusaidiana na kubadilishana uzoefu. Usisite:",
    p3: "TLM Tanzania si chaneli ya mtu mmoja, bali ni jukwaa la wote. Mawazo yako yanaweza kuwasaidia maelfu ya walimu, wanafunzi na wadau wa elimu nchini.",
    p4: "Karibu tushirikiane kujenga jamii yenye maarifa, ubunifu na mshikamano.",
    statsHead: "TAKWIMU ZA TLM TANZANIA",
    thKipengele: "Kipengele",
    thIdadi: "Idadi",
    btn: "Ingia TLM Tanzania →",
  },
  en: {
    pageTitle: "OUR PROJECTS",
    crumb: "Home",
    crumbPage: "Our Projects",
    h1: "System Roadmap",
    title: "TLM Tanzania — Teachers' Platform",
    status: "In progress",
    p1: "Welcome to TLM Tanzania! TLM Tanzania brings together employed teachers from different parts of Tanzania, along with college students, graduates, job applicants and other education stakeholders.",
    p2: "This is a space to learn, help one another and share experience. Do not hesitate to:",
    p3: "TLM Tanzania is not one person's channel — it is a platform for everyone. Your ideas can help thousands of teachers, students and education stakeholders across the country.",
    p4: "Join us in building a community built on knowledge, creativity and solidarity.",
    statsHead: "TLM TANZANIA STATISTICS",
    thKipengele: "Item",
    thIdadi: "Count",
    btn: "Enter TLM Tanzania →",
  },
};

export default function MiradiPage() {
  const { lang } = usePublicLang();
  const t = TXT[lang];

  return (
    <PublicLayout active="/projects">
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

        <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 4, overflow: "hidden" }}>
          {/* Card header */}
          <div style={{ padding: "16px 20px", borderBottom: "1px solid #e2e8f0", display: "flex", gap: 12, alignItems: "center" }}>
            <span style={{ color: "#0d4a8b" }}>
              <AppIcon name="book" size={26} />
            </span>
            <div>
              <div style={{ fontWeight: 700, fontSize: 18, color: "#1a202c" }}>{t.title}</div>
              <div style={{ fontSize: 12, color: "#2f855a", fontWeight: 600 }}>● {t.status}</div>
            </div>
          </div>

          {/* Card body — 2 column */}
          <div className={s.projFlex2}>
            <div className={s.projTxtCol}>
              <p>{t.p1}</p>
              <p>{t.p2}</p>
              <ul>
                {SHUGHULI[lang].map((x) => <li key={x}>{x}</li>)}
              </ul>
              <p>{t.p3}</p>
              <p>{t.p4}</p>
            </div>
            <div className={s.projStatCol}>
              <div className={s.projStatTitle}>{t.statsHead}</div>
              <table className={s.vtTbl}>
                <thead>
                  <tr>
                    <th>{t.thKipengele}</th>
                    <th>{t.thIdadi}</th>
                  </tr>
                </thead>
                <tbody>
                  {STATS.map(([k, v]) => (
                    <tr key={k}>
                      <td>{k}</td>
                      <td>{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <a
                href={TLM_URL}
                target="_blank"
                rel="noreferrer"
                className={s.btnCallOut}
                style={{ marginTop: 14, width: "100%", height: 38, fontSize: 13 }}
              >
                {t.btn}
              </a>
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
