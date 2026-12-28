"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { getMyProfile } from "@/lib/api";
import s from "@/components/app/app.module.css";

const fmt = (n: string) => (n || "").replace(/(\d{4})(\d{3})(\d{3})/, "$1 $2 $3");

const ELIMU_LABELS: Record<string, string> = {
  certificate: "Cheti (Certificate)",
  diploma:     "Diploma",
  degree:      "Shahada (Degree)",
  masters:     "Uzamili (Masters)",
  phd:         "Uzamivu (PhD)",
};

function deptLabel(category: string, employment_sector?: string): string {
  if (category === "education") return "Elimu";
  if (category === "health") {
    if (employment_sector === "tamisemi")    return "Afya — TAMISEMI";
    if (employment_sector === "wizara_afya") return "Afya — Wizara ya Afya";
    return "Afya";
  }
  if (category === "kilimo")            return "Kilimo na Ufugaji na Uvuvi";
  if (category === "watumishi_wa_umma") return "Watumishi wa Umma";
  if (category === "utawala")           return "Watumishi wa Umma"; // legacy
  if (category === "tcu")     return "TCU (Elimu ya Juu)";
  if (category === "nactvet") return "NACTVET (Elimu ya Juu)";
  if (category === "veta")    return "VETA (Elimu ya Juu)";
  return category || "—";
}

function Table({ title, rows }: { title: string; rows: [string, React.ReactNode][] }) {
  return (
    <div className={s.tb}>
      <div className={s.th}>{title}</div>
      {rows.map(([k, v], i) => (
        <div className={s.tr} key={`${k}-${i}`}>
          <span>{k}</span>
          <b>{v}</b>
        </div>
      ))}
    </div>
  );
}

export default function Wasifu() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getMyProfile(true) // bypass cache — daima pata data mpya ukiingia ukurasa huu
      .then(setProfile)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Tumia profile kutoka API — user (auth store) hana salary_grade/education_level/has_match
  const p: any = profile || (loading ? {} : user || {});
  const station = p.current_station || {};
  const dests: any[] = p.desired_destinations || [];

  const isElimuJuu = ["tcu", "nactvet", "veta"].includes(p.category || "");
  const isHealth = p.category === "health";

  if (loading) {
    return (
      <div className={s.wrap}>
        <div className={s.loading}><span className={s.spin} /> Inapakia wasifu...</div>
      </div>
    );
  }

  return (
    <div className={s.wrap}>
      <div className={s.pHead}>
        <h1 className={s.pTitleH}>Wasifu <span className={s.chBlue}>Wangu</span></h1>
        <Link className={s.pEdit} href="/wasifu/hariri">
          Hariri
        </Link>
      </div>

      {/* A. Utambulisho */}
      <Table
        title="A. Utambulisho"
        rows={[
          ["Jina Kamili",    p.full_name || "—"],
          ["Namba ya Simu",  p.phone_primary ? fmt(p.phone_primary) : <em className={s.pNone}>—</em>],
          ["Simu ya pili",   p.phone_alt ? fmt(p.phone_alt) : <em className={s.pNone}>—</em>],
          ["Idara",          deptLabel(p.category, p.employment_sector)],
          ["Kada",           p.cadre_display || p.cadre_code || "—"],
          ...(!isElimuJuu ? [["Masomo", p.subjects?.length ? p.subjects.join(", ") : <em className={s.pNone}>—</em>] as [string, React.ReactNode]] : []),
        ]}
      />

      {/* B. Taaluma na Ngazi — inaonyeshwa DAIMA */}
      <Table
        title="B. Taaluma na Ngazi"
        rows={[
          ...(p.education_level ? [["Kiwango cha Elimu", ELIMU_LABELS[p.education_level] || p.education_level] as [string, React.ReactNode]] : []),
          ...(p.salary_grade    ? [["Ngazi ya Mshahara", p.salary_grade] as [string, React.ReactNode]] : []),
          ...(p.cheo            ? [["Cheo cha Kazi",     p.cheo] as [string, React.ReactNode]] : []),
          ...(p.fani            ? [["Fani / Utaalamu",   p.fani] as [string, React.ReactNode]] : []),
          ...(isElimuJuu && p.institution_name ? [["Jina la Chuo", p.institution_name] as [string, React.ReactNode]] : []),
          ...(p.years_of_service != null ? [["Miaka ya Kazi", p.years_of_service >= 3 ? "3+" : String(p.years_of_service)] as [string, React.ReactNode]] : []),
          ["Hali ya Kubadilishana", ((user as any)?.has_match ?? p.has_match) === "amepata"
            ? <b style={{ color: "#059669" }}>✓ Amepata</b>
            : ((user as any)?.has_match ?? p.has_match) === "hajapata"
              ? <b style={{ color: "#d97706" }}>✗ Hajapata</b>
              : <em className={s.pNone}>Haijawekwa</em>] as [string, React.ReactNode],
          ["Malipo", p.is_verified === true
            ? <b style={{ color: "#059669" }}>✓ Amelipa</b>
            : <b style={{ color: "#dc2626" }}>✗ Hajalipia</b>] as [string, React.ReactNode],
        ]}
      />

      {/* C. Kituo cha Sasa */}
      <Table
        title="C. Kituo cha Sasa"
        rows={[
          ["Mkoa",   station.region_name || "—"],
          ...(!isElimuJuu ? [["Wilaya", station.district_name || "—"] as [string, React.ReactNode]] : []),
          ...(isElimuJuu ? [["Kituo", (station.facility_name || station.region_name) || <em className={s.pNone}>—</em>] as [string, React.ReactNode]] : []),
          ...(isHealth ? [["Hospitali", station.facility_name ? <b>{station.facility_name}</b> : <em className={s.pNone}>—</em>] as [string, React.ReactNode]] : []),
          ...(!isElimuJuu && !isHealth && p.category !== 'education' ? [["Kituo", station.facility_name || <em className={s.pNone}>—</em>] as [string, React.ReactNode]] : []),
        ]}
      />

      {/* D. Ninataka Kwenda */}
      <Table
        title="D. Ninataka Kwenda"
        rows={
          dests.length
            ? dests.map(
                (d: any, i: number) =>
                  [
                    `Chaguo ${i + 1}`,
                    <span className={s.pGo} key={i}>
                      {d.region_name || "—"}
                      {isElimuJuu
                        ? <i>{d.facility_name || "chuo chochote"}</i>
                        : d.district_name && <i>{d.district_name}</i>
                      }
                      {isHealth && d.facility_name && <i><b>{d.facility_name}</b></i>}
                    </span>,
                  ] as [string, React.ReactNode]
              )
            : [["Chaguo", <em className={s.pNone} key="none">Hakuna lengo lililowekwa</em>]]
        }
      />
    </div>
  );
}
