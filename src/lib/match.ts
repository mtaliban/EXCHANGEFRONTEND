// =========================================================
// MECHI ("Inalingana") — sheria za kulinganisha mtumiaji na mtumishi
//   Shule ya Msingi: masomo hayazingatiwi (100 / 90 / 80)
//   Sekondari: lazima somo 1 lilingane (mahali max 70 + masomo max 30)
//   Afya: mkoa (50) + facility/wilaya (→80) + elimu (+10) + miaka 3+ (+10)
// Sheria za ngazi zote: mkoa pande zote mbili.
// =========================================================

export type Mahali = { region_name?: string; district_name?: string; facility_id?: string };

export type Mimi = {
  ngazi: "msingi" | "sekondari" | "lab";
  mkoa: string;
  wilaya?: string;
  malengo: Mahali[];
  masomo: string[];
  education_level?: string;
  years_of_service?: number;
};

export type Mtu = {
  current_station?: Mahali;
  destinations?: Mahali[];
  masomo?: string[];
  education_level?: string;
  years_of_service?: number;
};

export type Matokeo = { pct: number | null; sababu: string; masomoSawa: string[] };

const norm = (v?: string) => (v || "").trim().toLowerCase();

/** Wilaya inahesabika imelingana kama upande mmoja haujaweka wilaya. */
function wilayaSawa(a?: string, b?: string) {
  if (!norm(a) || !norm(b)) return true;
  return norm(a) === norm(b);
}

function wilayaZilizotajwa(a?: string, b?: string) {
  return !!norm(a) && !!norm(b);
}

export function mechiMsingi(me: Mimi, t: Mtu, goal: Mahali, dest: Mahali): Matokeo {
  // Gate: miaka 3+ inahitajika pande zote mbili — anaonekana bila asilimia kama hakuna
  const miakaNizuri = (me.years_of_service || 0) >= 3 && (t.years_of_service || 0) >= 3;
  if (!miakaNizuri) return { pct: null, sababu: "Miaka ya kazi chini ya 3", masomoSawa: [] };

  const from = t.current_station || {};
  let pct = 50; // mkoa pande zote mbili (tayari imethibitishwa na mechi())
  let sababu = "Mkoa unalingana";

  // Yupo wilaya unayotaka (20): "wilaya yote" (goal bila wilaya) = alama kamili
  const yupoWilayaUnayotaka = !norm(goal.district_name) || norm(goal.district_name) === norm(from.district_name);
  if (yupoWilayaUnayotaka) {
    pct += 20;
    sababu += !norm(goal.district_name) ? ", unataka wilaya yote" : ", yupo wilaya unayotaka";
  }

  // Anataka wilaya niliyopo (20): "wilaya yote" (dest bila wilaya) = alama kamili
  const anatakaWilayaNiliyopo = !norm(dest.district_name) || norm(dest.district_name) === norm(me.wilaya);
  if (anatakaWilayaNiliyopo) {
    pct += 20;
    sababu += !norm(dest.district_name) ? ", anataka wilaya yote" : ", anataka wilaya ulipo";
  }

  // Elimu inafanana (10)
  if (me.education_level && t.education_level && me.education_level === t.education_level) {
    pct += 10;
    sababu += ", elimu inafanana";
  }

  return { pct, sababu, masomoSawa: [] };
}

export function mechiSekondari(me: Mimi, t: Mtu, goal: Mahali, dest: Mahali): Matokeo | null {
  const from = t.current_station || {};
  const yangu = me.masomo.map(norm);
  const yake = (t.masomo || []).map(norm);
  const masomoSawa = (t.masomo || []).filter((m) => yangu.includes(norm(m)));

  // Gate: lazima somo moja lilingane
  if (masomoSawa.length === 0 || yake.length === 0) return null;

  const sababu = masomoSawa.length === 1 ? "Somo moja linalingana" : "Masomo yote yanalingana";

  // Miaka chini ya 3: anaonekana bila asilimia
  const miakaNizuri = (me.years_of_service || 0) >= 3 && (t.years_of_service || 0) >= 3;
  if (!miakaNizuri) return { pct: null, sababu, masomoSawa };

  // Vigezo 4 × 25%
  let pct = 25; // miaka 3+ imepita

  // Wilaya (strict pande zote mbili)
  const a = wilayaZilizotajwa(goal.district_name, from.district_name) && wilayaSawa(goal.district_name, from.district_name);
  const b = wilayaZilizotajwa(me.wilaya, dest.district_name) && wilayaSawa(me.wilaya, dest.district_name);
  if (a && b) pct += 25;

  // Elimu
  if (me.education_level && t.education_level && me.education_level === t.education_level) pct += 25;

  // Masomo
  pct += 25;

  return { pct, sababu, masomoSawa };
}

