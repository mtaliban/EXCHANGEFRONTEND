'use client';

import { useEffect, useState } from 'react';
import {
  getCadres,
  getHigherEdInstitutions,
  getVetaTrades,
  type Cadre,
  type HigherEdInstitution,
  type VetaTrade,
} from '@/lib/api';
import { useT } from '@/lib/i18n';
import StepTitle from './StepTitle';
import InlineError from './InlineError';
import { Loader2 } from 'lucide-react';

interface Props {
  initial: any;
  onBack: () => void;
  onNext: (data: any) => void;
}

export default function Step2dElimuJuu({ initial, onBack, onNext }: Props) {
  const t = useT();
  const category: string = initial.category || '';
  const isNactvet = category === 'nactvet';

  const [institutions, setInstitutions] = useState<HigherEdInstitution[]>([]);
  const [cadres, setCadres] = useState<Cadre[]>([]);
  const [vetaTrades, setVetaTrades] = useState<VetaTrade[]>([]);
  const [loading, setLoading] = useState(true);

  const [institutionCode, setInstitutionCode] = useState<string>(initial.institution_code || '');
  const [institutionName, setInstitutionName] = useState<string>(initial.institution_name || '');
  // For NACTVET: cadre picked here overrides what Step2Cadre set.
  // For TCU/VETA: cadre_code from Step2Cadre is used to auto-fill grade.
  const [nactvetCadreCode, setNactvetCadreCode] = useState<string>(
    isNactvet ? (initial.nactvet_cadre_code || initial.cadre_code || '') : ''
  );
  const [salaryGrade, setSalaryGrade] = useState<string>(initial.salary_grade || '');
  const [fani, setFani] = useState<string>(initial.fani || '');
  const [faniCode, setFaniCode] = useState<string>(initial.fani_code || '');

  const [instErr, setInstErr] = useState<string | null>(null);
  const [cadreErr, setCadreErr] = useState<string | null>(null);

  const selectedInst = institutions.find((i) => i.code === institutionCode);
  const nactvetCategory: string | undefined = isNactvet
    ? selectedInst?.nactvet_category || undefined
    : undefined;

  // Load institutions + supporting data on mount
  useEffect(() => {
    if (!category) { setLoading(false); return; }
    setLoading(true);
    const p1 = getHigherEdInstitutions(category, undefined, true).then(setInstitutions);
    const p2 = category === 'veta' ? getVetaTrades(true).then(setVetaTrades) : Promise.resolve();
    // For TCU/VETA: pre-load cadres so we can resolve salary_grade from cadre_code
    const p3 = !isNactvet
      ? getCadres(category, undefined, true).then((list) => {
          setCadres(list);
          if (initial.cadre_code) {
            const c = list.find((x) => x.code === initial.cadre_code);
            if (c?.salary_grade) setSalaryGrade(c.salary_grade);
          }
        })
      : Promise.resolve();
    Promise.all([p1, p2, p3]).finally(() => setLoading(false));
  }, [category]); // eslint-disable-line react-hooks/exhaustive-deps

  // For NACTVET: reload cadres when institution's nactvet_category is known
  useEffect(() => {
    if (!isNactvet) return;
    if (!nactvetCategory) { setCadres([]); return; }
    getCadres(category, undefined, true, nactvetCategory).then(setCadres);
  }, [nactvetCategory]); // eslint-disable-line react-hooks/exhaustive-deps

  function handleInstitutionChange(code: string) {
    const inst = institutions.find((i) => i.code === code);
    setInstitutionCode(code);
    setInstitutionName(inst?.name || '');
    setInstErr(null);
    if (isNactvet) {
      setNactvetCadreCode('');
      setSalaryGrade('');
    }
  }

  function handleNactvetCadreChange(code: string) {
    setNactvetCadreCode(code);
    setCadreErr(null);
    const c = cadres.find((x) => x.code === code);
    setSalaryGrade(c?.salary_grade || '');
  }

  function submit(ev: React.FormEvent) {
    ev.preventDefault();
    let err = false;
    if (!institutionName.trim()) { setInstErr('Tafadhali chagua taasisi'); err = true; }
    else setInstErr(null);
    if (isNactvet && cadres.length > 0 && !nactvetCadreCode) {
      setCadreErr('Tafadhali chagua cheo'); err = true;
    } else setCadreErr(null);
    if (err) return;

    const result: any = {
      institution_name: institutionName.trim(),
      institution_code: institutionCode,
    };
    if (salaryGrade) result.salary_grade = salaryGrade;
    if (fani.trim() || faniCode) result.fani = fani.trim() || faniCode;
    if (faniCode) result.fani_code = faniCode;

    if (isNactvet) {
      result.cadre_code = nactvetCadreCode;
      const c = cadres.find((x) => x.code === nactvetCadreCode);
      result.cheo = c?.display_name || '';
    } else {
      const c = cadres.find((x) => x.code === initial.cadre_code);
      result.cheo = c?.display_name || initial.cheo || '';
    }
    onNext(result);
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-2 text-brand-grey-400">
        <Loader2 size={24} className="animate-spin" />
        <span className="text-sm">{t('msg.loading')}</span>
      </div>
    );
  }

  const instLabel =
    category === 'tcu'    ? 'Chuo Kikuu' :
    category === 'veta'   ? 'Chuo cha VETA' :
    'Taasisi (NACTVET / TTC / Hospitali ya Mafunzo)';

  const inheritedCadre = !isNactvet ? cadres.find((c) => c.code === initial.cadre_code) : undefined;

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div>
        <StepTitle t={t} kind="cadre" data={initial} />
        <p className="text-sm text-brand-grey-500">Jaza maelezo ya taasisi na cheo chako.</p>
      </div>

      {/* Institution selector */}
      <div>
        <label className="label">{instLabel}</label>
        <select
          className={`input ${instErr ? 'is-error' : ''}`}
          value={institutionCode}
          onChange={(e) => handleInstitutionChange(e.target.value)}
        >
          <option value="">-- Chagua Taasisi --</option>
          {institutions.map((inst) => (
            <option key={inst.code} value={inst.code}>{inst.name}</option>
          ))}
        </select>
        <InlineError message={instErr} />
      </div>

      {/* NACTVET: cheo selector filtered by institution's nactvet_category */}
      {isNactvet && institutionCode && (
        nactvetCategory ? (
          cadres.length > 0 ? (
            <div>
              <label className="label">Cheo / Hadhi ya Kazi</label>
              <select
                className={`input ${cadreErr ? 'is-error' : ''}`}
                value={nactvetCadreCode}
                onChange={(e) => handleNactvetCadreChange(e.target.value)}
              >
                <option value="">-- Chagua Cheo --</option>
                {cadres.map((c) => (
                  <option key={c.code} value={c.code}>{c.display_name}</option>
                ))}
              </select>
              <InlineError message={cadreErr} />
            </div>
          ) : (
            <p className="text-xs text-amber-600 py-1">Makada ya kategoria hii bado hayajawekwa.</p>
          )
        ) : (
          <p className="text-xs text-amber-600 py-1">Taasisi hii haina kategoria (admin aongeze).</p>
        )
      )}

      {/* TCU/VETA: show cadre inherited from Step2Cadre (read-only) */}
      {!isNactvet && inheritedCadre && (
        <div>
          <label className="label">Cheo / Hadhi ya Kazi</label>
          <input type="text" className="input bg-brand-grey-50 dark:bg-brand-grey-800" value={inheritedCadre.display_name} readOnly />
        </div>
      )}

      {/* Salary grade (auto-filled from cheo) */}
      {salaryGrade && (
        <div>
          <label className="label">Ngazi ya Mshahara</label>
          <input type="text" className="input bg-brand-grey-50 dark:bg-brand-grey-800" value={salaryGrade} readOnly />
          <p className="text-xs text-brand-grey-400 mt-1">Inajazwa kiotomatiki kutoka kwa cheo.</p>
        </div>
      )}

      {/* VETA: grouped trade selector */}
      {category === 'veta' && vetaTrades.length > 0 && (
        <div>
          <label className="label">
            Fani / Utaalamu{' '}
            <span className="text-brand-grey-400 font-normal text-xs">(hiari)</span>
          </label>
          <select
            className="input"
            value={faniCode}
            onChange={(e) => {
              const trade = vetaTrades.find((tr) => tr.code === e.target.value);
              setFaniCode(e.target.value);
              setFani(trade?.name || '');
            }}
          >
            <option value="">-- Chagua Fani --</option>
            {vetaTrades.map((trade) => (
              <option key={trade.code} value={trade.code}>{trade.name}</option>
            ))}
          </select>
        </div>
      )}

      {/* TCU/NACTVET: free-text fani */}
      {category !== 'veta' && (
        <div>
          <label className="label">
            Fani / Utaalamu{' '}
            <span className="text-brand-grey-400 font-normal text-xs">(hiari)</span>
          </label>
          <input
            type="text"
            className="input"
            placeholder={
              category === 'tcu'
                ? 'Mfano: Uhandisi wa Kompyuta, Hesabu, Lugha'
                : 'Mfano: Fizikia, Hisabati, Sayansi ya Mazingira'
            }
            value={fani}
            onChange={(e) => setFani(e.target.value)}
            maxLength={80}
          />
        </div>
      )}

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
