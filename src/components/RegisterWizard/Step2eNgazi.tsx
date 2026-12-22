'use client';

import { useState } from 'react';
import { useT } from '@/lib/i18n';
import StepTitle from './StepTitle';
import InlineError from './InlineError';
import YearsSelect from './YearsSelect';

interface Props {
  initial: any;
  onBack: () => void;
  onNext: (data: any) => void;
}

const TGTS_GRADES = [
  { value: 'TGTS A', label: 'TGTS A' },
  { value: 'TGTS B', label: 'TGTS B' },
  { value: 'TGTS C', label: 'TGTS C' },
  { value: 'TGTS D', label: 'TGTS D' },
];

const TGHS_GRADES = [
  { value: 'TGHS A', label: 'TGHS A' },
  { value: 'TGHS B', label: 'TGHS B' },
  { value: 'TGHS C', label: 'TGHS C' },
  { value: 'TGHS D', label: 'TGHS D' },
  { value: 'TGHS E', label: 'TGHS E' },
  { value: 'TGHS F', label: 'TGHS F' },
  { value: 'TGHS G', label: 'TGHS G' },
  { value: 'TGHS H', label: 'TGHS H' },
  { value: 'TGHS I', label: 'TGHS I' },
  { value: 'TGHS J', label: 'TGHS J' },
];

const TGS_GRADES = [
  { value: 'TGS A', label: 'TGS A' },
  { value: 'TGS B', label: 'TGS B' },
  { value: 'TGS C', label: 'TGS C' },
  { value: 'TGS D', label: 'TGS D' },
  { value: 'TGS E', label: 'TGS E' },
  { value: 'TGS F', label: 'TGS F' },
  { value: 'TGS G', label: 'TGS G' },
  { value: 'TGS H', label: 'TGS H' },
  { value: 'TGS I', label: 'TGS I' },
  { value: 'TGS J', label: 'TGS J' },
  { value: 'TGS K', label: 'TGS K' },
  { value: 'TGS L', label: 'TGS L' },
  { value: 'TGS M', label: 'TGS M' },
  { value: 'TGS N', label: 'TGS N' },
  { value: 'TGS O', label: 'TGS O' },
  { value: 'TGS P', label: 'TGS P' },
];

const ELIMU_OPTIONS = [
  { value: 'certificate', label: 'Cheti (Certificate)' },
  { value: 'diploma', label: 'Diploma' },
  { value: 'degree', label: 'Shahada (Degree)' },
  { value: 'masters', label: 'Uzamili (Masters)' },
  { value: 'phd', label: 'Uzamivu (PhD)' },
];

function getGrades(category: string, cadreCode?: string) {
  if (category === 'health') return TGHS_GRADES;
  if (category === 'education') {
    if (cadreCode === 'LAB_TECH_SCHOOL') return TGS_GRADES;
    return TGTS_GRADES;
  }
  return TGS_GRADES; // utawala, kilimo, default
}

function getSchemeLabel(category: string, cadreCode?: string) {
  if (category === 'health') return 'Ngazi ya Mshahara (TGHS)';
  if (category === 'education') {
    if (cadreCode === 'LAB_TECH_SCHOOL') return 'Ngazi ya Mshahara (TGS)';
    return 'Ngazi ya Mshahara (TGTS)';
  }
  return 'Ngazi ya Mshahara (TGS)';
}

export default function Step2eNgazi({ initial, onBack, onNext }: Props) {
  const t = useT();
  const category: string = initial.category || '';
  const grades = getGrades(category, initial.cadre_code);

  const [salary_grade, setSalaryGrade] = useState<string>(initial.salary_grade || '');
  const [education_level, setEducationLevel] = useState<string>(initial.education_level || '');
  const [years_of_service, setYearsOfService] = useState<string>(
    initial.years_of_service !== undefined ? String(initial.years_of_service) : ''
  );
  const [gradeErr, setGradeErr] = useState<string | null>(null);
  const [elimuErr, setElimErr] = useState<string | null>(null);

  function submit(ev: React.FormEvent) {
    ev.preventDefault();
    let err = false;
    if (!salary_grade) { setGradeErr('Tafadhali chagua ngazi yako'); err = true; }
    else setGradeErr(null);
    if (!education_level) { setElimErr('Tafadhali chagua kiwango cha elimu'); err = true; }
    else setElimErr(null);
    if (err) return;
    onNext({
      salary_grade,
      education_level,
      years_of_service: years_of_service ? Number(years_of_service) : undefined,
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div>
        <StepTitle t={t} kind="cadre" data={initial} />
        <p className="text-sm text-brand-grey-500 mt-1">
          Jaza ngazi yako ya mshahara na kiwango cha elimu.
        </p>
      </div>

      {/* Ngazi ya Mshahara */}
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

      {/* Kiwango cha Elimu */}
      <div>
        <label className="label">Kiwango cha Elimu</label>
        <select
          className={`input ${elimuErr ? 'is-error' : ''}`}
          value={education_level}
          onChange={(e) => { setEducationLevel(e.target.value); setElimErr(null); }}
        >
          <option value="">-- Chagua Kiwango --</option>
          {ELIMU_OPTIONS.map((e) => (
            <option key={e.value} value={e.value}>{e.label}</option>
          ))}
        </select>
        <InlineError message={elimuErr} />
      </div>

      {/* Miaka ya Kazi (hiari) */}
      <div>
        <label className="label">
          Miaka ya Kazi <span className="text-brand-grey-400 font-normal">(hiari)</span>
        </label>
        <YearsSelect
          value={years_of_service}
          onChange={(v) => setYearsOfService(v)}
        />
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