/**
 * Inarudisha mechi au null kama mtu huyu halingani nawe.
 * Sharti la ngazi zote: anatoka mkoa unaotaka kwenda NA anataka kuja mkoa ulipo.
 */
export function mechi(me: Mimi, t: Mtu): Matokeo | null {
  const from = t.current_station || {};
  const myRegion = norm(me.mkoa);
  if (!myRegion || !norm(from.region_name)) return null;

  // (1) anatoka mkoa mmoja wa malengo yangu
  const goal = (me.malengo || []).find((m) => norm(m.region_name) === norm(from.region_name));
  if (!goal) return null;

  // (2) anataka kuja mkoa ulipo
  const dest = (t.destinations || []).find((d) => norm(d.region_name) === myRegion);
  if (!dest) return null;

  return me.ngazi === "sekondari"
    ? mechiSekondari(me, t, goal, dest)
    : me.ngazi === "lab"
      ? mechiLabTech(me, t, goal, dest)
      : mechiMsingi(me, t, goal, dest);
}

// =========================================================
// AFYA — sharti: employment_sector sawa + mkoa pande zote mbili
// Score: mkoa=50% → kituo/wilaya=+30% (→80%) → elimu=+10% (→90%) → miaka 3+=+10% (→100%)
// TAMISEMI: wilaya (district_name) | Wizara ya Afya: kituo (facility_id)
// =========================================================
export type MimiAfya = {
  kadaCode: string;
  mkoa: string;
  wilaya?: string;
  facilityId?: string;
  education_level?: string;
  years_of_service?: number;
  malengo: Mahali[];
};

export function mechiAfya(me: MimiAfya, t: Mtu & { kada_code?: string }): Matokeo | null {
  const from = t.current_station || {};
  const myRegion = norm(me.mkoa);
  if (!myRegion || !norm(from.region_name)) return null;

  // kada lazima iwe ile ile — ANO↔ANO
  if (!norm(me.kadaCode) || norm(me.kadaCode) !== norm(t.kada_code)) return null;

  // anatoka mkoa mmoja wa malengo yangu
  const goal = (me.malengo || []).find((m) => norm(m.region_name) === norm(from.region_name));
  if (!goal) return null;

  // anataka kuja mkoa ulipo
  const dest = (t.destinations || []).find((d) => norm(d.region_name) === myRegion);
  if (!dest) return null;

  let pct = 50;
  let sababu = "Mkoa unalingana tu";

  // Wizara ya Afya: angalia facility match; TAMISEMI: angalia wilaya match
  const isWizara = !!(me.facilityId);
  let hasGoodMatch = false;

  if (isWizara) {
    const facA = goal.facility_id && from.facility_id && goal.facility_id === from.facility_id;
    const facB = dest.facility_id && me.facilityId && dest.facility_id === me.facilityId;
    hasGoodMatch = !!(facA || facB);
    if (hasGoodMatch) sababu = "Hospitali inafanana";
  } else {
    const wilA = !wilayaZilizotajwa(goal.district_name, from.district_name) || wilayaSawa(goal.district_name, from.district_name);
    const wilB = !wilayaZilizotajwa(me.wilaya, dest.district_name) || wilayaSawa(me.wilaya, dest.district_name);
    hasGoodMatch = wilA || wilB;
    if (hasGoodMatch) sababu = "Wilaya inafanana";
  }

  if (hasGoodMatch) pct = 80;

  // Elimu inafanana +10%
  if (me.education_level && t.education_level && me.education_level === t.education_level) {
    pct = Math.min(100, pct + 10);
    sababu += ", elimu inafanana";
  }

  // Miaka 3+ pande zote mbili +10%
  if ((me.years_of_service || 0) >= 3 && (t.years_of_service || 0) >= 3) {
    pct = Math.min(100, pct + 10);
    sababu += ", miaka 3+";
  }

  return { pct, sababu, masomoSawa: [] };
}

