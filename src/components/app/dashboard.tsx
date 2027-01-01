"use client";

import { useEffect, useMemo, useState } from "react";
import AppIcon from "./AppIcon";
import ChangiaTaarifa from "@/components/ChangiaTaarifa";
import type { Matokeo } from "@/lib/match";
import { deptAsButton, deptFull } from "@/lib/depts";
import { useSautiMechi } from "@/lib/useSautiMechi";
import s from "./app.module.css";

export const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(" ");

export type Opt = { value: string; label: string; code?: string };

/* ---------- Kadi ya Karibu ---------- */
export function WelcomeCard(p: {
  jina: string;
  kada: string;
  kadaCode?: string;
  idara: string;
  wilaya: string;
  mkoa: string;
  amelipa: boolean;
  namba: string;
  /** Elimu ya Juu: jina la chuo (linaloonyeshwa badala ya idara ya bluu) */
  chuo?: string;
  /** Afya: jina la hospitali/kituo (linaonyeshwa mstari wake chini ya mkoa·wilaya) */
  facilityName?: string;
}) {
  // Kifupi cha kada (mf. "ANO") kinaonyeshwa kama kibandiko cha bluu – kiondolewe kwenye maandishi
  const kada = p.kadaCode ? p.kada.replace(new RegExp(`\\s*\\(${p.kadaCode}\\)\\s*$`), "") : p.kada;
  const nafasi = p.chuo !== undefined
    ? p.mkoa  // elimu juu: mkoa tu (wilaya haipo)
    : p.facilityName !== undefined
      ? [p.mkoa, p.wilaya].filter(Boolean).join(" · ")  // afya: mkoa · wilaya
      : [p.wilaya, p.mkoa].filter(Boolean).join(", ");
  return (
    <div className={cx(s.card, s.welcome)}>
      <div className={s.wLeft}>
        <span className={s.avatar}>{(p.jina || "?").trim()[0]}</span>
        <div style={{ minWidth: 0 }}>
          <span className={s.muted}>Karibu,</span>
          <p className={s.wName}>{p.jina}</p>
          {p.chuo !== undefined ? (
            /* Elimu ya Juu: Cheo (bluu) → Chuo → Mkoa — mistari tupu hufichwa */
            <>
              {kada && <p className={s.wLine}><span className={s.blue}>{kada}</span></p>}
              {p.chuo && <p className={s.wLine}>{p.chuo}</p>}
              {nafasi && <p className={s.wLine}><span className={s.wLoc}>{nafasi}</span></p>}
            </>
          ) : kada ? (
            <>
              <p className={s.wLine}>
                {kada}
                {p.kadaCode && <span className={s.kCode}>{p.kadaCode}</span>}
              </p>
              {p.facilityName !== undefined ? (
                // Afya: idara, mkoa·wilaya, hospitali — mistari mitatu
                <>
                  <p className={s.wLine}><span className={s.blue}>{p.idara}</span></p>
                  {nafasi && <p className={s.wLine}><span className={s.wLoc}>{nafasi}</span></p>}
                  {p.facilityName && <p className={s.wLine}><b>{p.facilityName}</b></p>}
                </>
              ) : (
                <p className={s.wLine}>
                  <span className={s.blue}>{p.idara}</span>
                  {nafasi && <span className={s.wLoc}> · {nafasi}</span>}
                </p>
              )}
            </>
          ) : (
            /* Kada haipo: idara yenyewe ni kibandiko cha bluu */
            <p className={s.wLine}>
              <span className={cx(s.kCode, s.kCodeLead)}>{p.idara}</span>
              {nafasi && <span className={s.wLoc}>&middot;&nbsp;{nafasi}</span>}
            </p>
          )}
        </div>
      </div>
      <div className={s.wRight}>
        <span className={cx(s.payIcon, p.amelipa ? s.payOk : s.payNo)}>
          <AppIcon name={p.amelipa ? "ok" : "alert"} size={20} sw={2} />
        </span>
        <span className={s.payLabel} style={{ color: p.amelipa ? "#15803d" : "#b91c1c" }}>
          {p.amelipa ? "Ameliipia" : "Haujalipa"}
        </span>
        <span className={s.payNum}>{p.namba}</span>
      </div>
    </div>
  );
}

