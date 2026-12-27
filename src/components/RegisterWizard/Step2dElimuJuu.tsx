'use client';

import { useEffect, useState } from 'react';
import {
  getCadres,
  getVetaTrades,
  type Cadre,
  type VetaTrade,
} from '@/lib/api';
import {
  TCU, NACTVET, VETA,
  getInstByMkoa, MIKOA_TCU, MIKOA_NACTVET, MIKOA_VETA,
  type Inst,
} from '@/data/institutions';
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

  const [cadres, setCadres] = useState<Cadre[]>([]);
  const [vetaTrades, setVetaTrades] = useState<VetaTrade[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedMkoa, setSelectedMkoa] = useState<string>(initial.institution_mkoa || '');
  const [institutionCode, setInstitutionCode] = useState<string>(initial.institution_code || '');
  const [institutionName, setInstitutionName] = useState<string>(initial.institution_name || '');
  const [kingineText, setKingineText] = useState<string>(
    initial.institution_code === 'KINGINE' ? (initial.institution_name || '') : ''
  );
  const [nactvetCadreCode, setNactvetCadreCode] = useState<string>(
    isNactvet ? (initial.nactvet_cadre_code || initial.cadre_code || '') : ''
  );
  const [salaryGrade, setSalaryGrade] = useState<string>(initial.salary_grade || '');
  const [fani, setFani] = useState<string>(initial.fani || '');
  const [faniCode, setFaniCode] = useState<string>(initial.fani_code || '');

  const [instErr, setInstErr] = useState<string | null>(null);
  const [cadreErr, setCadreErr] = useState<string | null>(null);

  // Static institution list derived from category
  const instList: Inst[] = category === 'tcu' ? TCU : category === 'nactvet' ? NACTVET : category === 'veta' ? VETA : [];
  const mikoa: string[] = category === 'tcu' ? MIKOA_TCU : category === 'nactvet' ? MIKOA_NACTVET : category === 'veta' ? MIKOA_VETA : [];
  const filteredInsts: Inst[] = selectedMkoa ? getInstByMkoa(instList, selectedMkoa) : [];

  // Load cadres and veta trades (institutions come from static data, not API)
  useEffect(() => {
    if (!category) { setLoading(false); return; }
    setLoading(true);
    const p1 = category === 'veta' ? getVetaTrades(true).then(setVetaTrades) : Promise.resolve();
    const p2 = !isNactvet
      ? getCadres(category, undefined, true).then((list) => {
          setCadres(list);
          if (initial.cadre_code) {
            const c = list.find((x) => x.code === initial.cadre_code);
            if (c?.salary_grade) setSalaryGrade(c.salary_grade);
          }
        })
      : Promise.resolve();
    Promise.all([p1, p2]).finally(() => setLoading(false));
  }, [category]); // eslint-disable-line react-hooks/exhaustive-deps

  // For NACTVET: load all cadres when an institution is selected
  useEffect(() => {
    if (!isNactvet) return;
    if (!institutionCode || institutionCode === 'KINGINE') { setCadres([]); return; }
    getCadres(category, undefined, true).then(setCadres);
  }, [institutionCode]); // eslint-disable-line react-hooks/exhaustive-deps

  function handleMkoaChange(mkoa: string) {
    setSelectedMkoa(mkoa);
    setInstitutionCode('');
    setInstitutionName('');
    setKingineText('');
    setInstErr(null);
    if (isNactvet) { setNactvetCadreCode(''); setSalaryGrade(''); }
  }

  function handleInstitutionChange(code: string) {
    setInstitutionCode(code);
    if (code === 'KINGINE') {
      setInstitutionName('');
      setKingineText('');
    } else {
      const inst = filteredInsts.find((i) => i.code === code);
      setInstitutionName(inst?.name || '');
      setKingineText('');
    }
    setInstErr(null);
    if (isNactvet) { setNactvetCadreCode(''); setSalaryGrade(''); }
  }

  function handleNactvetCadreChange(code: string) {
    setNactvetCadreCode(code);
    setCadreErr(null);
    const c = cadres.find((x) => x.code === code);
    setSalaryGrade(c?.salary_grade || '');
  }

  function submit(ev: React.FormEvent) {
    ev.preventDefault();
    const finalName = institutionCode === 'KINGINE' ? kingineText.trim() : institutionName.trim();
    let err = false;
    if (!finalName) { setInstErr('Tafadhali chagua au andika jina la taasisi'); err = true; }
    else setInstErr(null);
    if (isNactvet && cadres.length > 0 && !nactvetCadreCode) {
      setCadreErr('Tafadhali chagua cheo'); err = true;
    } else setCadreErr(null);
    if (err) return;

    const result: any = {
      institution_name: finalName,
      institution_code: institutionCode,
      institution_mkoa: selectedMkoa,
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
    category === 'tcu'  ? 'Chuo Kikuu' :
    category === 'veta' ? 'Chuo cha VETA' :
    'Taasisi (NACTVET / TTC / Hospitali ya Mafunzo)';

  const inheritedCadre = !isNactvet ? cadres.find((c) => c.code === initial.cadre_code) : undefined;

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div>
        <StepTitle t={t} kind="cadre" data={initial} />
        <p className="text-sm text-brand-grey-500">Jaza maelezo ya taasisi na cheo chako.</p>
      </div>

      {/* Mkoa selector */}
      <div>
        <label className="label">Mkoa wa Taasisi</label>
        <select
          className="input"
          value={selectedMkoa}
          onChange={(e) => handleMkoaChange(e.target.value)}
        >
          <option value="">-- Chagua Mkoa --</option>
          {mikoa.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
      </div>

      {/* Institution selector — shown after mkoa is picked */}
      {selectedMkoa && (
        <div>
          <label className="label">{instLabel}</label>
          <select
            className={`input ${instErr ? 'is-error' : ''}`}
            value={institutionCode}
            onChange={(e) => handleInstitutionChange(e.target.value)}
          >
            <option value="">-- Chagua Taasisi --</option>
            {filteredInsts.map((inst) => (
              <option key={inst.code} value={inst.code}>{inst.name}</option>
            ))}
            <option value="KINGINE">Kingine (andika jina la chuo)</option>
          </select>
          <InlineError message={institutionCode !== 'KINGINE' ? instErr : null} />
        </div>
      )}

      {/* Free-text input when "Kingine" is selected */}
      {institutionCode === 'KINGINE' && (
        <div>
          <label className="label">Jina la Taasisi</label>
          <input
            type="text"
            className={`input ${instErr ? 'is-error' : ''}`}
            placeholder="Andika jina la chuo chako"
            value={kingineText}
            onChange={(e) => { setKingineText(e.target.value); setInstErr(null); }}
            maxLength={120}
          />
          <InlineError message={instErr} />
        </div>
      )}

      {/* NACTVET: cheo selector */}
      {isNactvet && institutionCode && institutionCode !== 'KINGINE' && (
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
          <p className="text-xs text-amber-600 py-1">Makada ya taasisi hii bado hayajawekwa.</p>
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