// =========================================================
// WATUMISHI WA UMMA — mkoa=50% → kada=+20% (→70%) → wilaya=+10% (→80%) → elimu=+10% (→90%) → miaka3+=+10% (→100%)
// =========================================================
export type MimiUmma = {
  mkoa: string;
  wilaya?: string;
  kadaCode: string;
  education_level?: string;
  years_of_service?: number;
  malengo: Mahali[];
};

export function mechiUmma(me: MimiUmma, t: Mtu & { kada_code?: string }): Matokeo | null {
  const from = t.current_station || {};
  const myRegion = norm(me.mkoa);
  if (!myRegion || !norm(from.region_name)) return null;

  const goal = (me.malengo || []).find((m) => norm(m.region_name) === norm(from.region_name));
  if (!goal) return null;

  const dest = (t.destinations || []).find((d) => norm(d.region_name) === myRegion);
  if (!dest) return null;

  let pct = 50;
  let sababu = "Mkoa unalingana tu";

  // Kada inafanana +20%
  if (norm(me.kadaCode) && norm(t.kada_code) && norm(me.kadaCode) === norm(t.kada_code)) {
    pct = Math.min(100, pct + 20);
    sababu = "Mkoa na kada vinalingana";
  }

  // Wilaya inafanana +10%
  const wilA = !wilayaZilizotajwa(goal.district_name, from.district_name) || wilayaSawa(goal.district_name, from.district_name);
  const wilB = !wilayaZilizotajwa(me.wilaya, dest.district_name) || wilayaSawa(me.wilaya, dest.district_name);
  if (wilA || wilB) {
    pct = Math.min(100, pct + 10);
    sababu += ", wilaya inafanana";
  }

  // Elimu inafanana +10%
  if (me.education_level && t.education_level && me.education_level === t.education_level) {
    pct = Math.min(100, pct + 10);
    sababu += ", elimu inafanana";
  }

  // Miaka 3+ pande zote mbili +10%
  if ((me.years_of_service || 0) >= 3 && (t.years_of_service || 0) >= 3) {
    pct = Math.min(100, pct + 10);
    sababu += ", miaka 3+";
  }

  return { pct, sababu, masomoSawa: [] };
}

// =========================================================
// KILIMO / UFUGAJI / UVUVI — mkoa=50% → wilaya=+30% (→80%) → elimu=+10% (→90%) → miaka3+=+10% (→100%)
// =========================================================
export type MimiKilimo = {
  mkoa: string;
  wilaya?: string;
  education_level?: string;
  years_of_service?: number;
  malengo: Mahali[];
};

export function mechiKilimo(me: MimiKilimo, t: Mtu): Matokeo | null {
  const from = t.current_station || {};
  const myRegion = norm(me.mkoa);
  if (!myRegion || !norm(from.region_name)) return null;

  const goal = (me.malengo || []).find((m) => norm(m.region_name) === norm(from.region_name));
  if (!goal) return null;

  const dest = (t.destinations || []).find((d) => norm(d.region_name) === myRegion);
  if (!dest) return null;

  let pct = 50;
  let sababu = "Mkoa unalingana tu";

  // Wilaya inafanana +30%
  const wilA = !wilayaZilizotajwa(goal.district_name, from.district_name) || wilayaSawa(goal.district_name, from.district_name);
  const wilB = !wilayaZilizotajwa(me.wilaya, dest.district_name) || wilayaSawa(me.wilaya, dest.district_name);
  if (wilA || wilB) {
    pct = Math.min(100, pct + 30);
    sababu = "Mkoa na wilaya vinalingana";
  }

  // Elimu inafanana +10%
  if (me.education_level && t.education_level && me.education_level === t.education_level) {
    pct = Math.min(100, pct + 10);
    sababu += ", elimu inafanana";
  }

  // Miaka 3+ pande zote mbili +10%
  if ((me.years_of_service || 0) >= 3 && (t.years_of_service || 0) >= 3) {
    pct = Math.min(100, pct + 10);
    sababu += ", miaka 3+";
  }

  return { pct, sababu, masomoSawa: [] };
}

