'use client';

import { useEffect, useState } from 'react';
import { getCadres, getSubjects, type Cadre, type Subject } from '@/lib/api';
import { useDataVersion } from '@/lib/useDataVersion';
import { useT } from '@/lib/i18n';
import StepTitle from './StepTitle';
import InlineError from './InlineError';
import { AlertCircle, Loader2, BookOpen, Info } from 'lucide-react';

interface Props {
  initial: any;
  onBack: () => void;
  onNext: (data: any) => void;
}

export default function Step2Cadre({ initial, onBack, onNext }: Props) {
  const t = useT();
  const category: string = initial.category || 'health';
  const employmentSector: string | undefined = initial.employment_sector;
  const [cadres, setCadres] = useState<Cadre[]>([]);
  const [cadre_code, setCadreCode] = useState<string>(initial.cadre_code || '');
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(initial.subjects || []);
  const [error, setError] = useState<string | null>(null);
  /* Makosa ya sehemu — ujumbe mmoja mwekundu chini ya kila sehemu. */
  const [cadreError, setCadreError] = useState<string | null>(null);
  const [subjectsError, setSubjectsError] = useState<string | null>(null);
  const [loadingCadres, setLoadingCadres] = useState(true);
  const [loadingSubjects, setLoadingSubjects] = useState(false);

  const dv = useDataVersion();
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const onFocus = () => setTick((t) => t + 1);
    window.addEventListener('focus', onFocus);
    return () => { window.removeEventListener('focus', onFocus); };
  }, []);
  const forceRefresh = dv + tick;

  // Load cadres — first time kutoka DB, kisha kutoka cache. Fallback ni hardcoded.
  useEffect(() => {
    if (!category) { setCadres([]); setLoadingCadres(false); return; }
    setLoadingCadres(true);
    // bypass cache — kada mpya iliyoongezwa na admin (Data) ionekane PAPO HAPO
    getCadres(category, employmentSector, true)
      .then(setCadres)
      .catch(() => setError(t('step2.err_load_cadres')))
      .finally(() => setLoadingCadres(false));
  }, [category, employmentSector, forceRefresh]); // eslint-disable-line react-hooks/exhaustive-deps

  const currentCadre = cadres.find((c) => c.code === cadre_code);
  const needsSubjects = currentCadre?.requires_subjects;
  // Msingi/Special/Lab hawana masomo — tu kwa requires_subjects=true (Sekondari)
  const subjectLevel: 'Primary' | 'Secondary' | undefined =
    needsSubjects ? (currentCadre?.level === 'Primary' ? 'Primary' : 'Secondary') : undefined;
  const showSubjects = !!currentCadre && !!needsSubjects;

  useEffect(() => {
    if (showSubjects && subjectLevel) {
      // Only show loading spinner on FIRST load, not on silent background refresh
      if (!subjects.length) setLoadingSubjects(true);
      getSubjects(subjectLevel, true)
        .then((list) => {
          setSubjects(list);
          const codes = new Set(list.map((s) => s.code));
          setSelectedSubjects((prev) => prev.filter((c) => codes.has(c)));
        })
        .catch(() => setError(t('step2.err_load_subjects')))
        .finally(() => setLoadingSubjects(false));
    } else if (!showSubjects) {
      setSubjects([]);
    }
  }, [showSubjects, subjectLevel, forceRefresh]); // eslint-disable-line react-hooks/exhaustive-deps

  function toggleSubject(code: string) {
    const next = selectedSubjects.includes(code)
      ? selectedSubjects.filter((c) => c !== code)
      // Masomo 2 pekee
      : selectedSubjects.length >= 2
        ? selectedSubjects
        : [...selectedSubjects, code];
    setSelectedSubjects(next);
    // Kosa linaondolewa mara uhakiki unapopita (masomo 2)
    if (next.length >= 2) { setSubjectsError(null); setError(null); }
  }

  function submit(ev: React.FormEvent) {
    ev.preventDefault();
    // Idara isiyo na kada bado (k.m. Mifugo/Kilimo mpaka admin aweke kada):
    // mtumiaji anaendelea BILA kada — matching itampatanisha na wenzake wote wa
    // idara hiyo. Akiwa na kada, lazima achague (na masomo 2 kama required).
    const cadreErr = cadres.length && !cadre_code ? 'Tafadhali jaza kada yako' : null;
    const subjectsErr = showSubjects && selectedSubjects.length < 2 ? 'Tafadhali chagua masomo 2' : null;
    setCadreError(cadreErr);
    setSubjectsError(subjectsErr);
    if (cadreErr || subjectsErr) return;
    onNext({ category, cadre_code: cadres.length ? cadre_code : '', subjects: selectedSubjects });
  }

  // Idara haina kada bado — mtumiaji anaendelea BILA kada (badge ya maelezo
  // tuonyeshwa). Aweze kusajiliwa na kupatana na wenzake wa idara hiyo.

  return (
    <form onSubmit={submit} className="space-y-3.5" noValidate>
      <StepTitle t={t} kind="cadre" data={initial} />

      {/* Idara isiyo na kada bado — maelezo tuonyeshwa, mtumiaji anaendelea bila kada */}
      {!loadingCadres && !cadres.length && (
        <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 text-amber-800 text-sm rounded-xl p-3">
          <Info size={16} className="flex-shrink-0 mt-0.5" />
          <span className="font-medium">
            Idara hii haijawekwa kada bado — unaweza kuendelea usajili bila kuichagua.
            Utapatanishwa na wenzako wote wa idara hii.
          </span>
        </div>
      )}

      {cadres.length > 0 && (
      <div>
        <label className="label">{t('step2.cadre')}</label>
        <select
          className={`input ${cadreError ? 'is-error' : ''}`}
          value={cadre_code}
          onChange={(e) => { setCadreCode(e.target.value); setCadreError(null); setSubjectsError(null); setError(null); }}
          required
        >
          <option value="">{t('step2.choose_cadre')}</option>
          {cadres.map((c) => (
            <option key={c.code} value={c.code}>{c.display_name}</option>
          ))}
        </select>
        <InlineError message={cadreError} />
      </div>
      )}          {showSubjects && (
        <div>
          <label className="label flex items-center gap-1.5">
            {t('step2.subject')}
            <span className="text-[10px] font-semibold text-brand-grey-400 normal-case tracking-normal">(lazima somo 2)</span>
          </label>

          {loadingSubjects ? (
            <div className="flex items-center justify-center py-6 text-brand-grey-400">
              <Loader2 size={20} className="animate-spin mr-2" />
              <span className="text-sm">{t('msg.loading')}</span>
            </div>
          ) : (
            <div className="space-y-1">
              <p className="text-xs text-brand-grey-500 mb-2">Chagua somo unalofundisha</p>
              {subjects.map((s) => {
                const checked = selectedSubjects.includes(s.code);
                const disabled = !checked && selectedSubjects.length >= 2;
                return (
                  <label
                    key={s.code}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border transition cursor-pointer ${
                      checked
                        ? 'border-brand-blue bg-brand-blue-50 dark:bg-brand-blue-900/20'
                        : disabled
                          ? 'border-brand-grey-200 dark:border-brand-grey-700 opacity-50 cursor-not-allowed'
                          : 'border-brand-grey-200 dark:border-brand-grey-700 hover:border-brand-blue/50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="w-4 h-4 rounded border-brand-grey-300 text-brand-blue focus:ring-brand-blue"
                      checked={checked}
                      disabled={disabled}
                      onChange={() => toggleSubject(s.code)}
                    />
                    <span className={`text-sm ${checked ? 'font-semibold text-brand-blue' : 'text-brand-grey-700 dark:text-brand-grey-300'}`}>
                      {s.name}
                    </span>
                  </label>
                );
              })}
              {/* Mwongozo wa masomo — bluu, si kijani. Maneno yanafuata idadi. */}
              <div className="flex items-center gap-2 mt-2 text-xs text-[#1e40af]">
                <BookOpen size={12} />
                <span>
                  {selectedSubjects.length === 0
                    ? 'Chagua masomo 2'
                    : `Umechagua ${selectedSubjects.length === 1 ? 'somo 1' : 'masomo 2'}`}
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      <InlineError message={subjectsError} />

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
