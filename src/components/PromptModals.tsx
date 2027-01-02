'use client';

import { useState } from 'react';
import { updateMyProfile, setMatchStatus, bustGetCache, getMe } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import s from '@/app/(app)/user.module.css';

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
    <div className={s.overlay}>
      <div className={s.pop} style={{ textAlign: 'left' }}>
        <p className={s.popTitle} style={{ textAlign: 'center' }}>Kamilisha Wasifu Wako</p>
        <p className={s.popBody} style={{ textAlign: 'center' }}>
          Taarifa hizi zinahitajika ili uweze kuonekana kwenye orodha ya kubadilishana.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
          {needsSalary && (
            <div>
              <label className={s.label}>Daraja la Mshahara <span className={s.req}>*</span></label>
              <div className={s.inp}>
                <input
                  type="text"
                  value={salaryGrade}
                  onChange={(e) => setSalaryGrade(e.target.value)}
                  placeholder="k.m. TGHS D, TGS B, PUTS 3"
                />
              </div>
            </div>
          )}
          {needsYears && (
            <div>
              <label className={s.label}>Miaka ya Kazi <span className={s.req}>*</span></label>
              <div className={s.inp} style={{ padding: 0 }}>
                <select
                  style={{ flex: 1, border: 0, outline: 'none', background: 'none', font: 'inherit', fontSize: 14, color: '#1a202c', padding: '0 13px', height: '100%', cursor: 'pointer' }}
                  value={yearsOfService}
                  onChange={(e) => setYearsOfService(e.target.value)}
                >
                  <option value="">-- Chagua --</option>
                  {[1,2,3,4,5,6,7,8,9,10,15,20,25,30].map((y) => (
                    <option key={y} value={y}>{y === 30 ? '30+' : `${y}`}</option>
                  ))}
                </select>
              </div>
            </div>
          )}
          {needsEdu && (
            <div>
              <label className={s.label}>Kiwango cha Elimu <span className={s.req}>*</span></label>
              <div className={s.inp} style={{ padding: 0 }}>
                <select
                  style={{ flex: 1, border: 0, outline: 'none', background: 'none', font: 'inherit', fontSize: 14, color: '#1a202c', padding: '0 13px', height: '100%', cursor: 'pointer' }}
                  value={educationLevel}
                  onChange={(e) => setEducationLevel(e.target.value)}
                >
                  <option value="">-- Chagua --</option>
                  <option value="certificate">Cheti (Certificate)</option>
                  <option value="diploma">Stashahada (Diploma)</option>
                  <option value="degree">Shahada (Degree)</option>
                  <option value="masters">Uzamili (Masters)</option>
                  <option value="phd">Uzamivu (PhD)</option>
                </select>
              </div>
            </div>
          )}
        </div>

        {error && (
          <div style={{ background: '#fff5f5', border: '1px solid #feb2b2', borderRadius: 4, padding: '8px 12px', fontSize: 13, color: '#c53030', marginBottom: 12 }}>
            {error}
          </div>
        )}

        <div className={s.popBtns}>
          <button
            type="button"
            onClick={submit}
            disabled={saving || !canSubmit}
            className={`${s.popBtn} ${s.popBtnBlue}`}
            style={{ minWidth: 160, opacity: (!canSubmit || saving) ? 0.6 : 1 }}
          >
            {saving ? 'Inahifadhi...' : 'Hifadhi na Endelea'}
          </button>
        </div>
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
  const [saved, setSaved] = useState<'amepata' | 'hajapata' | null>(null);

  async function choose(val: 'amepata' | 'hajapata') {
    setSaving(val);
    try {
      await setMatchStatus(val);
      bustGetCache();
      const me = await getMe(true);
      setUser(me);
      setSaving(null);
      setSaved(val);
    } catch {
      setSaving(null);
    }
  }

  if (saved) {
    return (
      <div className={s.overlay} style={{ padding: 0 }}>
        <div className={s.pop} style={{ width: '78%', maxWidth: 'none' }}>
          <div style={{ width: 60, height: 60, borderRadius: '50%', border: '3px solid #90b4e8', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px' }}>
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#3b6fc0" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5 9-10" /></svg>
          </div>
          <p className={s.popTitle} style={{ fontSize: 19 }}>Imehifadhiwa</p>
          <p className={s.popBody} style={{ fontSize: 14, margin: '5px 0 16px' }}>
            Hali yako: {saved === 'amepata' ? 'Amepata' : 'Hajapata'}
          </p>
          <button
            type="button"
            onClick={onDone}
            className={`${s.popBtn} ${s.popBtnBlue}`}
            style={{ height: 36, padding: '0 30px' }}
          >
            Sawa
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={s.overlay} style={{ padding: 0 }}>
      <div className={s.pop} style={{ width: '88%', maxWidth: 'none', padding: '24px 20px', boxShadow: '0 1px 4px rgba(0,0,0,.07)' }}>
        <div style={{ width: 76, height: 76, borderRadius: '50%', border: '3px solid #90b4e8', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px', color: '#3b6fc0', fontWeight: 800, fontSize: 34, fontFamily: 'Georgia, serif' }}>i</div>
        <p className={s.popTitle} style={{ fontSize: 19 }}>Je, umepata mtu wa kubadilishana naye?</p>
        <p className={s.popBody} style={{ fontSize: 14, margin: '8px 0 18px' }}>Tujulishe hali yako ili tuendelee kukuonyesha watu sahihi.</p>
        <div className={s.popBtns}>
          <button
            type="button"
            onClick={() => choose('hajapata')}
            disabled={saving !== null}
            className={`${s.popBtn} ${s.popBtnOut}`}
            style={{ minWidth: 110, height: 38, opacity: saving !== null ? 0.7 : 1 }}
          >
            {saving === 'hajapata' ? 'Inaweka...' : 'Bado'}
          </button>
          <button
            type="button"
            onClick={() => choose('amepata')}
            disabled={saving !== null}
            className={`${s.popBtn} ${s.popBtnBlue}`}
            style={{ minWidth: 110, height: 38, opacity: saving !== null ? 0.7 : 1 }}
          >
            {saving === 'amepata' ? 'Inaweka...' : 'Nimepata'}
          </button>
        </div>
      </div>
    </div>
  );
}
