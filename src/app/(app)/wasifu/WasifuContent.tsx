'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getMyProfile, getCadres, getSubjects } from '@/lib/api';
import w from '@/components/wasifu.module.css';

type Profile = Record<string, any>;

const EDU_LABELS: Record<string, string> = {
  certificate: 'Cheti', diploma: 'Stashahada', degree: 'Shahada',
  masters: 'Uzamili', phd: 'Uzamivu (PhD)',
};
function fmtEdu(level: string | undefined): string {
  if (!level) return '—';
  return EDU_LABELS[level.toLowerCase()] || level;
}

/* Simu: 0712 600 500 (mockup) */
function fmtPhone(v: string | undefined): string {
  if (!v) return '—';
  let d = v.replace(/\D/g, '');
  if (d.startsWith('255') && d.length === 12) d = '0' + d.slice(3);
  if (d.length === 10) return `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}`;
  return v;
}

function fmtKada(display?: string, code?: string): string {
  const d = (display || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
  if (d && code) return `${d} · ${code}`;
  return d || code || '';
}

function getIdara(p: Profile): string {
  if (p.department_name) return p.department_name;
  const cat: string = p.category || '';
  if (cat === 'health') return p.employment_sector === 'wizara_afya' ? 'Wizara ya Afya' : 'Afya — TAMISEMI';
  if (cat === 'education') {
    const kd = (p.cadre_display || p.cadre_code || '').toLowerCase();
    if (/lab/i.test(kd)) return 'Elimu — Lab Technician (Shule)';
    if (/msingi|primary/i.test(kd)) return 'Elimu — Shule ya Msingi';
    if (/sekondari|secondary/i.test(kd)) return 'Elimu — Shule ya Sekondari';
    if (/pekee/i.test(kd)) return 'Elimu — Shule ya Pekee';
    return 'Elimu';
  }
  if (cat === 'tcu') return 'Elimu ya Juu — TCU';
  if (cat === 'nactvet') return 'Elimu ya Juu — NACTVET';
  if (cat === 'veta') return 'Elimu ya Juu — VETA';
  if (/kilimo|agric|livestock|mifugo|uvuvi/i.test(cat)) return 'Kilimo';
  if (/umma|utawala|public_service/i.test(cat)) return 'Watumishi wa Umma';
  return cat || '—';
}

function fmtStation(st: any, isWizara: boolean, isElimuJuu = false, institutionName = ''): { mkoa: string; kituo: string } {
  if (!st) return { mkoa: '—', kituo: '—' };
  const mkoa = st.region_name || '—';
  const kituo = isWizara || isElimuJuu
    ? st.facility_name || (isElimuJuu ? institutionName : '') || '—'
    : st.district_name || '—';
  return { mkoa, kituo };
}

function fmtLengo(d: any, isWizara: boolean, isElimuJuu = false): string {
  if (!d) return '—';
  if (isWizara) return [d.region_name, d.facility_name].filter(Boolean).join(' — ');
  if (isElimuJuu) return [d.region_name, d.facility_name || d.institution_name].filter(Boolean).join(' — ');
  return [d.region_name, d.district_name || (d.district_id ? '' : 'Wilaya yoyote')].filter(Boolean).join(' — ');
}

export default function WasifuContent() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [subjText, setSubjText] = useState('');
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    getMyProfile(true)
      .then(async (p) => {
        setProfile(p);
        const codes: string[] = Array.isArray(p.subjects) ? p.subjects : [];
        if (codes.length === 0) return;
        if (p.category !== 'education') { setSubjText(codes.join(', ')); return; }
        try {
          const cadres = await getCadres('education');
          const c = cadres.find((x) => x.code === p.cadre_code);
          const subs = c?.level ? await getSubjects(c.level as 'Primary' | 'Secondary') : [];
          const map = new Map(subs.map((x) => [x.code, x.name]));
          setSubjText(codes.map((cd) => {
            const n = map.get(cd);
            return n ? `${n} (${cd})` : cd;
          }).join(', '));
        } catch {
          setSubjText(codes.join(', '));
        }
      })
      .catch(() => setErr('Imeshindikana kupata wasifu wako. Jaribu tena.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className={w.wrap}>
      <div className={w.loading}>Inapakia wasifu...</div>
    </div>
  );
  if (err) return (
    <div className={w.wrap}>
      <div style={{ background: '#fff5f5', border: '1px solid #feb2b2', borderRadius: 4, padding: '12px 14px', fontSize: 13.5, color: '#c53030' }}>{err}</div>
    </div>
  );
  if (!profile) return null;

  const isWizara = profile.category === 'health' && profile.employment_sector === 'wizara_afya';
  const isElimuJuu = ['tcu', 'nactvet', 'veta'].includes(profile.category || '');
  const kitauLabel = isWizara ? 'Hospitali' : isElimuJuu ? 'Chuo' : 'Wilaya';
  const station = fmtStation(profile.current_station, isWizara, isElimuJuu, profile.institution_name || '');
  const dests: any[] = profile.desired_destinations || [];
  const hasMatch = profile.has_match === 'amepata';
  const hasPaid = !!profile.is_verified;

  return (
    <div className={w.wrap}>

      {/* Header row (mockup 14: title iko kwenye top bar, kushoto ni tupu) */}
      <div className={w.viewHead}>
        <Link href="/wasifu/hariri" className={w.editBtn}>Hariri</Link>
      </div>

      {/* Section A: Utambulisho */}
      <div className={w.viewCard} id="utambulisho">
        <div className={w.viewCardHead}>A. Utambulisho</div>
        <table className={w.kv}>
          <tbody>
            <tr><td>Jina</td><td>{profile.full_name || '—'}</td></tr>
            <tr><td>Simu</td><td>{fmtPhone(profile.phone_primary)}</td></tr>
            {(profile.phone_alt || profile.phone_whatsapp) && (
              <tr><td>WhatsApp</td><td>{fmtPhone(profile.phone_alt || profile.phone_whatsapp)}</td></tr>
            )}
            <tr><td>Idara</td><td>{getIdara(profile)}</td></tr>
            {isElimuJuu && profile.fani && (
              <tr><td>Fani</td><td>{profile.fani}</td></tr>
            )}
            {!isElimuJuu && profile.category !== 'education' && (profile.cadre_display || profile.cadre_code) && (
              <tr><td>Kada</td><td>{fmtKada(profile.cadre_display, profile.cadre_code)}</td></tr>
            )}
            {subjText && (
              <tr><td>Masomo</td><td>{subjText}</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Section B: Taaluma na Ngazi */}
      <div className={w.viewCard} id="elimu">
        <div className={w.viewCardHead}>B. Taaluma na Ngazi</div>
        <table className={w.kv}>
          <tbody>
            {profile.education_level && (
              <tr><td>Elimu</td><td>{fmtEdu(profile.education_level)}</td></tr>
            )}
            {isElimuJuu ? (
              (profile.cheo || profile.salary_grade) && (
                <tr><td id="ngazi">Cheo</td><td>{[profile.cheo, profile.salary_grade].filter(Boolean).join(' · ')}</td></tr>
              )
            ) : profile.salary_grade && (
              <tr><td id="ngazi">Ngazi</td><td>{profile.salary_grade}</td></tr>
            )}
            {profile.years_of_service && (
              <tr>
                <td>Miaka ya kazi</td>
                <td>{profile.years_of_service === 3 || profile.years_of_service === '3' ? '3 au zaidi' : profile.years_of_service}</td>
              </tr>
            )}
            <tr>
              <td>Hali</td>
              <td>{hasMatch
                ? <span className={w.pillGreen}>Amepata</span>
                : <span className={w.pillRed}>Hajapata</span>}
              </td>
            </tr>
            <tr>
              <td>Malipo</td>
              <td>{hasPaid
                ? <span className={w.pillGreen}>Amelipa</span>
                : <span className={w.pillRed}>Haujalipa — <Link href="/changia" className={w.payLink}>Changia</Link></span>}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section C: Kituo cha Sasa */}
      <div className={w.viewCard} id="kituo">
        <div className={w.viewCardHead}>C. Kituo cha Sasa</div>
        <table className={w.kv}>
          <tbody>
            <tr><td>Mkoa</td><td>{station.mkoa}</td></tr>
            <tr><td>{kitauLabel}</td><td>{station.kituo}</td></tr>
          </tbody>
        </table>
      </div>

      {/* Section D: Unakotaka Kwenda */}
      <div className={w.viewCard} id="lengo">
        <div className={w.viewCardHead}>D. Unakotaka Kwenda</div>
        <table className={w.kv}>
          <tbody>
            {dests.length === 0 ? (
              <tr><td colSpan={2} style={{ color: '#718096', textAlign: 'center', padding: 14 }}>Bado hujachagua mkoa</td></tr>
            ) : (
              dests.map((d, i) => (
                <tr key={i}>
                  <td>Chaguo {i + 1}</td>
                  <td>{fmtLengo(d, isWizara, isElimuJuu)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

    </div>
  );
}
