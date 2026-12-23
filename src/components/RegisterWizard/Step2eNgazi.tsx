'use client';

import { useEffect, useState } from 'react';
import { getEducationLevels, type EducationLevel } from '@/lib/api';
import { useDataVersion } from '@/lib/useDataVersion';
import { useT } from '@/lib/i18n';
import StepTitle from './StepTitle';
import InlineError from './InlineError';
import { Loader2 } from 'lucide-react';

interface Props {
  initial: any;
  onBack: () => void;
  onNext: (data: any) => void;
}

const TGTS_ALL = ['A','B','C','D','E','F','G','H'];
const TGHS_ALL = ['A','B','C','D','E','F','G','H','I','J','K','L','M','N','O','P'];
const TGS_ALL  = ['A','B','C','D','E','F','G','H','I','J','K','L','M','N','O','P'];

function sliceTGTS(level: string): string[] {
  if (level === 'certificate') return TGTS_ALL.slice(0, 7); // A–G
  if (level === 'diploma')     return TGTS_ALL.slice(2, 8); // C–H
  if (level === 'degree')      return TGTS_ALL.slice(3, 8); // D–H
  if (level === 'masters' || level === 'phd') return TGTS_ALL.slice(4, 8); // E–H
  return TGTS_ALL;
}

function sliceTGS_LabTech(level: string): string[] {
  if (level === 'certificate') return ['B','C'];
  if (level === 'diploma')     return ['C','D'];
  if (level === 'degree')      return ['D','E','F'];
  if (level === 'masters' || level === 'phd') return ['F','G'];
  return ['B','C','D','E','F','G'];
}

const KILIMO_CADRES = new Set([
  'AFISA_KILIMO','AFISA_MIFUGO','AFISA_UVUVI','AFISA_USHIRIKA','AFISA_MAZINGIRA','MTAALAMU_MBEGU',
]);

function sliceTGS_General(cadreCode: string | undefined, level: string): string[] {
  if (cadreCode === 'VEO' || cadreCode === 'MEO') {
    if (level === 'certificate') return ['B'];
    if (level === 'diploma')     return ['C','D','E'];
    if (level === 'degree')      return ['D','E','F'];
    if (level === 'masters' || level === 'phd') return ['E','F','G'];
  }
  if (cadreCode === 'WEO') {
    if (level === 'diploma')     return ['C','D'];
    if (level === 'degree')      return ['D','E','F'];
    if (level === 'masters' || level === 'phd') return ['E','F','G'];
  }
  if (cadreCode === 'HRO' || cadreCode === 'AO') {
    if (level === 'degree' || level === 'masters' || level === 'phd') return ['D','E','F','G'];
  }
  if (cadreCode === 'BVM' || cadreCode === 'DAKTARI_MIFUGO' || cadreCode === 'MHANDISI_KILIMO') {
    if (level === 'degree')      return ['E','F','G','H'];
    if (level === 'masters' || level === 'phd') return ['F','G','H','I'];
  }
  if (cadreCode && KILIMO_CADRES.has(cadreCode)) {
    if (level === 'certificate') return ['B'];
    if (level === 'diploma')     return ['C','D'];
    if (level === 'degree')      return ['D','E','F','G'];
    if (level === 'masters' || level === 'phd') return ['E','F','G','H'];
  }
  if (level === 'certificate') return ['B','C'];
  if (level === 'diploma')     return ['C','D','E'];
  if (level === 'degree')      return ['D','E','F','G'];
  if (level === 'masters' || level === 'phd') return ['E','F','G','H'];
  return ['B','C','D','E','F','G','H'];
}

function getGrades(category: string, cadreCode: string | undefined, level: string) {
  if (category === 'health') {
    return TGHS_ALL.map((g) => ({ value: `TGHS ${g}`, label: `TGHS ${g}` }));
  }
  if (category === 'education') {
    if (cadreCode === 'LAB_TECH_SCHOOL') {
      return sliceTGS_LabTech(level).map((g) => ({ value: `TGS ${g}`, label: `TGS ${g}` }));
    }
    return sliceTGTS(level).map((g) => ({ value: `TGTS ${g}`, label: `TGTS ${g}` }));
  }
  return sliceTGS_General(cadreCode, level).map((g) => ({ value: `TGS ${g}`, label: `TGS ${g}` }));
}

function getSchemeLabel(category: string, cadreCode?: string) {
  if (category === 'health')    return 'Ngazi ya Mshahara (TGHS)';
  if (category === 'education') {
    if (cadreCode === 'LAB_TECH_SCHOOL') return 'Ngazi ya Mshahara (TGS)';
    return 'Ngazi ya Mshahara (TGTS)';
  }
  return 'Ngazi ya Mshahara (TGS)';
}

