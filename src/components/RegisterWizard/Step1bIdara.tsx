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

function deptDefaultIcon(code: string): string {
  if (code === 'health') return '🏥';
  if (code === 'education') return '📚';
  if (code === 'tcu') return '🎓';
  if (code === 'nactvet') return '🏫';
  if (code === 'veta') return '🔧';
  if (code === 'utawala') return '🏛';
  if (code === 'kilimo') return '🌾';
  return '📋';
}

export default function Step1bIdara({ initial, onBack, onNext }: Props) {
  const t = useT();
  const [category, setCategory] = useState<string>(initial.category || '');
  const [error, setError] = useState<string | null>(null);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);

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
        const active = list.filter((d) => d.status !== 'disabled');
        setDepartments(active);
        if (initial.category && active.some((d) => d.code === initial.category)) {
          setCategory(initial.category);
        } else {
          setCategory('');
        }
      })
      .catch(() => setError('Imeshindikana kupata idara'))
      .finally(() => setLoading(false));
  }, [dv, tick]); // eslint-disable-line react-hooks/exhaustive-deps

  function submit(ev: React.FormEvent) {
    ev.preventDefault();
    if (!category) { setCategoryError('Tafadhali chagua idara yako'); return; }
    onNext({ category });
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div>
        <StepTitle t={t} kind="department" data={initial} />
        <p className="text-sm text-brand-grey-500">
          Unafanya kazi katika idara gani?
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-8 text-brand-grey-400">
          <Loader2 size={20} className="animate-spin mr-2" />
          <span className="text-sm">Inapakia...</span>
        </div>
      ) : (
        <div className="space-y-2">
          {departments.map((d) => {
            const selected = category === d.code;
            const icon = d.icon || deptDefaultIcon(d.code);
            return (
              <button
                key={d.code}
                type="button"
                onClick={() => { setCategory(d.code); setCategoryError(null); }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border-2 text-left transition-all ${
                  selected
                    ? 'border-brand-blue bg-blue-50 dark:bg-brand-blue-900/20'
                    : 'border-brand-grey-200 dark:border-brand-grey-700 hover:border-brand-blue/40 bg-white dark:bg-brand-grey-900'
                }`}
              >
                <span className="text-xl leading-none flex-shrink-0 w-7 text-center">{icon}</span>
                <span className={`flex-1 text-sm font-semibold ${selected ? 'text-brand-blue' : 'text-brand-grey-800 dark:text-brand-grey-100'}`}>
                  {d.name}
                </span>
                <span className={`w-4 h-4 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-all ${
                  selected
                    ? 'border-brand-blue bg-brand-blue'
                    : 'border-brand-grey-300 dark:border-brand-grey-600'
                }`}>
                  {selected && (
                    <span className="w-1.5 h-1.5 rounded-full bg-white" />
                  )}
                </span>
              </button>
            );
          })}
          <InlineError message={categoryError} />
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
