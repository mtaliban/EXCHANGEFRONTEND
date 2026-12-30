import { describe, it, expect } from 'vitest';
import { mechi, mechiLabTech } from '@/lib/match';
import type { Mimi, Mtu, Mahali } from '@/lib/match';

// =========================================================
// Hamisi — Lab Tech, Dar es Salaam / Kigamboni
//          anataka Dodoma / wilaya yote, Diploma, miaka 5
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

const goalWilayaYote: Mahali = { region_name: 'Dodoma', district_name: undefined };
const destTemeke: Mahali   = { region_name: 'Dar es Salaam', district_name: 'Temeke' };
const destKigamboni: Mahali = { region_name: 'Dar es Salaam', district_name: 'Kigamboni' };
const destWilayaYote: Mahali = { region_name: 'Dar es Salaam', district_name: undefined };

describe('mechiLabTech — vigezo 4 × 25', () => {
  // Mtumishi 1: Dodoma/Chemba, anataka Dar/Temeke, Diploma, miaka 4
  // mkoa(25) + miaka(25) + wilaya(25 — goal haina wilaya = wilaya yote) + elimu(25) = 100%
  it('Mtumishi 1: Dodoma/Chemba, Temeke, Diploma → 100%', () => {
    const t: Mtu = {
      current_station: { region_name: 'Dodoma', district_name: 'Chemba' },
      destinations: [destTemeke],
      education_level: 'diploma',
      years_of_service: 4,
    };
    expect(mechiLabTech(hamisi, t, goalWilayaYote, destTemeke).pct).toBe(100);
  });

  // Mtumishi 2: Dodoma/Chemba, anataka Dar/Kigamboni, Diploma, miaka 4
  // mkoa(25) + miaka(25) + wilaya(25) + elimu(25) = 100%
  it('Mtumishi 2: Dodoma/Chemba, Kigamboni, Diploma → 100%', () => {
    const t: Mtu = {
      current_station: { region_name: 'Dodoma', district_name: 'Chemba' },
      destinations: [destKigamboni],
      education_level: 'diploma',
      years_of_service: 4,
    };
    expect(mechiLabTech(hamisi, t, goalWilayaYote, destKigamboni).pct).toBe(100);
  });

  // Mtumishi 3: Dodoma/Chemba, Temeke, Cheti, miaka 4
  // mkoa(25) + miaka(25) + wilaya(25) + elimu(0 — Diploma ≠ Cheti) = 75%
  it('Mtumishi 3: Elimu tofauti (Cheti vs Diploma) → 75%', () => {
    const t: Mtu = {
      current_station: { region_name: 'Dodoma', district_name: 'Chemba' },
      destinations: [destTemeke],
      education_level: 'certificate',
      years_of_service: 4,
    };
    expect(mechiLabTech(hamisi, t, goalWilayaYote, destTemeke).pct).toBe(75);
  });

  // Mtumishi 4: miaka 1 — haonyeshwi kabisa
  it('Mtumishi 4: Miaka 1 (chini ya 3) → pct null', () => {
    const t: Mtu = {
      current_station: { region_name: 'Dodoma', district_name: 'Chemba' },
      destinations: [destTemeke],
      education_level: 'diploma',
      years_of_service: 1,
    };
    expect(mechiLabTech(hamisi, t, goalWilayaYote, destTemeke).pct).toBeNull();
  });

  // Mtumishi 5: wilaya yote pande zote mbili
  // mkoa(25) + miaka(25) + wilaya(25) + elimu(25) = 100%
  it('Mtumishi 5: Wilaya yote pande zote mbili → 100%', () => {
    const t: Mtu = {
      current_station: { region_name: 'Dodoma', district_name: undefined },
      destinations: [destWilayaYote],
      education_level: 'diploma',
      years_of_service: 4,
    };
    expect(mechiLabTech(hamisi, t, goalWilayaYote, destWilayaYote).pct).toBe(100);
  });
});

describe('mechi() dispatcher — Lab Tech', () => {
  it('Hamisi + Dodoma/Chemba/Temeke/Diploma → 100%', () => {
    const t: Mtu = {
      current_station: { region_name: 'Dodoma', district_name: 'Chemba' },
      destinations: [{ region_name: 'Dar es Salaam', district_name: 'Temeke' }],
      education_level: 'diploma',
      years_of_service: 4,
    };
    expect(mechi(hamisi, t)?.pct).toBe(100);
  });

  it('Hamisi + miaka 1 → pct null', () => {
    const t: Mtu = {
      current_station: { region_name: 'Dodoma', district_name: 'Chemba' },
      destinations: [{ region_name: 'Dar es Salaam', district_name: 'Temeke' }],
      education_level: 'diploma',
      years_of_service: 1,
    };
    expect(mechi(hamisi, t)?.pct).toBeNull();
  });
});
