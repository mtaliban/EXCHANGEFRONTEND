'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getMyProfile } from '@/lib/api';
import s from '../user.module.css';

type Profile = Record<string, any>;

const EDU_LABELS: Record<string, string> = {
  certificate: 'Cheti', diploma: 'Stashahada', degree: 'Shahada',
  masters: 'Uzamili', phd: 'Uzamivu (PhD)',
};
function fmtEdu(level: string | undefined): string {
  if (!level) return '—';
  return EDU_LABELS[level.toLowerCase()] || level;
}

function getIdara(p: Profile): string {
  if (p.department_name) return p.department_name;
  const cat: string = p.category || '';
  if (cat === 'health') return p.employment_sector === 'wizara_afya' ? 'Wizara ya Afya' : 'TAMISEMI';
  if (cat === 'education') {
    const kd = (p.cadre_display || p.cadre_code || '').toLowerCase();
    if (/msingi|primary/i.test(kd)) return 'Shule ya Msingi';
    if (/sekondari|secondary/i.test(kd)) return 'Shule ya Sekondari';
    if (/lab/i.test(kd)) return 'Lab Technician';
    return 'Elimu';
  }
  if (cat === 'tcu') return 'TCU';
  if (cat === 'nactvet') return 'NACTVET';
  if (cat === 'veta') return 'VETA';
  if (/kilimo|agric|livestock|mifugo|uvuvi/i.test(cat)) return 'Kilimo';
  if (/umma|utawala|public_service/i.test(cat)) return 'Watumishi wa Umma';
  return cat || '—';
}

function fmtStation(st: any, isWizara: boolean): { mkoa: string; kituo: string } {
  if (!st) return { mkoa: '—', kituo: '—' };
  const mkoa = st.region_name || '—';
  const kituo = isWizara
    ? st.facility_name || '—'
    : st.district_name || '—';
  return { mkoa, kituo };
}

function fmtLengo(d: any, isWizara: boolean): string {
  if (!d) return '—';
  if (isWizara) return [d.region_name, d.facility_name].filter(Boolean).join(' — ');
  return [d.region_name, d.district_name || (d.district_id ? '' : 'Wilaya yoyote')].filter(Boolean).join(' — ');
}

export default function WasifuContent() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    getMyProfile(true)
      .then(p => setProfile(p))
      .catch(() => setErr('Imeshindikana kupata wasifu wako. Jaribu tena.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className={s.wrap}>
      <div className={s.loadRow}><span className={s.spin} /> Inapakia wasifu...</div>
    </div>
  );
  if (err) return (
    <div className={s.wrap}>
      <div style={{ background: '#fff5f5', border: '1px solid #feb2b2', borderRadius: 4, padding: '12px 14px', fontSize: 13.5, color: '#c53030' }}>{err}</div>
    </div>
  );
  if (!profile) return null;

  const isWizara = profile.category === 'health' && profile.employment_sector === 'wizara_afya';
  const isHealth = profile.category === 'health';
  const kitauLabel = isWizara ? 'Hospitali' : 'Wilaya';
  const station = fmtStation(profile.current_station, isWizara);
  const dests: any[] = profile.desired_destinations || [];
  const hasMatch = profile.has_match === 'amepata';
  const hasPaid = !!profile.is_verified;

  return (
    <div className={s.wrap}>

      {/* Header row */}
      <div className={s.hdrRow}>
        <h1 className={s.pageTitle}>Wasifu Wangu</h1>
        <Link href="/wasifu/hariri" className={`${s.btn} ${s.btnSm}`}>Hariri</Link>
      </div>

      {/* Section A: Utambulisho */}
      <div className={s.card} id="utambulisho">
        <div className={s.secHdr}>A. Utambulisho</div>
        <table className={s.kv}>
          <tbody>
            <tr><td>Jina</td><td>{profile.full_name || '—'}</td></tr>
            <tr><td>Simu</td><td>{profile.phone_primary || '—'}</td></tr>
            {(profile.phone_alt || profile.phone_whatsapp) && (
              <tr><td>WhatsApp</td><td>{profile.phone_alt || profile.phone_whatsapp}</td></tr>
            )}
            <tr><td>Idara</td><td>{getIdara(profile)}</td></tr>
            {profile.cadre_display && (
              <tr><td>Kada</td><td>{profile.cadre_display}</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Section B: Taaluma na Ngazi */}
      <div className={s.card} id="elimu">
        <div className={s.secHdr}>B. Taaluma na Ngazi</div>
        <table className={s.kv}>
          <tbody>
            {profile.education_level && (
              <tr><td>Elimu</td><td>{fmtEdu(profile.education_level)}</td></tr>
            )}
            {profile.salary_grade && (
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
                ? <span className={s.stGreen}>Amepata</span>
                : <span className={s.stRed}>Hajapata</span>}
              </td>
            </tr>
            <tr>
              <td>Malipo</td>
              <td>{hasPaid
                ? <span className={s.stGreen}>Amelipa</span>
                : <span className={s.stRed}>Haujalipa — <Link href="/changia" style={{ color: '#0d4a8b' }}>Changia</Link></span>}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section C: Kituo cha Sasa */}
      <div className={s.card} id="kituo">
        <div className={s.secHdr}>C. Kituo cha Sasa</div>
        <table className={s.kv}>
          <tbody>
            <tr><td>Mkoa</td><td>{station.mkoa}</td></tr>
            <tr><td>{kitauLabel}</td><td>{station.kituo}</td></tr>
          </tbody>
        </table>
      </div>

      {/* Section D: Unakotaka Kwenda */}
      <div className={s.card} id="lengo">
        <div className={s.secHdr}>D. Unakotaka Kwenda</div>
        <table className={s.kv}>
          <tbody>
            {dests.length === 0 ? (
              <tr><td colSpan={2} style={{ color: '#718096', textAlign: 'center', padding: 14 }}>Bado hujachagua mkoa</td></tr>
            ) : (
              dests.map((d, i) => (
                <tr key={i}>
                  <td>Chaguo {i + 1}</td>
                  <td>{fmtLengo(d, isWizara)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

    </div>
  );
}
