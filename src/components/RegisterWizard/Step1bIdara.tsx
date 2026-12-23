'use client';

import { useEffect, useState } from 'react';
import { getDepartments, type Department } from '@/lib/api';
import { useDataVersion } from '@/lib/useDataVersion';
import { useT } from '@/lib/i18n';
import StepTitle from './StepTitle';
import InlineError from './InlineError';
import { AlertCircle, Loader2 } from 'lucide-react';

interface Props {
  initial: any;
  onBack: () => void;
  onNext: (data: any) => void;
}

const ELIMU_JUU_CODES = ['tcu', 'nactvet', 'veta'];

const ELIMU_SUB_TYPES = [
  { value: 'primary',    label: 'Elimu ya Msingi',    icon: '📗', desc: 'Shule za msingi' },
  { value: 'secondary',  label: 'Elimu ya Sekondari',  icon: '📘', desc: 'Shule za sekondari' },
  { value: 'lab_tech',   label: 'Lab Tech (Shule)',    icon: '🔬', desc: 'Maabara — shule ya sekondari' },
  { value: 'elimu_juu',  label: 'Elimu ya Juu',        icon: '🎓', desc: 'Chuo Kikuu, NACTVET, VETA' },
];

const ELIMU_JUU_TYPES = [
  { value: 'tcu',     label: 'Chuo Kikuu (TCU)',    icon: '🎓', desc: 'Chuo kilichosajiliwa na TCU' },
  { value: 'nactvet', label: 'Chuo (NACTVET)',       icon: '🏫', desc: 'TTC, Vyuo vya NACTVET' },
  { value: 'veta',    label: 'VETA',                 icon: '🔧', desc: 'Mafunzo ya ufundi stadi' },
];

const AFYA_SECTORS = [
  { value: 'tamisemi',    label: 'TAMISEMI',         icon: '🏥', desc: 'Vituo vya Halmashauri' },
  { value: 'wizara_afya', label: 'Wizara ya Afya',   icon: '⚕️', desc: 'Hospitali za Rufaa na Kitaifa' },
];

function deptDefaultIcon(code: string): string {
  if (code === 'health')             return '🏥';
  if (code === 'education')          return '📚';
  if (code === 'kilimo')             return '🌾';
  if (code === 'watumishi_wa_umma')  return '🏛';
  return '📋';
}

