'use client';

import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import Step1Identity from './Step1Identity';
import Step1bIdara from './Step1bIdara';
import Step2Cadre from './Step2Cadre';
import Step2dElimuJuu from './Step2dElimuJuu';
import Step2eNgazi from './Step2eNgazi';
import Step3Station from './Step3Station';
import Step4Destinations from './Step4Destinations';
import type { RegisterPayload } from '@/lib/api';
import { register, extractErrorMessage } from '@/lib/api';
import { useT } from '@/lib/i18n';

type WizardData = Partial<RegisterPayload> & { subjects: string[]; edu_sub_type?: string };

// Elimu ya Juu (TCU/NACTVET/VETA) — ngazi tofauti (Step2dElimuJuu)
const ELIMU_JUU = ['tcu', 'nactvet', 'veta'];

// Hatua zote ni 6:
//   1 = Utambulisho  2 = Idara  3 = Kada  4 = Ngazi  5 = Kituo  6 = Lengo
const TOTAL_STEPS = 6;

interface Props {
  onComplete: (data?: any) => void;
}

export default function RegisterWizard({ onComplete }: Props) {
  const t = useT();
  const [step, setStep] = useState(1);
  const [data, setData] = useState<WizardData>({ subjects: [], desired_destinations: [] });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function next(partial: Partial<WizardData>) {
    setData((d) => ({ ...d, ...partial }));
    setError(null);
    setStep((s) => s + 1);
  }

  function back() {
    setError(null);
    setStep((s) => Math.max(1, s - 1));
  }

  async function submit(finalPartial: Partial<WizardData>) {
    const merged = { ...data, ...finalPartial };
    // edu_sub_type ni field ya UI tu — isiende kwa backend
    const { edu_sub_type: _eduSub, ...payload } = merged; // eslint-disable-line
    setSubmitting(true);
    setError(null);
    try {
      const res = await register(payload as RegisterPayload);
      onComplete({ ...merged, access_token: res.access_token, user_id: res.user_id });
    } catch (err: any) {
      setError(extractErrorMessage(err, t('wizard.submit_error')));
    } finally {
      setSubmitting(false);
    }
  }

  const isElimuJuu = ELIMU_JUU.includes(data.category || '');
  const progress = Math.round((step / TOTAL_STEPS) * 100);

  return (
    <div>
      {error && (
        <div className="flex items-start gap-2.5 bg-brand-red-50 border border-brand-red-100 text-brand-red text-sm rounded-xl p-3.5 mb-4">
          <AlertCircle size={18} className="flex-shrink-0 mt-0.5" />
          <span className="font-medium">{error}</span>
        </div>
      )}

      <div className="card p-4 sm:p-5">
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[12px] text-[#64748b]">
              {t('wizard.step_word')} {step} {t('wizard.of')} {TOTAL_STEPS}
            </span>
            <span className="text-[12px] font-semibold text-[#1e40af]">{progress}%</span>
          </div>
          <div
            className="h-[4px] w-full rounded-full overflow-hidden"
            style={{ backgroundColor: '#e2e8f0' }}
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${progress}%`}
          >
            <div
              className="h-full rounded-full"
              style={{ width: `${progress}%`, backgroundColor: '#1e40af', transition: 'width 0.4s ease' }}
            />
          </div>
        </div>

        {/* Hatua 1: Utambulisho */}
        {step === 1 && <Step1Identity initial={data} onNext={next} />}

        {/* Hatua 2: Idara + Sub-type (elimu/afya inline) */}
        {step === 2 && <Step1bIdara initial={data} onBack={back} onNext={next} />}

        {/* Hatua 3: Kada */}
        {step === 3 && <Step2Cadre initial={data} onBack={back} onNext={next} />}

        {/* Hatua 4: Ngazi — ElimuJuu = taasisi+cheo, wengine = grade+elimu */}
        {step === 4 && (isElimuJuu
          ? <Step2dElimuJuu initial={data} onBack={back} onNext={next} />
          : <Step2eNgazi initial={data} onBack={back} onNext={next} />
        )}

        {/* Hatua 5: Kituo cha sasa */}
        {step === 5 && <Step3Station initial={data} onBack={back} onNext={next} />}

        {/* Hatua 6: Lengo + Miaka ya Kazi → submit */}
        {step === 6 && (
          <Step4Destinations initial={data} onBack={back} onSubmit={submit} submitting={submitting} />
        )}
      </div>
    </div>
  );
}
