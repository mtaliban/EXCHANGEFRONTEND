'use client';

import { useState } from 'react';
import Image from 'next/image';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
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

const ELIMU_JUU = ['tcu', 'nactvet', 'veta'];
const TOTAL_STEPS = 6;

const STEP_LABELS = [
  'Utambulisho',
  'Idara',
  'Kada',
  'Elimu / Ngazi',
  'Kituo',
  'Lengo',
];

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
  const stepLabels = [...STEP_LABELS];
  if (isElimuJuu) stepLabels[3] = 'Taasisi / Cheo';

  return (
    <div>
      {error && (
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, background: '#fff5f5', border: '1px solid #fed7d7', color: '#c53030', fontSize: 13, borderRadius: 4, padding: '12px 14px', marginBottom: 14 }}>
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <span style={{ fontWeight: 500 }}>{error}</span>
        </div>
      )}

      {/* ═══ DESKTOP: flex row (sidebar + form) ═══ */}
      <div className="hidden md:flex gap-0" style={{ background: '#fff', borderRadius: 6, boxShadow: '0 1px 4px rgba(0,0,0,.07)', overflow: 'hidden' }}>
        {/* Left sidebar — step list */}
        <div style={{ width: 230, flexShrink: 0, background: '#fff', borderRight: '1px solid #e2e8f0', padding: 12, minHeight: 500 }}>
          {/* Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, paddingBottom: 12, borderBottom: '1px solid #e2e8f0' }}>
            <Image src="/logo.png" alt="Logo" width={36} height={36} style={{ borderRadius: '50%', border: '1px solid #e2e8f0' }} />
            <span style={{ fontSize: 11, fontWeight: 700, color: '#4a5568', textTransform: 'uppercase', letterSpacing: '.5px' }}>HATUA ZA USAJILI</span>
          </div>

          {/* Step list */}
          <nav>
            {stepLabels.map((label, i) => {
              const n = i + 1;
              const isDone = n < step;
              const isActive = n === step;
              return (
                <div
                  key={n}
                  style={{
                    display: 'flex', gap: 12, alignItems: 'center', padding: '10px 12px', borderRadius: 4,
                    color: isActive ? '#0d4a8b' : '#2d3748',
                    fontWeight: isActive ? 700 : 400,
                    background: isActive ? '#eef3fa' : 'transparent',
                    fontSize: 13.5,
                  }}
                >
                  <span style={{
                    width: 28, height: 28, border: `${isActive ? 2 : 1.5}px solid ${isDone ? '#0d4a8b' : isActive ? '#0d4a8b' : '#4a5568'}`,
                    color: isDone ? '#0d4a8b' : isActive ? '#0d4a8b' : '#2d3748',
                    borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 12.5, fontWeight: 700, flexShrink: 0, background: '#fff',
                  }}>
                    {isDone ? '✓' : n}
                  </span>
                  {label}
                </div>
              );
            })}
          </nav>
        </div>

        {/* Form content */}
        <div style={{ flex: 1, padding: '20px 24px' }}>
          <WizardSteps
            step={step} data={data} isElimuJuu={isElimuJuu} submitting={submitting}
            onNext={next} onBack={back} onSubmit={submit}
          />
        </div>
      </div>

      {/* ═══ MOBILE: card with horizontal step indicator ═══ */}
      <div className="md:hidden" style={{ background: '#fff', borderRadius: 6, boxShadow: '0 1px 4px rgba(0,0,0,.07)', padding: '16px 14px' }}>
        {/* Horizontal step indicator */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', margin: '0 -6px 14px' }}>
          {stepLabels.map((label, i) => {
            const n = i + 1;
            const isDone = n < step;
            const isActive = n === step;
            return (
              <div key={n} style={{ textAlign: 'center', fontSize: 10, color: isActive ? '#0d4a8b' : isDone ? '#0d4a8b' : '#a0aec0', flex: 1, fontWeight: isActive ? 700 : 400 }}>
                <div style={{
                  display: 'flex', width: 26, height: 26, margin: '0 auto 4px',
                  border: `${isActive ? 2 : 1.5}px solid ${isActive || isDone ? '#0d4a8b' : '#cbd5e0'}`,
                  borderRadius: 4, alignItems: 'center', justifyContent: 'center',
                  fontSize: 12, color: isActive || isDone ? '#0d4a8b' : '#a0aec0', fontWeight: 700,
                }}>
                  {isDone ? '✓' : n}
                </div>
                {label}
              </div>
            );
          })}
        </div>

        <WizardSteps
          step={step} data={data} isElimuJuu={isElimuJuu} submitting={submitting}
          onNext={next} onBack={back} onSubmit={submit}
        />
      </div>
    </div>
  );
}

function WizardSteps({ step, data, isElimuJuu, submitting, onNext, onBack, onSubmit }: {
  step: number;
  data: WizardData;
  isElimuJuu: boolean;
  submitting: boolean;
  onNext: (d: any) => void;
  onBack: () => void;
  onSubmit: (d: any) => Promise<void>;
}) {
  if (step === 1) return <Step1Identity initial={data} onNext={onNext} />;
  if (step === 2) return <Step1bIdara initial={data} onBack={onBack} onNext={onNext} />;
  if (step === 3) return <Step2Cadre initial={data} onBack={onBack} onNext={onNext} />;
  if (step === 4) return isElimuJuu
    ? <Step2dElimuJuu initial={data} onBack={onBack} onNext={onNext} />
    : <Step2eNgazi initial={data} onBack={onBack} onNext={onNext} />;
  if (step === 5) return <Step3Station initial={data} onBack={onBack} onNext={onNext} />;
  if (step === 6) return <Step4Destinations initial={data} onBack={onBack} onSubmit={onSubmit} submitting={submitting} />;
  return null;
}
