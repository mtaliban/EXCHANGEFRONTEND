'use client';

import { useState } from 'react';
import { updateMyProfile, setMatchStatus, bustGetCache, getMe } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { CheckCircle2, Loader2, UserCheck, XCircle } from 'lucide-react';

interface ProfileGateModalProps {
  missingFields: string[];
  onDone: () => void;
}

export function ProfileGateModal({ missingFields, onDone }: ProfileGateModalProps) {
  const { setUser } = useAuth();
  const [salaryGrade, setSalaryGrade] = useState('');
  const [yearsOfService, setYearsOfService] = useState('');
  const [educationLevel, setEducationLevel] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const needsSalary = missingFields.includes('salary_grade');
  const needsYears = missingFields.includes('years_of_service');
  const needsEdu = missingFields.includes('education_level');

  const canSubmit =
    (!needsSalary || salaryGrade.trim()) &&
    (!needsYears || yearsOfService) &&
    (!needsEdu || educationLevel);

  async function submit() {
    setSaving(true); setError('');
    try {
      const payload: any = {};
      if (needsSalary && salaryGrade.trim()) payload.salary_grade = salaryGrade.trim();
      if (needsYears && yearsOfService) payload.years_of_service = Number(yearsOfService);
      if (needsEdu && educationLevel) payload.education_level = educationLevel;
      await updateMyProfile(payload);
      const me = await getMe(true);
      setUser(me);
      onDone();
    } catch {
      setError('Imeshindwa kuhifadhi. Jaribu tena.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-5">
        <div className="text-center space-y-1">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-orange-100 mb-2">
            <UserCheck size={24} className="text-orange-500" />
          </div>
          <h2 className="text-lg font-bold text-brand-grey-900">Kamilisha Wasifu Wako</h2>
          <p className="text-sm text-brand-grey-500">
            Taarifa hizi zinahitajika ili uweze kuonekana kwenye orodha ya kubadilishana.
          </p>
        </div>

        <div className="space-y-4">
          {needsSalary && (
            <div>
              <label className="label">Daraja la Mshahara <span className="text-brand-red">*</span></label>
              <input
                type="text"
                className="input"
                value={salaryGrade}
                onChange={(e) => setSalaryGrade(e.target.value)}
                placeholder="k.m. TGHS D, TGS B, PUTS 3"
              />
            </div>
          )}
          {needsYears && (
            <div>
              <label className="label">Miaka ya Kazi <span className="text-brand-red">*</span></label>
              <select className="input" value={yearsOfService} onChange={(e) => setYearsOfService(e.target.value)}>
                <option value="">-- Chagua --</option>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30].map((y) => (
                  <option key={y} value={y}>{y === 30 ? '30+' : `${y}`}</option>
                ))}
              </select>
            </div>
          )}
          {needsEdu && (
            <div>
              <label className="label">Kiwango cha Elimu <span className="text-brand-red">*</span></label>
              <select className="input" value={educationLevel} onChange={(e) => setEducationLevel(e.target.value)}>
                <option value="">-- Chagua --</option>
                <option value="certificate">Cheti</option>
                <option value="diploma">Stashahada</option>
                <option value="degree">Shahada</option>
                <option value="masters">Uzamili</option>
                <option value="phd">Uzamivu (PhD)</option>
              </select>
            </div>
          )}
        </div>

        {error && (
          <div className="flex items-center gap-2 text-sm text-brand-red">
            <XCircle size={14} /> {error}
          </div>
        )}

        <button
          onClick={submit}
          disabled={saving || !canSubmit}
          className="btn-primary w-full flex items-center justify-center gap-2"
        >
          {saving ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
          {saving ? 'Inahifadhi...' : 'Hifadhi na Endelea'}
        </button>
      </div>
    </div>
  );
}

interface HasMatchPromptModalProps {
  onDone: () => void;
}

export function HasMatchPromptModal({ onDone }: HasMatchPromptModalProps) {
  const { setUser } = useAuth();
  const [saving, setSaving] = useState<'amepata' | 'hajapata' | null>(null);

  async function choose(val: 'amepata' | 'hajapata') {
    setSaving(val);
    try {
      await setMatchStatus(val);
      bustGetCache(); // futa cache ili getNeedsPrompt() ipate data mpya ukiingia ukurasa mwingine
      const me = await getMe(true);
      setUser(me);
      onDone();
    } catch {
      setSaving(null);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 space-y-5 text-center">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-green-100 mb-2">
          <CheckCircle2 size={24} className="text-green-600" />
        </div>
        <h2 className="text-lg font-bold text-brand-grey-900">Je, Umepata Mtu wa Kubadilishana?</h2>
        <p className="text-sm text-brand-grey-500">
          Jibu swali hili ili tuweze kuonyesha takwimu sahihi za mfumo.
        </p>
        <div className="grid grid-cols-2 gap-3 pt-2">
          <button
            onClick={() => choose('amepata')}
            disabled={saving !== null}
            className="flex flex-col items-center gap-1 p-4 rounded-xl border-2 border-green-200 bg-green-50 hover:bg-green-100 transition-colors disabled:opacity-50"
          >
            {saving === 'amepata' ? (
              <Loader2 size={22} className="animate-spin text-green-600" />
            ) : (
              <CheckCircle2 size={22} className="text-green-600" />
            )}
            <span className="font-semibold text-green-700 text-sm">Ndiyo, Nimepata</span>
          </button>
          <button
            onClick={() => choose('hajapata')}
            disabled={saving !== null}
            className="flex flex-col items-center gap-1 p-4 rounded-xl border-2 border-brand-grey-200 bg-brand-grey-50 hover:bg-brand-grey-100 transition-colors disabled:opacity-50"
          >
            {saving === 'hajapata' ? (
              <Loader2 size={22} className="animate-spin text-brand-grey-500" />
            ) : (
              <XCircle size={22} className="text-brand-grey-400" />
            )}
            <span className="font-semibold text-brand-grey-600 text-sm">Hapana, Bado</span>
          </button>
        </div>
      </div>
    </div>
  );
}
