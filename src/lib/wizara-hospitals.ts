export interface WizaraHospital {
  code: string;
  name: string;
  wilaya: string;
  type: string;
}

const DATA: Record<string, WizaraHospital[]> = {
  'arusha': [
    { code: '105316-4', name: 'Hospitali ya Rufaa ya Mkoa wa Arusha (Mount Meru)', wilaya: 'Arusha Cc', type: 'Rufaa ya Mkoa' },
  ],
  'dar es salaam': [
    { code: '105651-4', name: 'Hospitali ya Taifa Muhimbili',                               wilaya: 'Ilala Mc',      type: 'Taifa' },
    { code: '111890-0', name: 'Hospitali ya Taifa Muhimbili - Mloganzila',                  wilaya: 'Ubungo Mc',     type: 'Maalumu ya Taifa' },
    { code: '105267-9', name: 'Taasisi ya Mifupa Muhimbili (MOI)',                          wilaya: 'Ilala Mc',      type: 'Maalumu ya Taifa' },
    { code: '111836-3', name: 'Taasisi ya Moyo Jakaya Kikwete (JKCI)',                      wilaya: 'Ilala Mc',      type: 'Maalumu ya Taifa' },
    { code: '106880-8', name: 'Taasisi ya Saratani Ocean Road (ORCI)',                      wilaya: 'Ilala Mc',      type: 'Maalumu ya Taifa' },
    { code: '100097-5', name: 'Hospitali ya Rufaa ya Mkoa wa Dar es Salaam (Amana)',        wilaya: 'Ilala Mc',      type: 'Rufaa ya Mkoa' },
    { code: '105905-4', name: 'Hospitali ya Rufaa ya Mkoa wa Dar es Salaam (Mwananyamala)', wilaya: 'Kinondoni Mc', type: 'Rufaa ya Mkoa' },
    { code: '107806-2', name: 'Hospitali ya Rufaa ya Mkoa wa Dar es Salaam (Temeke)',       wilaya: 'Temeke Mc',     type: 'Rufaa ya Mkoa' },
  ],
  'dodoma': [
    { code: '104962-6', name: 'Hospitali ya Taifa ya Afya ya Akili Mirembe',  wilaya: 'Dodoma Cc', type: 'Maalumu ya Taifa' },
    { code: '111841-3', name: 'Hospitali ya Rufaa ya Kanda Benjamin Mkapa',   wilaya: 'Dodoma Cc', type: 'Rufaa ya Kanda' },
    { code: '100991-9', name: 'Hospitali ya Rufaa ya Mkoa wa Dodoma',         wilaya: 'Dodoma Cc', type: 'Rufaa ya Mkoa' },
  ],
  'geita': [
    { code: '120343-9', name: 'Hospitali ya Rufaa ya Kanda Chato',  wilaya: 'Chato Dc', type: 'Rufaa ya Kanda' },
    { code: '101192-3', name: 'Hospitali ya Rufaa ya Mkoa wa Geita', wilaya: 'Geita Tc', type: 'Rufaa ya Mkoa' },
  ],
  'iringa': [
    { code: '101854-8', name: 'Hospitali ya Rufaa ya Mkoa wa Iringa', wilaya: 'Iringa Mc', type: 'Rufaa ya Mkoa' },
  ],
  'kagera': [
    { code: '102162-5', name: 'Hospitali ya Rufaa ya Mkoa wa Kagera (Bukoba)', wilaya: 'Bukoba Mc', type: 'Rufaa ya Mkoa' },
  ],
  'katavi': [
    { code: '121927-8', name: 'Hospitali ya Rufaa ya Mkoa wa Katavi', wilaya: 'Mpanda Mc', type: 'Rufaa ya Mkoa' },
  ],
  'kigoma': [
    { code: '108713-9', name: 'Hospitali ya Rufaa ya Mkoa wa Kigoma (Maweni)', wilaya: 'Kigoma Mc', type: 'Rufaa ya Mkoa' },
  ],
  'kilimanjaro': [
    { code: '110886-9', name: "Hospitali Maalumu ya Magonjwa Ambukizi Kibong'oto (KIDH)", wilaya: 'Siha Dc',  type: 'Maalumu ya Taifa' },
    { code: '104514-5', name: 'Hospitali ya Rufaa ya Mkoa wa Kilimanjaro (Mawenzi)',      wilaya: 'Moshi Mc', type: 'Rufaa ya Mkoa' },
  ],
  'lindi': [
    { code: '107517-5', name: 'Hospitali ya Rufaa ya Mkoa wa Lindi (Sokoine)', wilaya: 'Lindi Mc', type: 'Rufaa ya Mkoa' },
  ],
  'manyara': [
    { code: '104279-5', name: 'Hospitali ya Rufaa ya Mkoa wa Manyara', wilaya: 'Babati Tc', type: 'Rufaa ya Mkoa' },
  ],
  'mara': [
    { code: '105721-5', name: 'Hospitali ya Rufaa ya Mkoa wa Mara (Kumbukumbu ya Mwalimu Nyerere)', wilaya: 'Musoma Mc', type: 'Rufaa ya Mkoa' },
  ],
  'mbeya': [
    { code: '104601-0', name: 'Hospitali ya Rufaa ya Kanda Mbeya',   wilaya: 'Mbeya Cc', type: 'Rufaa ya Kanda' },
    { code: '104602-8', name: 'Hospitali ya Rufaa ya Mkoa wa Mbeya', wilaya: 'Mbeya Cc', type: 'Rufaa ya Mkoa' },
  ],
  'morogoro': [
    { code: '105299-2', name: 'Hospitali ya Rufaa ya Mkoa wa Morogoro', wilaya: 'Morogoro Mc', type: 'Rufaa ya Mkoa' },
  ],
  'mtwara': [
    { code: '120486-6', name: 'Hospitali ya Rufaa ya Kanda ya Kusini Mtwara', wilaya: 'Mtwara Mc', type: 'Rufaa ya Kanda' },
    { code: '103503-9', name: 'Hospitali ya Rufaa ya Mkoa wa Mtwara (Ligula)', wilaya: 'Mtwara Mc', type: 'Rufaa ya Mkoa' },
  ],
  'mwanza': [
    { code: '107354-3', name: 'Hospitali ya Rufaa ya Mkoa wa Mwanza (Sekou Toure)', wilaya: 'Mwanza Cc', type: 'Rufaa ya Mkoa' },
  ],
  'njombe': [
    { code: '113689-4', name: 'Hospitali ya Rufaa ya Mkoa wa Njombe', wilaya: 'Njombe Tc', type: 'Rufaa ya Mkoa' },
  ],
  'pwani': [
    { code: '107942-5', name: 'Hospitali ya Rufaa ya Mkoa wa Pwani (Tumbi)', wilaya: 'Kibaha Tc', type: 'Rufaa ya Mkoa' },
  ],
  'rukwa': [
    { code: '107663-7', name: 'Hospitali ya Rufaa ya Mkoa wa Rukwa (Sumbawanga)', wilaya: 'Sumbawanga Mc', type: 'Rufaa ya Mkoa' },
  ],
  'ruvuma': [
    { code: '107543-1', name: 'Hospitali ya Rufaa ya Mkoa wa Ruvuma (Songea)', wilaya: 'Songea Mc', type: 'Rufaa ya Mkoa' },
  ],
  'shinyanga': [
    { code: '107423-6', name: 'Hospitali ya Rufaa ya Mkoa wa Shinyanga', wilaya: 'Shinyanga Mc', type: 'Rufaa ya Mkoa' },
  ],
  'simiyu': [
    { code: '113724-9', name: 'Hospitali ya Rufaa ya Mkoa wa Simiyu', wilaya: 'Bariadi Tc', type: 'Rufaa ya Mkoa' },
  ],
  'singida': [
    { code: '107485-5', name: 'Hospitali ya Rufaa ya Mkoa wa Singida', wilaya: 'Singida Mc', type: 'Rufaa ya Mkoa' },
  ],
  'songwe': [
    { code: '120626-7', name: 'Hospitali ya Rufaa ya Mkoa wa Songwe', wilaya: 'Mbozi Dc', type: 'Rufaa ya Mkoa' },
  ],
  'tabora': [
    { code: '107703-1', name: 'Hospitali ya Rufaa ya Mkoa wa Tabora (Kitete)', wilaya: 'Tabora Mc', type: 'Rufaa ya Mkoa' },
  ],
  'tanga': [
    { code: '100405-0', name: 'Hospitali ya Rufaa ya Mkoa wa Tanga (Bombo)', wilaya: 'Tanga Cc', type: 'Rufaa ya Mkoa' },
  ],
};

function key(regionName: string): string {
  const n = regionName.trim().toLowerCase();
  if (n === 'coast') return 'pwani';
  if (n === 'dar es salaam' || n === 'dar-es-salaam') return 'dar es salaam';
  return n;
}

export function getWizaraHospitalsByRegion(regionName: string): WizaraHospital[] {
  return DATA[key(regionName)] || [];
}

export function getWizaraHospitalByCode(code: string): WizaraHospital | undefined {
  return Object.values(DATA).flat().find((h) => h.code === code);
}