function OptionBtn({ icon, label, desc, selected, onClick }: {
  icon: string; label: string; desc?: string; selected: boolean; onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border-2 text-left transition-all ${
        selected
          ? 'border-brand-blue bg-blue-50 dark:bg-brand-blue-900/20'
          : 'border-brand-grey-200 dark:border-brand-grey-700 hover:border-brand-blue/40 bg-white dark:bg-brand-grey-900'
      }`}
    >
      <span className="text-xl leading-none flex-shrink-0 w-7 text-center">{icon}</span>
      <span className="flex-1 min-w-0">
        <span className={`block text-sm font-semibold ${selected ? 'text-brand-blue' : 'text-brand-grey-800 dark:text-brand-grey-100'}`}>
          {label}
        </span>
        {desc && (
          <span className="block text-[11px] text-brand-grey-400 dark:text-brand-grey-500 mt-0.5">{desc}</span>
        )}
      </span>
      <span className={`w-4 h-4 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-all ${
        selected ? 'border-brand-blue bg-brand-blue' : 'border-brand-grey-300 dark:border-brand-grey-600'
      }`}>
        {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
      </span>
    </button>
  );
}

export default function Step1bIdara({ initial, onBack, onNext }: Props) {
  const t = useT();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [selectedDept, setSelectedDept]       = useState<string>('');
  const [selectedEduSub, setSelectedEduSub]   = useState<string>('');
  const [selectedJuuType, setSelectedJuuType] = useState<string>('');
  const [selectedSector, setSelectedSector]   = useState<string>('');

  const [deptError, setDeptError]     = useState<string | null>(null);
  const [subError, setSubError]       = useState<string | null>(null);
  const [juuError, setJuuError]       = useState<string | null>(null);
  const [sectorError, setSectorError] = useState<string | null>(null);

  const dv = useDataVersion();
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const onFocus = () => setTick((t) => t + 1);
    window.addEventListener('focus', onFocus);
    return () => { window.removeEventListener('focus', onFocus); };
  }, []);

  useEffect(() => {
    setLoading(true);
    getDepartments(true)
      .then((list) => {
        const active = list.filter((d) => d.status !== 'disabled' && !ELIMU_JUU_CODES.includes(d.code));
        setDepartments(active);
      })
      .catch(() => setFetchError('Imeshindikana kupata idara'))
      .finally(() => setLoading(false));
  }, [dv, tick]); // eslint-disable-line react-hooks/exhaustive-deps

  // Rejesha hali ya awali wakati mtumiaji anarudi (Back)
  useEffect(() => {
    const cat = initial.category || '';
    if (!cat) return;
    if (ELIMU_JUU_CODES.includes(cat)) {
      setSelectedDept('education');
      setSelectedEduSub('elimu_juu');
      setSelectedJuuType(cat);
    } else if (cat === 'education') {
      setSelectedDept('education');
      setSelectedEduSub(initial.edu_sub_type || '');
    } else if (cat === 'health') {
      setSelectedDept('health');
      setSelectedSector(initial.employment_sector || '');
    } else {
      setSelectedDept(cat);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function selectDept(code: string) {
    setSelectedDept(code);
    setSelectedEduSub('');
    setSelectedJuuType('');
    setSelectedSector('');
    setDeptError(null); setSubError(null); setJuuError(null); setSectorError(null);
  }

  function submit(ev: React.FormEvent) {
    ev.preventDefault();

    if (!selectedDept) { setDeptError('Tafadhali chagua idara yako'); return; }

    if (selectedDept === 'education') {
      if (!selectedEduSub) { setSubError('Chagua aina ya elimu'); return; }
      if (selectedEduSub === 'elimu_juu') {
        if (!selectedJuuType) { setJuuError('Chagua aina ya chuo'); return; }
        onNext({ category: selectedJuuType, edu_sub_type: 'elimu_juu' });
        return;
      }
      onNext({ category: 'education', edu_sub_type: selectedEduSub });
      return;
    }

    if (selectedDept === 'health') {
      if (!selectedSector) { setSectorError('Chagua sekta yako ya kazi'); return; }
      onNext({ category: 'health', employment_sector: selectedSector });
      return;
    }

    onNext({ category: selectedDept });
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div>
        <StepTitle t={t} kind="department" data={initial} />
        <p className="text-sm text-brand-grey-500">Unafanya kazi katika idara gani?</p>
      </div>

      {/* Orodha ya idara kuu 4 */}
      {loading ? (
        <div className="flex items-center justify-center py-8 text-brand-grey-400">
          <Loader2 size={20} className="animate-spin mr-2" />
          <span className="text-sm">Inapakia...</span>
        </div>
      ) : (
        <div className="space-y-2">
          {departments.map((d) => (
            <OptionBtn
              key={d.code}
              icon={d.icon || deptDefaultIcon(d.code)}
              label={d.name}
              selected={selectedDept === d.code}
              onClick={() => selectDept(d.code)}
            />
          ))}
          <InlineError message={deptError} />
        </div>
      )}

      {/* Sub-types za Elimu */}
      {selectedDept === 'education' && (
        <div className="space-y-2 pl-3 border-l-2 border-brand-blue-200 dark:border-brand-blue-800">
          <p className="text-xs font-bold text-brand-grey-500 uppercase tracking-wider">Aina ya Elimu</p>
          {ELIMU_SUB_TYPES.map((s) => (
            <OptionBtn
              key={s.value}
              icon={s.icon}
              label={s.label}
              desc={s.desc}
              selected={selectedEduSub === s.value}
              onClick={() => {
                setSelectedEduSub(s.value);
                setSelectedJuuType('');
                setSubError(null);
                setJuuError(null);
              }}
            />
          ))}
          <InlineError message={subError} />
        </div>
      )}

      {/* Sub-types za Elimu ya Juu (TCU/NACTVET/VETA) */}
      {selectedDept === 'education' && selectedEduSub === 'elimu_juu' && (
        <div className="space-y-2 pl-3 ml-3 border-l-2 border-brand-blue-400 dark:border-brand-blue-600">
          <p className="text-xs font-bold text-brand-grey-500 uppercase tracking-wider">Aina ya Chuo</p>
          {ELIMU_JUU_TYPES.map((s) => (
            <OptionBtn
              key={s.value}
              icon={s.icon}
              label={s.label}
              desc={s.desc}
              selected={selectedJuuType === s.value}
              onClick={() => { setSelectedJuuType(s.value); setJuuError(null); }}
            />
          ))}
          <InlineError message={juuError} />
        </div>
      )}

      {/* Sekta ya Afya (TAMISEMI / Wizara ya Afya) */}
      {selectedDept === 'health' && (
        <div className="space-y-2 pl-3 border-l-2 border-brand-blue-200 dark:border-brand-blue-800">
          <p className="text-xs font-bold text-brand-grey-500 uppercase tracking-wider">Sekta ya Afya</p>
          {AFYA_SECTORS.map((s) => (
            <OptionBtn
              key={s.value}
              icon={s.icon}
              label={s.label}
              desc={s.desc}
              selected={selectedSector === s.value}
              onClick={() => { setSelectedSector(s.value); setSectorError(null); }}
            />
          ))}
          <InlineError message={sectorError} />
        </div>
      )}

      {fetchError && (
        <div className="flex items-start gap-2 bg-brand-red-50 border border-brand-red-100 text-brand-red text-sm rounded-xl p-3">
          <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
          <span className="font-medium">{fetchError}</span>
        </div>
      )}

      <div className="flex flex-col-reverse sm:flex-row justify-between gap-2 pt-3">
        <button type="button" onClick={onBack} className="btn-outline flex-1 sm:flex-none">{t('wizard.back')}</button>
        <button type="submit" className="btn-primary flex-1 sm:flex-none">{t('wizard.next')}</button>
      </div>
    </form>
  );
}