/* ---------- Muhtasari: 73 walimu · Wanatoka → Wanakuja ---------- */
// accent = mtindo wa bluu (idadi, ikoni, mshale na mikoa)
// labelsBlue = maneno WANATOKA / WANAKUJA ya bluu (Afya); walimu yanaachwa meusi
export function SummaryCard({
  count, from, to, noun = "walimu", accent = false, labelsBlue = false, loading = false,
}: { count: number; from: string; to: string; noun?: string; accent?: boolean; labelsBlue?: boolean; loading?: boolean }) {
  return (
    <div className={cx(s.card, s.summary, accent && s.sumAccent, accent && labelsBlue && s.sumLabelsBlue)}>
      <div className={s.countBox}>
        <b>{loading ? "—" : count}</b>
        <span>{loading ? "Inapakia" : noun}</span>
      </div>
      <div className={s.route}>
        <small className={s.rl1}>
          {accent ? <span className={s.rIc}><AppIcon name="route" size={12} sw={2.2} /></span> : <AppIcon name="map" size={13} />} Wanatoka
        </small>
        <small className={s.rl2}>
          {accent ? <span className={s.rIc}><AppIcon name="home" size={12} sw={2.2} /></span> : <AppIcon name="pin" size={13} />} Wanakuja
        </small>
        <b className={s.rv1} title={from}>{from}</b>
        {accent ? (
          <span className={s.arrowDot}>
            <i /><b><AppIcon name="arrowR" size={13} sw={2.4} /></b><i />
          </span>
        ) : (
          <span className={s.arrow}>
            <i />
            <AppIcon name="chevR" size={13} sw={2.4} />
          </span>
        )}
        <b className={s.rv2} title={to}>{to}</b>
      </div>
    </div>
  );
}