// =========================================================
// ELIMU YA JUU (TCU / NACTVET / VETA)
// mkoa=50% → chuo=+20% (→70%) → cheo=+10% (→80%) → elimu=+10% (→90%) → miaka3+=+10% (→100%)
// =========================================================
export type MimiElimuJuu = {
  mkoa: string;
  facilityId?: string;
  cheo?: string;
  education_level?: string;
  years_of_service?: number;
  malengo: Mahali[];
};

export function mechiElimuJuu(me: MimiElimuJuu, t: Mtu & { cheo?: string }): Matokeo | null {
  const from = t.current_station || {};
  const myRegion = norm(me.mkoa);
  if (!myRegion || !norm(from.region_name)) return null;

  const goal = (me.malengo || []).find((m) => norm(m.region_name) === norm(from.region_name));
  if (!goal) return null;

  const dest = (t.destinations || []).find((d) => norm(d.region_name) === myRegion);
  if (!dest) return null;

  let pct = 50;
  let sababu = "Mkoa unalingana tu";

  // Chuo kinafanana +20%
  const facA = goal.facility_id && from.facility_id && goal.facility_id === from.facility_id;
  const facB = dest.facility_id && me.facilityId && dest.facility_id === me.facilityId;
  if (facA || facB) {
    pct = Math.min(100, pct + 20);
    sababu = "Mkoa na chuo vinalingana";
  }

  // Cheo kinafanana +10% (Lecturer↔Lecturer, Professor↔Professor)
  if (me.cheo && t.cheo && norm(me.cheo) === norm(t.cheo)) {
    pct = Math.min(100, pct + 10);
    sababu += ", cheo kinafanana";
  }

  // Elimu inafanana +10%
  if (me.education_level && t.education_level && me.education_level === t.education_level) {
    pct = Math.min(100, pct + 10);
    sababu += ", elimu inafanana";
  }

  // Miaka 3+ pande zote mbili +10%
  if ((me.years_of_service || 0) >= 3 && (t.years_of_service || 0) >= 3) {
    pct = Math.min(100, pct + 10);
    sababu += ", miaka 3+";
  }

  return { pct, sababu, masomoSawa: [] };
}

// LAB TECH — fomula sawa na mechiMsingi: mkoa=50 + wilaya_unayotaka=20 + anataka_wilaya=20 + elimu=10
// Masomo hayazingatiwi. Miaka <3 → pct:null (anaonekana bila asilimia).
export function mechiLabTech(me: Mimi, t: Mtu, goal: Mahali, dest: Mahali): Matokeo {
  const from = t.current_station || {};

  // Gate: miaka 3+ inahitajika pande zote mbili
  const miakaNizuri = (me.years_of_service || 0) >= 3 && (t.years_of_service || 0) >= 3;
  if (!miakaNizuri) return { pct: null, sababu: "Miaka ya kazi chini ya 3", masomoSawa: [] };

  let pct = 50;
  let sababu = "Mkoa unalingana";

  // Yupo wilaya unayotaka (20): "wilaya yote" (goal bila wilaya) = alama kamili
  const yupoWilayaUnayotaka = !norm(goal.district_name) || norm(goal.district_name) === norm(from.district_name);
  if (yupoWilayaUnayotaka) {
    pct += 20;
    sababu += !norm(goal.district_name) ? ", unataka wilaya yote" : ", yupo wilaya unayotaka";
  }

  // Anataka wilaya niliyopo (20): "wilaya yote" (dest bila wilaya) = alama kamili
  const anatakaWilayaNiliyopo = !norm(dest.district_name) || norm(dest.district_name) === norm(me.wilaya);
  if (anatakaWilayaNiliyopo) {
    pct += 20;
    sababu += !norm(dest.district_name) ? ", anataka wilaya yote" : ", anataka wilaya ulipo";
  }

  // Elimu inafanana (10)
  if (me.education_level && t.education_level && me.education_level === t.education_level) {
    pct += 10;
    sababu += ", elimu inafanana";
  }

  return { pct, sababu, masomoSawa: [] };
}

/** Ngazi kutoka kada: "Mwalimu wa Elimu ya Sekondari" => sekondari */
export function ngaziYa(kada?: string, masomo?: string[]): "msingi" | "sekondari" | "lab" {
  const k = norm(kada);
  if (k.startsWith("lab ")) return "lab";
  if (k.includes("sekondari")) return "sekondari";
  if (k.includes("msingi")) return "msingi";
  return "msingi";
}
