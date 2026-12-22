'use client';

import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import Step1Identity from './Step1Identity';
import Step1bIdara from './Step1bIdara';
import Step2Cadre from './Step2Cadre';
import Step2bEmploymentSector from './Step2bEmploymentSector';
import Step2dElimuJuu from './Step2dElimuJuu';
import Step2eNgazi from './Step2eNgazi';
import Step3Station from './Step3Station';
import Step4Destinations from './Step4Destinations';
import type { RegisterPayload } from '@/lib/api';
import { register, extractErrorMessage } from '@/lib/api';
import { useT } from '@/lib/i18n';

type WizardData = Partial<RegisterPayload> & { subjects: string[] };

// Elimu ya Juu: TCU, NACTVET, VETA — zinaongeza hatua ya ngazi+taasisi
const ELIMU_JUU = ['tcu', 'nactvet', 'veta'];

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
    setSubmitting(true);
    setError(null);
    try {
      const res = await register(merged as RegisterPayload);
      onComplete({ ...merged, access_token: res.access_token, user_id: res.user_id });
    } catch (err: any) {
      setError(extractErrorMessage(err, t('wizard.submit_error')));
    } finally {
      setSubmitting(false);
    }
  }

  const isHealth = data.category === 'health';
  const isElimuJuu = ELIMU_JUU.includes(data.category || '');
  // Hatua:
  //   Afya:       identity(1) → idara(2) → wizara(3) → kada(4) → ngazi(5) → kituo(6) → dest(7) = 7
  //   Elimu Juu:  identity(1) → idara(2) → kada(3) → ngazi+taasisi(4) → kituo(5) → dest(6) = 6
  //   Elimu/etc.: identity(1) → idara(2) → kada(3) → ngazi(4) → kituo(5) → dest(6) = 6
  const totalSteps = isHealth ? 7 : 6;
  const progress = Math.round((step / totalSteps) * 100);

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
              {t('wizard.step_word')} {step} {t('wizard.of')} {totalSteps}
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

        {step === 1 && <Step1Identity initial={data} onNext={next} />}
        {step === 2 && <Step1bIdara initial={data} onBack={back} onNext={next} />}

        {/* ── Afya: Wizara → Kada → Ngazi → Kituo → Destinations ── */}
        {isHealth && step === 3 && <Step2bEmploymentSector initial={data} onBack={back} onNext={next} />}
        {isHealth && step === 4 && <Step2Cadre initial={data} onBack={back} onNext={next} />}
        {isHealth && step === 5 && <Step2eNgazi initial={data} onBack={back} onNext={next} />}
        {isHealth && step === 6 && <Step3Station initial={data} onBack={back} onNext={next} />}
        {isHealth && step === 7 && (
          <Step4Destinations initial={data} onBack={back} onSubmit={submit} submitting={submitting} />
        )}

        {/* ── Elimu ya Juu (TCU/NACTVET/VETA): Kada → Ngazi+Taasisi → Kituo → Dest ── */}
        {isElimuJuu && step === 3 && <Step2Cadre initial={data} onBack={back} onNext={next} />}
        {isElimuJuu && step === 4 && <Step2dElimuJuu initial={data} onBack={back} onNext={next} />}
        {isElimuJuu && step === 5 && <Step3Station initial={data} onBack={back} onNext={next} />}
        {isElimuJuu && step === 6 && (
          <Step4Destinations initial={data} onBack={back} onSubmit={submit} submitting={submitting} />
        )}

        {/* ── Elimu ya Msingi/Sekondari, Utawala, Kilimo n.k.: Kada → Ngazi → Kituo → Dest ── */}
        {!isHealth && !isElimuJuu && step === 3 && <Step2Cadre initial={data} onBack={back} onNext={next} />}
        {!isHealth && !isElimuJuu && step === 4 && <Step2eNgazi initial={data} onBack={back} onNext={next} />}
        {!isHealth && !isElimuJuu && step === 5 && <Step3Station initial={data} onBack={back} onNext={next} />}
        {!isHealth && !isElimuJuu && step === 6 && (
          <Step4Destinations initial={data} onBack={back} onSubmit={submit} submitting={submitting} />
        )}
      </div>
    </div>
  );
}