/* ---------- Dropdown inayofunguka NDANI ya kadi ---------- */
export function InlineDropdown({
  icon,
  value,
  allLabel,
  options,
  onChange,
  disabled,
  disabledText,
  layout,
  countLabel,
  rowIcon,
}: {
  icon: string;
  value: string | null;
  allLabel: string;
  options: Opt[];
  onChange: (v: string | null) => void;
  disabled?: boolean;
  disabledText?: string;
  layout: "grid3" | "grid2" | "scroll";
  countLabel: string;
  /** Ikoni ya kituo kwenye kila chaguo (orodha ya vituo) */
  rowIcon?: string;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const list = useMemo(
    () => options.filter((o) => o.label.toLowerCase().includes(q.toLowerCase())),
    [options, q]
  );
  const current = options.find((o) => o.value === value);
  const pick = (v: string | null) => {
    onChange(v);
    setOpen(false);
    setQ("");
  };

  return (
    <div
      className={cx(
        s.dd,
        open && s.ddOpen,
        (!!value || !disabled) && s.ddFilled,
        disabled && s.ddDisabled
      )}
    >
      <button
        type="button"
        className={s.ddBtn}
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        <span className={s.ddIcon}>
          <AppIcon name={icon} size={14} />
        </span>
        <span>{disabled ? disabledText : current?.label ?? allLabel}</span>
        {current?.code && !disabled && <span className={s.kCode}>{current.code}</span>}
        <AppIcon name="down" size={15} sw={2} />
      </button>
      {open && (
        <div className={s.ddPanel}>
          <label className={s.search}>
            <AppIcon name="search" size={14} sw={2} />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tafuta..." />
          </label>
          <div className={s.ddCount}>
            {countLabel} <b>{list.length}</b>
            {layout === "scroll" && " · shusha chini kuona zaidi"}
          </div>
          <div className={s[layout === "scroll" ? "scrollList" : layout]}>
            {!q && (
              <button
                type="button"
                className={cx(s.opt, s.optAll, !value && s.optOn)}
                onClick={() => pick(null)}
              >
                {rowIcon && (
                  <span className={s.optIc}>
                    <AppIcon name={rowIcon} size={13} sw={2} />
                  </span>
                )}
                {allLabel}
              </button>
            )}
            {list.map((o) => (
              <button
                type="button"
                key={o.value}
                title={o.label}
                className={cx(s.opt, o.value === value && s.optOn, !!o.code && s.optCode)}
                onClick={() => pick(o.value)}
              >
                {rowIcon && (
                  <span className={s.optIc}>
                    <AppIcon name={rowIcon} size={13} sw={2} />
                  </span>
                )}
                {o.code ? (
                  <>
                    <span className={s.optName}>{o.label}</span>
                    <span className={s.kCode}>{o.code}</span>
                  </>
                ) : (
                  <span className={s.optName}>{o.label}</span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- Kadi ya mwalimu ---------- */
const ROMAN = ["", "I", "II", "III", "IV", "V"];
/** Kifupi safi: LAB_TECH_2 => "LAB TECH II" */
function cleanCode(code?: string): string {
  const t = String(code || "").replace(/_/g, " ").replace(/\s+/g, " ").trim().toUpperCase();
  return t.replace(/ (\d)$/, (_, d) => ` ${ROMAN[Number(d)] || d}`);
}

export function TeacherCard({
  c,
  myRegionName,
  mySubjects,
  ago,
  dateLabel,
  canContact,
  onCall,
  onSMS,
  onWhatsApp,
  toast,
  payTick,
  match,
  contactPrice = 2500,
}: {
  c: any;
  myRegionName: string;
  mySubjects: string[];
  ago: string;
  dateLabel: string;
  canContact: boolean;
  onCall: () => void;
  onSMS: () => void;
  onWhatsApp: () => void;
  toast?: string | null;
  payTick?: number;
  match?: Matokeo | null;
  contactPrice?: number;
}) {
  const mtikisikoRef = useSautiMechi<HTMLDivElement>();
  const from = c.current_station || {};
  const to = c.matching_destination || c.desired_destinations?.[0] || null;
  const subjects: string[] = c.subjects || [];
  const matched = subjects.filter((m) => mySubjects.includes(m));
  const years = c.years_of_service === 3 ? "3+" : String(c.years_of_service || "");
  const isEdu = c.category === "education";
  const dept = deptFull(c.category);
  const isHealth = c.category === "health";
  const isElimuJuu = ['tcu', 'nactvet', 'veta'].includes(c.category || '');
  const isMsingi = isEdu && /msingi/i.test(c.cadre_display || c.cadre_code || "");
  const rawKada = c.cadre_display || c.cadre_code || "";
  // Afya: "(ANO)" haziandikwi tena kwenye jina la kada — kifupi kipo kwenye kibandiko
  const kada = isHealth ? rawKada.replace(/\s*\([^)]*\)\s*$/, "").trim() : rawKada;
  const codeLabel = isHealth ? cleanCode(c.cadre_code) : c.cadre_code;
  const deptBtn = deptAsButton(c.category);
  // Walimu: tumia cadre_code — sio regex, kwa sababu LAB_TECH_SCHOOL na TEACHER_SECONDARY zote zina "Sekondari" kwenye cadre_display
  const kadaBtnLabel = c.cadre_code === "LAB_TECH_SCHOOL"
    ? "Lab Technician"
    : c.cadre_code === "TEACHER_SECONDARY" || /sekondari/i.test(c.cadre_code || "")
      ? "Mwalimu wa Sekondari"
      : c.cadre_code === "TEACHER_PRIMARY" || /msingi/i.test(c.cadre_code || "")
        ? "Mwalimu wa Msingi"
        : /pekee/i.test(kada)
          ? "Mwalimu wa Pekee"
          : kada;

  return (
    <div className={s.card} style={{ padding: 16 }}>
      <div className={s.tTop}>
        <span className={s.tAvatar}>{(c.full_name || "?").trim()[0]}</span>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div className={s.nameRow}>
            <p className={s.tName}>{c.full_name}</p>
            {c.online && (
              <span className={s.online}>
                <i />Online
              </span>
            )}
          </div>
          <p className={s.tSub}>
            {kada ? (
              isEdu ? (
                <>
                  <span className={s.blue}>{dept}</span>
                  <span className={s.dotSep} />
                  <span className={cx(s.deptBtn, s.deptBtnSm)}>{kadaBtnLabel}</span>
                </>
              ) : deptBtn ? (
                /* Watumishi wa Umma: idara ni kitufe cha bluu, kada kwenye mstari wake */
                <span className={s.deptBtn}>{dept}</span>
              ) : (
                <>
                  <span className={s.blue}>{dept}</span>
                  <span className={s.dotSep} />
                  <span className={s.tKada}>{kada}</span>
                  {!isEdu && codeLabel && <span className={s.kCode}>{codeLabel}</span>}
                </>
              )
            ) : (
              /* Kada ikiwa tupu: idara yenyewe inakuwa kibandiko cha bluu, bila kitone wala kistari */
              <span className={s.kCode}>{dept}</span>
            )}
          </p>
          {deptBtn && kada && (
            <p className={s.tSub}>
              <span className={s.tKada}>{kada}</span>
              {codeLabel && <span className={s.kCode}>{codeLabel}</span>}
            </p>
          )}
          {c.institution_name && (
            <p style={{ fontSize: 11, color: '#6b7280', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              🏛 {c.institution_name}
            </p>
          )}
          {c.fani && (
            <p style={{ fontSize: 10, color: '#9ca3af', fontStyle: 'italic', marginTop: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {c.fani}
            </p>
          )}
        </div>
      </div>

      {/* Nje: mtikisiko. Ndani: kuwakawaka – animation mbili zisigongane. */}
      <div
        className={cx(s.trip, !!match && match.pct !== null && s.tripWobble, !!match && match.pct !== null && s.tripMatched)}
        ref={mtikisikoRef}
      >
        <div className={cx(s.tripWaka, !!match && match.pct !== null && s.tripWakaOn)}>
        {match && match.pct !== null && <MatchSide pct={match.pct} sababu={match.sababu} />}
        <div className={s.stop}>
          <i />
          <div>
            <small>Kutoka</small>
            {isElimuJuu ? (
              <p>
                <b>{from.facility_name || c.institution_name || from.region_name || "—"}</b>
                {from.region_name && (from.facility_name || c.institution_name) && <span>, {from.region_name}</span>}
              </p>
            ) : (
              <p>
                <b>{from.region_name || "—"}</b>
                {from.district_name && <span>, {from.district_name}</span>}
              </p>
            )}
            {isHealth && from.facility_name && (
              <p style={{ fontSize: 11, color: '#1d4ed8', fontWeight: 600, marginTop: 2 }}>
                🏥 {from.facility_name}
              </p>
            )}
            {!isHealth && !isElimuJuu && from.facility_name && !isEdu && (
              <p style={{ fontSize: 10, color: '#6b7280', marginTop: 1 }}>{from.facility_name}</p>
            )}
          </div>
        </div>
        <div className={cx(s.stop, s.stopTo)}>
          <i />
          <div>
            <small>Anataka</small>
            {isElimuJuu ? (
              <p>
                <b>{to?.facility_name || to?.region_name || "—"}</b>
                {to?.region_name && to?.facility_name && <span>, {to.region_name}</span>}
              </p>
            ) : (
              <p>
                <b>{to?.region_name || "—"}</b>
                {to?.district_name ? <span>, {to.district_name}</span> : <span style={{ color: '#6b7280', fontStyle: 'italic' }}>, wilaya yote</span>}
              </p>
            )}
            {isHealth && to?.facility_name && (
              <p style={{ fontSize: 11, color: '#1d4ed8', fontWeight: 600, marginTop: 2 }}>
                🏥 {to.facility_name}
              </p>
            )}
          </div>
        </div>
        <div className={cx(s.stop, s.stopCome)}>
          <i />
          <div>
            <small>Anakuja</small>
            <p>
              <b>{myRegionName || "—"}</b>
            </p>
          </div>
        </div>
        </div>
      </div>

      <div className={s.facts}>
        <div className={s.fact}>
          <small>Miaka ya kazi</small>
          <div className={s.years}>
            {(["1", "2", "3+"] as const).map((y) => (
              <span key={y} className={years === y ? s.yOn : ""}>
                {y}
              </span>
            ))}
          </div>
        </div>
        <div className={s.fact}>
          <small>Amejisajili</small>
          <b>{ago}</b>
          <em>
            <AppIcon name="cal" size={12} /> {dateLabel}
          </em>
        </div>
      </div>

      {/* Meta: Ngazi · Elimu · Hali · Idara (Afya) · Cheo (ElimuJuu) · Malipo */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0 12px', fontSize: 10, color: '#6b7280', lineHeight: 1.6 }}>
        {c.salary_grade && (
          <span>Ngazi: <b style={{ color: '#111827' }}>{c.salary_grade}</b></span>
        )}
        {c.education_level && (
          <span>Elimu: <b style={{ color: '#111827' }}>
            {({ certificate:'Cheti', diploma:'Diploma', degree:'Shahada', masters:'Uzamili', phd:'Uzamivu', primary:'Msingi', secondary:'Sekondari' } as Record<string,string>)[c.education_level] ?? c.education_level}
          </b></span>
        )}
        {isElimuJuu && c.cheo && (
          <span>Cheo: <b style={{ color: '#111827' }}>{c.cheo}</b></span>
        )}
        {isHealth && c.employment_sector && (
          <span>Idara: <b style={{ color: '#111827' }}>
            {c.employment_sector === 'wizara_afya' ? 'Wizara' : c.employment_sector === 'tamisemi' ? 'TAMISEMI' : c.employment_sector}
          </b></span>
        )}
        <span>Hali: {c.has_match === 'amepata'
          ? <b style={{ color: '#059669' }}>✓ Amepata</b>
          : <b style={{ color: '#d97706' }}>✗ Hajapata</b>}
        </span>
        <span>Malipo: {c.is_verified === true
          ? <b style={{ color: '#059669' }}>Amelipa</b>
          : <b style={{ color: '#dc2626' }}>Hajalipia</b>}
        </span>
      </div>

      {isEdu && !isMsingi && subjects.length > 0 && (
        <div className={s.subjects}>
          <div className={s.subHead}>
            <span className={s.subIcon}>
              <AppIcon name="cap" size={16} />
            </span>
            Masomo
          </div>
          <div className={s.subRow}>
            {subjects.map((m) => (
              <span key={m} className={cx(s.subj, matched.includes(m) && s.subjOn)}>
                {m}
              </span>
            ))}
            {matched.length > 0 && (
              <span className={s.match}>
                <AppIcon name="target" size={12} sw={2} />
                {matched.length === 1 ? " Somo moja linalingana" : " Masomo yote yanalingana"}
              </span>
            )}
          </div>
        </div>
      )}

      <div className={s.actions}>
        <button type="button" className={s.act} onClick={onCall} disabled={!c.phone_primary}>
          <AppIcon name="phone" size={14} /> Piga
        </button>
        <button type="button" className={s.act} onClick={onSMS} disabled={!c.phone_primary}>
          <AppIcon name="msg" size={14} /> SMS
        </button>
        <button
          type="button"
          className={cx(s.act, s.actWa)}
          onClick={onWhatsApp}
          disabled={!c.phone_alt}
        >
          <AppIcon name="waLogo" size={14} /> WhatsApp
        </button>
      </div>

      {/* Toast inatokea TU baada ya kubonyeza kitufe — hakuna maandishi ya malipo kabla */}
      {toast && canContact && (
        <div className={s.toast}>
          <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {toast}
          </span>
        </div>
      )}

      {/* Bila malipo: notisi ya kuchangia inatokea ndani ya kadi, mara tu baada ya kubofya */}
      {!canContact && !!payTick && <ChangiaTaarifa key={payTick} kiasi={contactPrice} />}
    </div>
  );
}

/* ---------- MECHI: duara la asilimia linalohesabu 0→pct kila sek 4 ---------- */
function useCount(pct: number) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { setN(pct); return; }
    let raf = 0, start = 0;
    const loop = (ts: number) => {
      if (!start) start = ts;
      const e = (ts - start) % 4000;
      const k = Math.min(1, e / 2400);
      const ease = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      setN(Math.round(ease * pct));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [pct]);
  return n;
}

function MatchSide({ pct, sababu }: { pct: number; sababu?: string }) {
  const n = useCount(pct);
  const size = 50, stroke = 4, r = (size - stroke) / 2 - 1, C = 2 * Math.PI * r, c = size / 2;
  return (
    <div className={s.mSide} title={sababu}>
      <span className={s.mRingBox} style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle cx={c} cy={c} r={r} fill="none" stroke="#dbe3fb" strokeWidth={stroke} />
          <circle
            cx={c} cy={c} r={r} fill="none" stroke="#0d4a8b" strokeWidth={stroke} strokeLinecap="round"
            strokeDasharray={`${(n / 100) * C} ${C}`} transform={`rotate(-90 ${c} ${c})`}
          />
        </svg>
        <b>{n}%</b>
      </span>
      <small>Inalingana</small>
    </div>
  );
}

/* ---------- Safu ya jedwali la mwalimu (desktop) ---------- */
export function TeacherRow({
  num, c, myRegionName, canContact, onCall, onSMS, onWhatsApp, match,
}: {
  num: number;
  c: any;
  myRegionName: string;
  canContact: boolean;
  onCall: () => void;
  onSMS: () => void;
  onWhatsApp: () => void;
  match?: Matokeo | null;
}) {
  const from = c.current_station || {};
  const to = c.matching_destination || c.desired_destinations?.[0] || null;
  const isElimuJuu = ['tcu', 'nactvet', 'veta'].includes(c.category || '');
  const isHealth = c.category === 'health';
  const dept = deptFull(c.category);
  const rawKada = c.cadre_display || c.cadre_code || '';
  const kada = isHealth ? rawKada.replace(/\s*\([^)]*\)\s*$/, '').trim() : rawKada;
  const codeLabel = (isHealth ? cleanCode(c.cadre_code) : c.cadre_code) as string | undefined;
  const kadaNgaziLabel = [kada, codeLabel].filter(Boolean).join(' · ');

  const EDUC: Record<string, string> = {
    certificate: 'Cheti', diploma: 'Diploma', degree: 'Shahada',
    masters: 'Uzamili', phd: 'Uzamivu', primary: 'Msingi', secondary: 'Sekondari',
  };
  const educLabel = EDUC[c.education_level] ?? c.education_level ?? '';
  const ngaziLabel = [educLabel, c.salary_grade].filter(Boolean).join(' · ');

  const fromLabel = isElimuJuu
    ? from.facility_name || c.institution_name || from.region_name || '—'
    : [from.region_name, from.district_name].filter(Boolean).join(', ') || '—';
  const toLabel = isElimuJuu
    ? to?.facility_name || to?.region_name || '—'
    : [to?.region_name, to?.district_name].filter(Boolean).join(', ') || '—';
  const comeLabel = myRegionName || '—';

  const matchPct = match?.pct ?? null;

  return (
    <div className={s.tableRow}>
      {/* 1: Nambari */}
      <div className={s.trNum}>{num}</div>

      {/* 2: Jina */}
      <div className={s.trName}>
        <span className={s.trNameAv}>{(c.full_name || '?').trim()[0]}</span>
        <div style={{ minWidth: 0 }}>
          <div className={s.trNameTitle}>{c.full_name}</div>
          <div className={s.trNameDept}>{dept}</div>
          <span className={c.has_match === 'amepata' ? s.stChipG : s.stChipR}>
            {c.has_match === 'amepata' ? '● Amepata' : '● Hajapata'}
          </span>
        </div>
      </div>

      {/* 3: Safari */}
      <div className={s.trTrip}>
        <div className={s.tripStopRow}>
          <span className={s.tripDot} />
          <div>
            <span className={s.tripLabel}>KUTOKA</span>
            <b style={{ color: '#1a202c', fontSize: 13 }}>{fromLabel}</b>
          </div>
        </div>
        <div className={s.tripLine} />
        <div className={s.tripStopRow}>
          <span className={cx(s.tripDot, s.tripDotTo)} />
          <div>
            <span className={cx(s.tripLabel, s.tripLabelTo)}>ANATAKA</span>
            <b style={{ color: '#1a202c', fontSize: 13 }}>{toLabel}</b>
          </div>
        </div>
        <div className={cx(s.tripLine, s.tripLineGreen)} />
        <div className={s.tripStopRow}>
          <span className={cx(s.tripDot, s.tripDotCome)} />
          <div>
            <span className={cx(s.tripLabel, s.tripLabelCome)}>ANAKUJA</span>
            <b style={{ color: '#1a202c', fontSize: 13 }}>{comeLabel}</b>
          </div>
        </div>
      </div>

      {/* 4: Kada / Ngazi */}
      <div className={s.trKada}>
        <b className={s.trKadaMain}>{kadaNgaziLabel || '—'}</b>
        {ngaziLabel && <div className={s.trKadaSub}>{ngaziLabel}</div>}
      </div>

      {/* 5: Lingana */}
      <div className={s.trMatchCell}>
        {matchPct !== null ? (
          <>
            <div className={cx(s.matchCircle, matchPct < 100 && s.matchCircleSoft)}>
              {matchPct}
            </div>
            <div className={s.matchLabel}>INALINGANA</div>
          </>
        ) : (
          <span style={{ fontSize: 11, color: '#a0aec0' }}>—</span>
        )}
      </div>

      {/* 6: Malipo */}
      <div className={s.trMalipoCell}>
        <span className={c.is_verified ? s.textGrn : s.textRed}>
          {c.is_verified ? 'Amelipa' : 'Hajalipia'}
        </span>
      </div>

      {/* 7: Wasiliana */}
      <div className={s.trWasiliana}>
        <button type="button" className={s.actSm} onClick={onCall} disabled={!c.phone_primary}>
          <AppIcon name="phone" size={13} /> Piga
        </button>
        <button type="button" className={s.actSm} onClick={onSMS} disabled={!c.phone_primary}>
          <AppIcon name="msg" size={13} /> SMS
        </button>
        <button type="button" className={cx(s.actSm, s.actSmWa)} onClick={onWhatsApp} disabled={!c.phone_alt}>
          <AppIcon name="waLogo" size={13} /> WhatsApp
        </button>
      </div>
    </div>
  );
}

export function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) {
  return (
    <div className={s.pager}>
      <button type="button" className={s.pageBtn} disabled={page <= 1} onClick={() => onPage(page - 1)}>
        <AppIcon name="chevL" size={14} sw={2.2} /> Iliyopita
      </button>
      <span className={s.pageInfo}>
        Ukurasa <b style={{ color: "#111827" }}>{page}</b> / {pages}
      </span>
      <button type="button" className={s.pageBtn} disabled={page >= pages} onClick={() => onPage(page + 1)}>
        Inayofuata <AppIcon name="chevR" size={14} sw={2.2} />
      </button>
    </div>
  );
}
