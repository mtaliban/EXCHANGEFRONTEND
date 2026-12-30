import { describe, it, expect } from 'vitest';
import { mechi, mechiLabTech } from '@/lib/match';
import type { Mimi, Mtu, Mahali } from '@/lib/match';

// =========================================================
// Hamisi — Lab Tech, Dar/Kigamboni, anataka Dodoma/wilaya yote, Diploma, 3+
// =========================================================
const hamisi: Mimi = {
  ngazi: 'lab',
  mkoa: 'Dar es Salaam',
  wilaya: 'Kigamboni',
  malengo: [{ region_name: 'Dodoma', district_name: undefined }],
  masomo: [],
  education_level: 'diploma',
  years_of_service: 5,
};

// =========================================================
// Mtumishi 1: Dodoma/Chemba, anataka Dar/Temeke, Diploma, 3+
// Matarajio: 50 + 20(wilaya_unayotaka — goal haina wilaya, full marks)
//           + 0(anataka_wilaya — Temeke ≠ Kigamboni)
//           + 10(elimu) = 80%
// =========================================================
const kandMtumiziChemba: Mtu = {
  current_station: { region_name: 'Dodoma', district_name: 'Chemba' },
  destinations: [{ region_name: 'Dar es Salaam', district_name: 'Temeke' }],
  education_level: 'diploma',
  years_of_service: 4,
};

// =========================================================
// Mtumishi 2: Dodoma/Chemba, anataka Dar/Kigamboni, Diploma, 3+
// Matarajio: 50 + 20(wilaya_unayotaka) + 20(anataka_wilaya_ulipo) + 10(elimu) = 100%
// =========================================================
const kandMtumiziKigamboni: Mtu = {
  current_station: { region_name: 'Dodoma', district_name: 'Chemba' },
  destinations: [{ region_name: 'Dar es Salaam', district_name: 'Kigamboni' }],
  education_level: 'diploma',
  years_of_service: 4,
};

// =========================================================
// Mtumishi 3: Dodoma/Chemba, anataka Dar/Temeke, Cheti, 3+
// Matarajio: 50 + 20(wilaya_unayotaka) + 0(anataka_wilaya) + 0(elimu tofauti) = 70%
// =========================================================
const kandMtumiziCheti: Mtu = {
  current_station: { region_name: 'Dodoma', district_name: 'Chemba' },
  destinations: [{ region_name: 'Dar es Salaam', district_name: 'Temeke' }],
  education_level: 'certificate',
  years_of_service: 4,
};

// =========================================================
// Mtumishi 4: Dodoma/Chemba, anataka Dar/Temeke, Diploma, 1 mwaka
// Matarajio: null (miaka chini ya 3 — gate)
// =========================================================
const kandMtumiziMiaka1: Mtu = {
  current_station: { region_name: 'Dodoma', district_name: 'Chemba' },
  destinations: [{ region_name: 'Dar es Salaam', district_name: 'Temeke' }],
  education_level: 'diploma',
  years_of_service: 1,
};

// =========================================================
// Mtumishi 5: Dodoma/wilaya yote, anataka Dar/wilaya yote, Diploma, 3+
// Matarajio: 50 + 20(wilaya_unayotaka — goal bila wilaya) + 20(anataka_wilaya — dest bila wilaya) + 10(elimu) = 100%
// =========================================================
const kandMtumiziWilayaYote: Mtu = {
  current_station: { region_name: 'Dodoma', district_name: undefined },
  destinations: [{ region_name: 'Dar es Salaam', district_name: undefined }],
  education_level: 'diploma',
  years_of_service: 4,
};

describe('mechiLabTech — fomula 50+20+20+10', () => {
  const goalWilayaYote: Mahali = { region_name: 'Dodoma', district_name: undefined };
  const destTemeke: Mahali = { region_name: 'Dar es Salaam', district_name: 'Temeke' };
  const destKigamboni: Mahali = { region_name: 'Dar es Salaam', district_name: 'Kigamboni' };
  const destWilayaYote: Mahali = { region_name: 'Dar es Salaam', district_name: undefined };

  it('Mtumishi 1: Dodoma/Chemba, anataka Temeke → 80%', () => {
    const r = mechiLabTech(hamisi, kandMtumiziChemba, goalWilayaYote, destTemeke);
    expect(r.pct).toBe(80);
  });

  it('Mtumishi 2: Dodoma/Chemba, anataka Kigamboni → 100%', () => {
    const r = mechiLabTech(hamisi, kandMtumiziKigamboni, goalWilayaYote, destKigamboni);
    expect(r.pct).toBe(100);
  });

  it('Mtumishi 3: Elimu tofauti (Cheti vs Diploma) → 70%', () => {
    const r = mechiLabTech(hamisi, kandMtumiziCheti, goalWilayaYote, destTemeke);
    expect(r.pct).toBe(70);
  });

  it('Mtumishi 4: Miaka 1 (chini ya 3) → pct null', () => {
    const r = mechiLabTech(hamisi, kandMtumiziMiaka1, goalWilayaYote, destTemeke);
    expect(r.pct).toBeNull();
  });

  it('Mtumishi 5: Wilaya yote pande zote mbili → 100%', () => {
    const r = mechiLabTech(hamisi, kandMtumiziWilayaYote, goalWilayaYote, destWilayaYote);
    expect(r.pct).toBe(100);
  });
});

describe('mechi() — Lab Tech kupitia mechi() dispatcher', () => {
  it('Hamisi + Mtumishi 1 (Temeke) → 80%', () => {
    const r = mechi(hamisi, kandMtumiziChemba);
    expect(r?.pct).toBe(80);
  });

  it('Hamisi + Mtumishi 4 (miaka 1) → pct null', () => {
    const r = mechi(hamisi, kandMtumiziMiaka1);
    expect(r?.pct).toBeNull();
  });
});
