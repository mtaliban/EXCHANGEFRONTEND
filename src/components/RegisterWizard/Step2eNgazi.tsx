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

/* Ngazi zote — HAKUNA kuchuja kwa elimu au kada */
const TGTS_GRADES = ['A','B','C','D','E','F','G','H'].map((g) => ({ value: `TGTS ${g}`, label: `TGTS ${g}` }));
const TGHS_GRADES = ['A','B','C','D','E','F','G','H','I','J','K','L','M','N','O','P'].map((g) => ({ value: `TGHS ${g}`, label: `TGHS ${g}` }));
const TGS_GRADES  = ['A','B','C','D','E','F','G','H','I','J','K','L','M','N','O','P'].map((g) => ({ value: `TGS ${g}`, label: `TGS ${g}` }));

function getGrades(category: string, cadreCode: string | undefined) {
  if (category === 'health') return TGHS_GRADES;
  if (category === 'education') {
    if (cadreCode === 'LAB_TECH_SCHOOL') return TGS_GRADES;
    return TGTS_GRADES;
  }
  return TGS_GRADES;
}

function getSchemeLabel(category: string, cadreCode?: string) {
  if (category === 'health')    return 'Ngazi ya Mshahara (TGHS)';
  if (category === 'education') {
    if (cadreCode === 'LAB_TECH_SCHOOL') return 'Ngazi ya Mshahara (TGS)';
    return 'Ngazi ya Mshahara (TGTS)';
  }
  return 'Ngazi ya Mshahara (TGS)';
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
      .then(setElimuOptions)
      .catch(() => setElimuOptions([]))
      .finally(() => setLoadingElimii(false));
  }, [category, dv]); // eslint-disable-line react-hooks/exhaustive-deps

  const grades = getGrades(category, initial.cadre_code);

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
              onChange={(e) => { setEducationLevel(e.target.value); setElimErr(null); }}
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

      {/* Ngazi ya Mshahara — ZOTE zinaonyeshwa bila filter */}
      <div>
        <label className="label">{getSchemeLabel(category, initial.cadre_code)}</label>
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
