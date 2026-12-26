'use client';

import { useEffect, useState } from 'react';
import { getRegions, getFacilities, getFacilitiesByRegion, type Region, type District, type Facility } from '@/lib/api';
import { getDistrictsByRegion } from '@/lib/tzDistricts';
import { useDataVersion } from '@/lib/useDataVersion';
import { useT } from '@/lib/i18n';
import { departmentHasFacilities } from './stepHeading';
import StepTitle from './StepTitle';
import InlineError from './InlineError';
import { AlertCircle } from 'lucide-react';

interface Props {
  initial: any;
  onBack: () => void;
  onNext: (data: any) => void;
}

export default function Step3Station({ initial, onBack, onNext }: Props) {
  const t = useT();
  const cs = initial.current_station || {};
  const isTeacherPrimary = initial.cadre_code === 'TEACHER_PRIMARY';
  const isTeacherSecondary = initial.cadre_code === 'TEACHER_SECONDARY';
  const level = isTeacherPrimary ? 'Primary' : isTeacherSecondary ? 'Secondary' : undefined;
  const category: 'health' | 'education' = initial.category;
  const employmentSector: string | undefined = initial.employment_sector;
  // Vituo vilivyopo ni vya AFYA na SHULE pekee. Idara nyingine (mfano
  // Watumishi wa Umma) hazina orodha ya vituo — kitufe hicho hakionyeshwi.
  const showFacility = departmentHasFacilities(category);

  // ── Wizara ya Afya: Mkoa + Hospitali (skip wilaya) ──
  const isWizara = category === 'health' && employmentSector === 'wizara_afya';
  // ── TAMISEMI / Elimu: Mkoa + Wilaya + Kituo ──

  const [regions, setRegions] = useState<Region[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [region_id, setRegionId] = useState<number | ''>(cs.region_id || '');
  const [district_id, setDistrictId] = useState<number | ''>(cs.district_id || '');
  const [facility_id, setFacilityId] = useState<string>(cs.facility_id || '');

  const [error, setError] = useState<string | null>(null);
  /* Makosa ya kila sehemu — ujumbe mmoja mwekundu chini ya kisanduku husika. */
  const [regionError, setRegionError] = useState<string | null>(null);
  const [districtError, setDistrictError] = useState<string | null>(null);
  const [facilityError, setFacilityError] = useState<string | null>(null);
  const [regionFacilitiesLoading, setRegionFacilitiesLoading] = useState(false);

  const dv = useDataVersion();
  useEffect(() => { getRegions(true).then(setRegions).catch(() => setError(t('step3.err_load'))); }, [dv]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── TAMISEMI/Elimu: load districts when region is chosen ──
  useEffect(() => {
    if (!isWizara && region_id) {
      setDistricts(getDistrictsByRegion(Number(region_id)) as District[]);
    } else {
      setDistricts([]);
    }
    if (!isWizara) {
      setDistrictId(''); setFacilityId(''); setFacilities([]);
    }
  }, [region_id, isWizara]);

  // ── TAMISEMI/Elimu: load facilities when district is chosen ──
  useEffect(() => {
    if (!isWizara && district_id && showFacility) {
      getFacilities(Number(district_id), category, level as any).then(setFacilities).catch(() => setFacilities([]));
    } else if (!isWizara) {
      setFacilities([]);
    }
    if (!isWizara) setFacilityId('');
  }, [district_id, category, level, isWizara, showFacility]);

  // ── Wizara ya Afya: load ALL facilities in region at once ──
  useEffect(() => {
    if (isWizara && region_id) {
      setRegionFacilitiesLoading(true);
      setFacilityId('');
      getFacilitiesByRegion(Number(region_id), 'health', undefined, employmentSector as 'wizara_afya' | 'tamisemi' | undefined)
        .then(setFacilities)
        .catch(() => setFacilities([]))
        .finally(() => setRegionFacilitiesLoading(false));
    } else if (isWizara) {
      setFacilities([]);
    }
  }, [region_id, isWizara]);

  function submit(ev: React.FormEvent) {
    ev.preventDefault();

    if (isWizara) {
      // Wizara ya Afya: Mkoa + Hospitali
      setDistrictError(null);
      setRegionError(!region_id ? 'Tafadhali jaza mkoa wako' : null);
      setFacilityError(!facility_id ? 'Chagua Hospitali — ni lazima' : null);
      if (!region_id || !facility_id) return;
      const region = regions.find((r) => r.id === Number(region_id))!;
      const facility = facilities.find((f: any) => String(f.id || f.code) === facility_id);
      onNext({
        current_station: {
          region_id: region.id, region_name: region.name,
          district_id: facility?.district_id || null,
          district_name: facility?.district || null,
          facility_id: facility_id || null,
          facility_name: facility?.name || null,
          facility_type: (facility as any)?.type || (facility as any)?.type_category || null,
        },
      });
    } else {
      // TAMISEMI/Elimu: Mkoa + Wilaya + Kituo
      setFacilityError(null);
      setRegionError(!region_id ? 'Tafadhali jaza mkoa wako' : null);
      setDistrictError(!district_id ? 'Tafadhali jaza wilaya yako' : null);
      if (!region_id || !district_id) return;
      const region = regions.find((r) => r.id === Number(region_id))!;
      const district = districts.find((d) => d.id === Number(district_id))!;
      const facility = facilities.find((f: any) => String(f.id || f.code) === facility_id);
      onNext({
        current_station: {
          region_id: region.id, region_name: region.name,
          district_id: district.id, district_name: district.name,
          facility_id: facility_id || null,
          facility_name: facility?.name || null,
          facility_type: (facility as any)?.type || (facility as any)?.level || null,
        },
      });
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3.5" noValidate>
      <StepTitle t={t} kind="station" data={initial} />

      <div>
        <label className="label">{t('step3.region_yours')}</label>
        <select
          className={`input ${regionError ? 'is-error' : ''}`}
          value={region_id}
          onChange={(e) => { setRegionId(e.target.value ? Number(e.target.value) : ''); setRegionError(null); setDistrictError(null); setFacilityError(null); setError(null); }}
          required
        >
          <option value="">Chagua Mkoa</option>
          {regions.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
        <InlineError message={regionError} />
      </div>

      {/* ── Wizara ya Afya: Hospitali selection (skip wilaya) ── */}
      {isWizara && region_id !== '' && (
        <div>
          <label className="label">Hospitali ya Rufaa</label>
          {regionFacilitiesLoading ? (
            <div className="input text-sm text-brand-grey-400">Inapakia...</div>
          ) : (
            <>
            <select
              className={`input ${facilityError ? 'is-error' : ''}`}
              value={facility_id}
              onChange={(e) => { setFacilityId(e.target.value); setFacilityError(null); setError(null); }}
              required
            >
              <option value="">Chagua Hospitali</option>
              {facilities.map((f: any) => (
                <option key={f.id || f.code} value={String(f.id || f.code)}>
                  {f.name}{f.type ? ` (${f.type})` : ''}
                </option>
              ))}
            </select>
            <InlineError message={facilityError} />
            </>
          )}
        </div>
      )}

      {/* ── TAMISEMI/Elimu: Wilaya + Kituo ── */}
      {!isWizara && region_id !== '' && (
        <div>
          <label className="label">{t('step3.district_yours')}</label>
            <select
              className={`input ${districtError ? 'is-error' : ''}`}
              value={district_id}
              onChange={(e) => { setDistrictId(e.target.value ? Number(e.target.value) : ''); setDistrictError(null); setFacilityError(null); setError(null); }}
              required
            >
            <option value="">Chagua Wilaya</option>
            {districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <InlineError message={districtError} />
        </div>
      )}

      {!isWizara && showFacility && district_id !== '' && (
        <div>
          <label className="label">
            {category === 'health'
              ? <>{t('step3.facility')} ({t('step3.facility_health')})</>
              : t('step3.school_yours')}
          </label>            <select className="input" value={facility_id} onChange={(e) => { setFacilityId(e.target.value); setError(null); }}>
              <option value="">{category === 'health' ? 'Chagua Hospitali/Kituo' : 'Chagua Shule (hiari)'}</option>
            {facilities.map((f: any) => (
              <option key={f.id || f.code} value={String(f.id || f.code)}>
                {f.name}{f.type ? ` (${f.type})` : ''}
              </option>
            ))}
          </select>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 bg-brand-red-50 border border-brand-red-100 text-brand-red text-sm rounded-xl p-3">
          <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
          <span className="font-medium">{error}</span>
        </div>
      )}

      <div className="flex flex-col-reverse sm:flex-row justify-between gap-2 pt-3">
        <button type="button" onClick={onBack} className="btn-outline flex-1 sm:flex-none">{t('wizard.back')}</button>
        <button type="submit" className="btn-primary flex-1 sm:flex-none">{t('wizard.next')}</button>
      </div>
    </form>
  );
}
