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

const PUTS_GRADES = [
  { value: 'PUTS 1', label: 'PUTS 1 — Tutorial Assistant' },
  { value: 'PUTS 2', label: 'PUTS 2 — Assistant Lecturer' },
  { value: 'PUTS 3', label: 'PUTS 3 — Lecturer' },
  { value: 'PUTS 4', label: 'PUTS 4 — Senior Lecturer' },
  { value: 'PUTS 5', label: 'PUTS 5 — Associate Professor' },
  { value: 'PUTS 6', label: 'PUTS 6 — Professor' },
];
const PHTS_GRADES = [
  { value: 'PHTS 1', label: 'PHTS 1 — Higher Technical Teacher I' },
  { value: 'PHTS 2', label: 'PHTS 2 — Higher Technical Teacher II' },
  { value: 'PHTS 3', label: 'PHTS 3 — Senior Higher Technical Teacher' },
];
const TGTS_TTC_GRADES = [
  { value: 'TGTS A', label: 'TGTS A — Grade A Teacher (TTC)' },
  { value: 'TGTS B', label: 'TGTS B — Grade B Teacher (TTC)' },
];
const PTSS_GRADES = [
  { value: 'PTSS 1', label: 'PTSS 1 — Principal Technical Officer I' },
  { value: 'PTSS 2', label: 'PTSS 2 — Principal Technical Officer II' },
];
const VTS_GRADES = [
  { value: 'VTS 2', label: 'VTS 2 — Vocational Teacher II' },
  { value: 'VTS 3', label: 'VTS 3 — Vocational Teacher III' },
  { value: 'VTS 4', label: 'VTS 4 — Senior Vocational Teacher I' },
  { value: 'VTS 5', label: 'VTS 5 — Senior Vocational Teacher II' },
  { value: 'VTS 6', label: 'VTS 6 — Principal Vocational Teacher I' },
  { value: 'VTS 7', label: 'VTS 7 — Principal Vocational Teacher II' },
  { value: 'VTS 8', label: 'VTS 8 — Chief Vocational Teacher' },
];

function getGradesForCategory(category: string) {
  if (category === 'tcu') return PUTS_GRADES;
  if (category === 'veta') return VTS_GRADES;
  if (category === 'nactvet') return [...PHTS_GRADES, ...TGTS_TTC_GRADES, ...PTSS_GRADES];
  return [];
}

function getInstitutionLabel(category: string) {
  if (category === 'tcu') return 'Jina la Chuo Kikuu';
  if (category === 'veta') return 'Jina la Chuo cha VETA';
  if (category === 'nactvet') return 'Jina la Chuo (NACTVET/TTC/Hospitali)';
  return 'Jina la Taasisi';
}

export default function Step2dElimuJuu({ initial, onBack, onNext }: Props) {
  const t = useT();
  const category: string = initial.category || '';
  const grades = getGradesForCategory(category);

  const [salary_grade, setSalaryGrade] = useState<string>(initial.salary_grade || '');
  const [institution_name, setInstitutionName] = useState<string>(initial.institution_name || '');
  const [fani, setFani] = useState<string>(initial.fani || '');
  const [gradeErr, setGradeErr] = useState<string | null>(null);
  const [instErr, setInstErr] = useState<string | null>(null);
  const [cheo, setCheo] = useState<string>(initial.cheo || '');
  const [years_of_service, setYearsOfService] = useState<string>(
    initial.years_of_service !== undefined ? String(initial.years_of_service) : ''
  );

  function submit(ev: React.FormEvent) {
    ev.preventDefault();
    let err = false;
    if (!salary_grade) { setGradeErr('Tafadhali chagua ngazi yako'); err = true; }
    else setGradeErr(null);
    if (!institution_name.trim()) { setInstErr('Tafadhali weka jina la taasisi'); err = true; }
    else setInstErr(null);
    if (err) return;
    onNext({
      salary_grade,
      institution_name: institution_name.trim(),
      fani: fani.trim() || undefined,
      cheo: cheo.trim() || undefined,
      years_of_service: years_of_service ? Number(years_of_service) : undefined,
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div>
        <StepTitle t={t} kind="cadre" data={initial} />
        <p className="text-sm text-brand-grey-500">
          Jaza ngazi yako na jina la taasisi unayofanyia kazi.
        </p>
      </div>

      {/* Ngazi ya mshahara */}
      <div>
        <label className="label">Ngazi ya Mshahara</label>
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

      {/* Cheo / Hadhi ya Kazi */}
      <div>
        <label className="label">Cheo / Hadhi ya Kazi</label>
        <input
          type="text"
          className="input"
          placeholder={
            category === 'tcu' ? 'Mfano: Tutorial Assistant, Lecturer, Professor' :
            category === 'nactvet' ? 'Mfano: Principal, Head of Department, Instructor' :
            'Mfano: Chief Vocational Teacher, Instructor'
          }
          value={cheo}
          onChange={(e) => setCheo(e.target.value)}
          maxLength={80}
        />
      </div>

      {/* Jina la Taasisi */}
      <div>
        <label className="label">{getInstitutionLabel(category)}</label>
        <input
          type="text"
          className={`input ${instErr ? 'is-error' : ''}`}
          placeholder="Mfano: Chuo Kikuu cha Dar es Salaam"
          value={institution_name}
          onChange={(e) => { setInstitutionName(e.target.value); setInstErr(null); }}
          maxLength={120}
        />
        <InlineError message={instErr} />
      </div>

      {/* Fani / Utaalamu (hiari) */}
      <div>
        <label className="label">Fani / Utaalamu <span className="text-brand-grey-400 font-normal">(hiari)</span></label>
        <input
          type="text"
          className="input"
          placeholder="Mfano: Uhandisi wa Kompyuta, Hesabu, Lugha ya Kiswahili"
          value={fani}
          onChange={(e) => setFani(e.target.value)}
          maxLength={80}
        />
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
