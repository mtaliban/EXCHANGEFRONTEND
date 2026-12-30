type LengoData = {
  region_name?: string | null;
  district_name?: string | null;
  facility_name?: string | null;
};

/**
 * Fomati destination moja kwa maandishi — tumia kila mahali badala ya
 * kuandika mantiki tofauti kwenye kila component.
 *
 * ElimuJuu  : "Dodoma, Chuo X"  au  "Dodoma, chuo chochote"
 * Wizara    : "Dar, Ilala Mc, Hospitali Amana"
 * Wengine   : "Arusha, Karatu Dc"  au  "Arusha, wilaya yote"
 */
export function fmtLengo(d: LengoData, category?: string): string {
  const mkoa = d.region_name || '';
  const isElimuJuu = ['tcu', 'nactvet', 'veta'].includes(category || '');

  if (isElimuJuu) {
    return [mkoa, d.facility_name || 'chuo chochote'].filter(Boolean).join(', ');
  }

  // Wizara ya Afya: mkoa + wilaya ya hospitali + jina la hospitali
  if (d.facility_name) {
    const parts: string[] = [mkoa];
    if (d.district_name) parts.push(d.district_name);
    parts.push(d.facility_name);
    return parts.filter(Boolean).join(', ');
  }

  // Elimu ya kawaida, Kilimo, Utumishi, Afya TAMISEMI, nk.
  return [mkoa, d.district_name || 'wilaya yote'].filter(Boolean).join(', ');
}