// Filter elimu options based on cadre (some cadres restrict available levels)
function filterByCadre(options: EducationLevel[], cadreCode?: string): EducationLevel[] {
  if (cadreCode === 'WEO') return options.filter((o) => ['diploma','degree','masters','phd'].includes(o.code));
  if (cadreCode === 'HRO' || cadreCode === 'AO') return options.filter((o) => ['degree','masters','phd'].includes(o.code));
  if (cadreCode === 'BVM' || cadreCode === 'DAKTARI_MIFUGO' || cadreCode === 'MHANDISI_KILIMO') return options.filter((o) => ['degree','masters','phd'].includes(o.code));
  return options;
}

export default function Step2eNgazi({ initial, onBack, onNext }: Props) {
  const t = useT();
  const category: string = initial.category || '';
  const dv = useDataVersion();

  const [elimuOptions, setElimuOptions] = useState<EducationLevel[]>([]);
  const [loadingElimii, setLoadingElimii] = useState(true);
  const [education_level, setEducationLevel] = useState<string>(initial.education_level || '');
  const [salary_grade, setSalaryGrade] = useState<string>(initial.salary_grade || '');
  const [gradeErr, setGradeErr] = useState<string | null>(null);
  const [elimuErr, setElimErr] = useState<string | null>(null);

  useEffect(() => {
    if (!category) return;
    setLoadingElimii(true);
    getEducationLevels(category, true)
      .then((list) => setElimuOptions(filterByCadre(list, initial.cadre_code)))
      .catch(() => setElimuOptions([]))
      .finally(() => setLoadingElimii(false));
  }, [category, initial.cadre_code, dv]); // eslint-disable-line react-hooks/exhaustive-deps

  const grades = getGrades(category, initial.cadre_code, education_level);

  function onEducationChange(val: string) {
    setEducationLevel(val);
    setSalaryGrade('');
    setElimErr(null);
    setGradeErr(null);
  }

  function submit(ev: React.FormEvent) {
    ev.preventDefault();
    let err = false;
    if (!education_level) { setElimErr('Tafadhali chagua kiwango cha elimu'); err = true; }
    else setElimErr(null);
    if (!salary_grade) { setGradeErr('Tafadhali chagua ngazi yako'); err = true; }
    else setGradeErr(null);
    if (err) return;
    onNext({ salary_grade, education_level });
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div>
        <StepTitle t={t} kind="cadre" data={initial} />
        <p className="text-sm text-brand-grey-500 mt-1">
          Jaza kiwango cha elimu na ngazi yako ya mshahara.
        </p>
      </div>

      {/* Kiwango cha Elimu */}
      <div>
        <label className="label">Kiwango cha Elimu</label>
        {loadingElimii ? (
          <div className="flex items-center gap-2 py-2 text-brand-grey-400 text-sm">
            <Loader2 size={16} className="animate-spin" />
            <span>Inapakia...</span>
          </div>
        ) : (
          <>
            <select
              className={`input ${elimuErr ? 'is-error' : ''}`}
              value={education_level}
              onChange={(e) => onEducationChange(e.target.value)}
            >
              <option value="">-- Chagua Kiwango --</option>
              {elimuOptions.map((e) => (
                <option key={e.code} value={e.code}>{e.label}</option>
              ))}
            </select>
            <InlineError message={elimuErr} />
          </>
        )}
      </div>

      {/* Ngazi ya Mshahara */}
      <div>
        <label className="label">{getSchemeLabel(category, initial.cadre_code)}</label>
        {!education_level ? (
          <p className="text-xs text-brand-grey-400 italic px-1">Chagua kiwango cha elimu kwanza ili uone ngazi zinazolingana</p>
        ) : (
          <>
            <select
              className={`input ${gradeErr ? 'is-error' : ''}`}
              value={salary_grade}
              onChange={(e) => { setSalaryGrade(e.target.value); setGradeErr(null); }}
            >
              <option value="">-- Chagua Ngazi --</option>
              {grades.map((g) => (
                <option key={g.value} value={g.value}>{g.label}</option>
              ))}
            </select>
            <InlineError message={gradeErr} />
          </>
        )}
      </div>

      <div className="flex flex-col-reverse sm:flex-row justify-between gap-2 pt-3">
        <button type="button" onClick={onBack} className="btn-outline flex-1 sm:flex-none">
          {t('wizard.back')}
        </button>
        <button type="submit" className="btn-primary flex-1 sm:flex-none">
          {t('wizard.next')}
        </button>
      </div>
    </form>
  );
}
