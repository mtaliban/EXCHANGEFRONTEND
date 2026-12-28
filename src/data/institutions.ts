export interface Inst {
  code: string;
  name: string;
  mkoa: string;
}

/* ─── TCU — Vyuo Vikuu vya Serikali na Matawi (83) ─── */
export const TCU: Inst[] = [
  // ARUSHA
  { code: 'NM-AIST', name: 'Nelson Mandela African Institution of Science and Technology', mkoa: 'Arusha' },
  { code: 'SUA-OLM', name: 'Sokoine University of Agriculture - Olmotonyi', mkoa: 'Arusha' },
  { code: 'OUT-ARU', name: 'Open University of Tanzania - Arusha', mkoa: 'Arusha' },
  // DAR ES SALAAM
  { code: 'UDSM',      name: 'University of Dar es Salaam - Mlimani (Makao Makuu)', mkoa: 'Dar es Salaam' },
  { code: 'UDSM-COICT',name: 'University of Dar es Salaam - Kijitonyama (CoICT)', mkoa: 'Dar es Salaam' },
  { code: 'UDSM-SJMC', name: 'University of Dar es Salaam - Mikocheni (SJMC)', mkoa: 'Dar es Salaam' },
  { code: 'UDSM-SOAF', name: 'University of Dar es Salaam - Kunduchi (SoAF)', mkoa: 'Dar es Salaam' },
  { code: 'DUCE',      name: 'Dar es Salaam University College of Education', mkoa: 'Dar es Salaam' },
  { code: 'ARU',       name: 'Ardhi University (Makao Makuu)', mkoa: 'Dar es Salaam' },
  { code: 'MUHAS',     name: 'Muhimbili University of Health and Allied Sciences - Upanga (Makao Makuu)', mkoa: 'Dar es Salaam' },
  { code: 'MUHAS-MLG', name: 'Muhimbili University of Health and Allied Sciences - Mloganzila', mkoa: 'Dar es Salaam' },
  { code: 'OUT',       name: 'Open University of Tanzania (Makao Makuu)', mkoa: 'Dar es Salaam' },
  { code: 'OUT-KND',   name: 'Open University of Tanzania - Kinondoni', mkoa: 'Dar es Salaam' },
  { code: 'OUT-ILA',   name: 'Open University of Tanzania - Ilala', mkoa: 'Dar es Salaam' },
  { code: 'MU-DSM',    name: 'Mzumbe University - Dar es Salaam', mkoa: 'Dar es Salaam' },
  // DODOMA
  { code: 'UDOM',     name: 'University of Dodoma (Makao Makuu)', mkoa: 'Dodoma' },
  { code: 'UDSM-MRI', name: 'University of Dar es Salaam Mineral Resources Institute - Dodoma', mkoa: 'Dodoma' },
  { code: 'OUT-DOD',  name: 'Open University of Tanzania - Dodoma', mkoa: 'Dodoma' },
  // GEITA
  { code: 'OUT-GEI', name: 'Open University of Tanzania - Geita', mkoa: 'Geita' },
  // IRINGA
  { code: 'MUCE',    name: 'Mkwawa University College of Education', mkoa: 'Iringa' },
  { code: 'OUT-IRI', name: 'Open University of Tanzania - Iringa', mkoa: 'Iringa' },
  // KAGERA
  { code: 'UDSM-KAG', name: 'University of Dar es Salaam - Kagera', mkoa: 'Kagera' },
  { code: 'OUT-KAG',  name: 'Open University of Tanzania - Kagera', mkoa: 'Kagera' },
  // KATAVI
  { code: 'SUA-MPC',  name: 'Sokoine University of Agriculture - Mizengo Pinda', mkoa: 'Katavi' },
  { code: 'OUT-KAT',  name: 'Open University of Tanzania - Katavi', mkoa: 'Katavi' },
  // KIGOMA
  { code: 'MUHAS-KIG', name: 'Muhimbili University of Health and Allied Sciences - Kigoma', mkoa: 'Kigoma' },
  { code: 'OUT-KIG',   name: 'Open University of Tanzania - Kigoma', mkoa: 'Kigoma' },
  // KILIMANJARO
  { code: 'MoCU',    name: 'Moshi Co-operative University (Makao Makuu)', mkoa: 'Kilimanjaro' },
  { code: 'OUT-KIL', name: 'Open University of Tanzania - Kilimanjaro', mkoa: 'Kilimanjaro' },
  // LINDI
  { code: 'UDSM-LIN', name: 'University of Dar es Salaam - Lindi', mkoa: 'Lindi' },
  { code: 'OUT-LIN',  name: 'Open University of Tanzania - Lindi', mkoa: 'Lindi' },
  // MANYARA
  { code: 'OUT-MAN', name: 'Open University of Tanzania - Manyara', mkoa: 'Manyara' },
  // MARA
  { code: 'MNUAT',      name: 'Mwalimu Nyerere University of Agriculture and Technology - Butiama (Makao Makuu)', mkoa: 'Mara' },
  { code: 'MNUAT-OMC',  name: 'Mwalimu Nyerere University of Agriculture and Technology - Oswald Mang\'ombe', mkoa: 'Mara' },
  { code: 'OUT-MAR',    name: 'Open University of Tanzania - Mara', mkoa: 'Mara' },
  // MBEYA
  { code: 'MUST',    name: 'Mbeya University of Science and Technology (Makao Makuu)', mkoa: 'Mbeya' },
  { code: 'MCHAS',   name: 'Mbeya College of Health and Allied Sciences', mkoa: 'Mbeya' },
  { code: 'MU-MBY',  name: 'Mzumbe University - Mbeya', mkoa: 'Mbeya' },
  { code: 'OUT-MBY', name: 'Open University of Tanzania - Mbeya', mkoa: 'Mbeya' },
  // MOROGORO
  { code: 'SUA',      name: 'Sokoine University of Agriculture - Edward Moringe (Makao Makuu)', mkoa: 'Morogoro' },
  { code: 'SUA-SMC',  name: 'Sokoine University of Agriculture - Solomon Mahlangu', mkoa: 'Morogoro' },
  { code: 'MU',       name: 'Mzumbe University (Makao Makuu)', mkoa: 'Morogoro' },
  { code: 'OUT-MOR',  name: 'Open University of Tanzania - Morogoro', mkoa: 'Morogoro' },
  // MTWARA
  { code: 'MUST-MTW', name: 'Mbeya University of Science and Technology - Mtwara', mkoa: 'Mtwara' },
  { code: 'OUT-MTW',  name: 'Open University of Tanzania - Mtwara', mkoa: 'Mtwara' },
  // MWANZA
  { code: 'ARU-MWZ',  name: 'Ardhi University - Mwanza (Sengerema)', mkoa: 'Mwanza' },
  { code: 'OUT-MWZ',  name: 'Open University of Tanzania - Mwanza', mkoa: 'Mwanza' },
  // NJOMBE
  { code: 'UDOM-NJO', name: 'University of Dodoma - Njombe', mkoa: 'Njombe' },
  { code: 'OUT-NJO',  name: 'Open University of Tanzania - Njombe', mkoa: 'Njombe' },
  // PWANI
  { code: 'MUHAS-BAG', name: 'Muhimbili University of Health and Allied Sciences - Bagamoyo', mkoa: 'Pwani' },
  { code: 'OUT-PWA',   name: 'Open University of Tanzania - Pwani', mkoa: 'Pwani' },
  // RUKWA
  { code: 'MUST-RUK', name: 'Mbeya University of Science and Technology - Rukwa', mkoa: 'Rukwa' },
  { code: 'OUT-RUK',  name: 'Open University of Tanzania - Rukwa', mkoa: 'Rukwa' },
  // RUVUMA
  { code: 'SUA-TUN',  name: 'Sokoine University of Agriculture - Tunduru', mkoa: 'Ruvuma' },
  { code: 'SUA-MBI',  name: 'Sokoine University of Agriculture - Mbinga', mkoa: 'Ruvuma' },
  { code: 'SUA-IFG',  name: 'Sokoine University of Agriculture - Ifinga', mkoa: 'Ruvuma' },
  { code: 'OUT-RUV',  name: 'Open University of Tanzania - Ruvuma', mkoa: 'Ruvuma' },
  { code: 'OUT-TUN',  name: 'Open University of Tanzania - Tunduru', mkoa: 'Ruvuma' },
  // SHINYANGA
  { code: 'KICoB',    name: 'Kizumbi Institute of Co-operative and Business Education', mkoa: 'Shinyanga' },
  { code: 'OUT-SHI',  name: 'Open University of Tanzania - Shinyanga', mkoa: 'Shinyanga' },
  { code: 'OUT-KAH',  name: 'Open University of Tanzania - Kahama', mkoa: 'Shinyanga' },
  // SIMIYU
  { code: 'OUT-SIM', name: 'Open University of Tanzania - Simiyu', mkoa: 'Simiyu' },
  // SINGIDA
  { code: 'OUT-SIN', name: 'Open University of Tanzania - Singida', mkoa: 'Singida' },
  // SONGWE
  { code: 'OUT-SON', name: 'Open University of Tanzania - Songwe', mkoa: 'Songwe' },
  // TABORA
  { code: 'MNUAT-TAB',  name: 'Mwalimu Nyerere University of Agriculture and Technology - Tabora', mkoa: 'Tabora' },
  { code: 'UDSM-MRI-NZ',name: 'University of Dar es Salaam Mineral Resources Institute - Nzega', mkoa: 'Tabora' },
  { code: 'OUT-TAB',    name: 'Open University of Tanzania - Tabora', mkoa: 'Tabora' },
  // TANGA
  { code: 'MU-TAN',    name: 'Mzumbe University - Tanga (Kilindi)', mkoa: 'Tanga' },
  { code: 'SUA-MAZ',   name: 'Sokoine University of Agriculture - Mazumbai (Lushoto)', mkoa: 'Tanga' },
  { code: 'OUT-TAN',   name: 'Open University of Tanzania - Tanga', mkoa: 'Tanga' },
  { code: 'OUT-HAN',   name: 'Open University of Tanzania - Handeni', mkoa: 'Tanga' },
  // ZANZIBAR - UNGUJA
  { code: 'SUZA',      name: 'State University of Zanzibar - Tunguu (Makao Makuu)', mkoa: 'Zanzibar' },
  { code: 'SUZA-NKR',  name: 'State University of Zanzibar - Nkrumah (Beit el Ras)', mkoa: 'Zanzibar' },
  { code: 'SUZA-VUG',  name: 'State University of Zanzibar - Vuga', mkoa: 'Zanzibar' },
  { code: 'SUZA-CHW',  name: 'State University of Zanzibar - Chwaka', mkoa: 'Zanzibar' },
  { code: 'SUZA-MBW',  name: 'State University of Zanzibar - Mbweni', mkoa: 'Zanzibar' },
  { code: 'SUZA-MAR',  name: 'State University of Zanzibar - Maruhubi', mkoa: 'Zanzibar' },
  { code: 'SUZA-KIZ',  name: 'State University of Zanzibar - Kizimbani', mkoa: 'Zanzibar' },
  { code: 'SUZA-KLM',  name: 'State University of Zanzibar - Kilimani', mkoa: 'Zanzibar' },
  { code: 'IMS',       name: 'Institute of Marine Sciences', mkoa: 'Zanzibar' },
  { code: 'OUT-ZAN',   name: 'Open University of Tanzania - Zanzibar', mkoa: 'Zanzibar' },
  // ZANZIBAR - PEMBA
  { code: 'SUZA-PMB', name: 'State University of Zanzibar - Benjamin Mkapa (Mchangamdogo)', mkoa: 'Pemba' },
  { code: 'OUT-PMB',  name: 'Open University of Tanzania - Pemba', mkoa: 'Pemba' },
];

/* ─── NACTVET — Vyuo vya Kati vya Serikali (212) ─── */
export const NACTVET: Inst[] = [
  // ARUSHA
  { code: 'ATC',   name: 'Arusha Technical College', mkoa: 'Arusha' },
  { code: 'CEDHA', name: 'Centre for Educational Development in Health Arusha', mkoa: 'Arusha' },
  { code: 'FTI',   name: 'Forestry Training Institute Olmotonyi', mkoa: 'Arusha' },
  { code: 'HORTI', name: 'Horticultural Research and Training Institute Tengeru', mkoa: 'Arusha' },
  { code: 'IAA',   name: 'Institute of Accountancy Arusha (Makao Makuu)', mkoa: 'Arusha' },
  { code: 'LITA-TEN', name: 'Livestock Training Agency - Tengeru', mkoa: 'Arusha' },
  { code: 'CDTI-MON', name: 'Community Development Training Institute - Monduli', mkoa: 'Arusha' },
  { code: 'NCT-ARU',  name: 'National College of Tourism - Arusha', mkoa: 'Arusha' },
  { code: 'TGC',      name: 'Tanzania Gemological Centre', mkoa: 'Arusha' },
  { code: 'TICD',     name: 'Tengeru Institute of Community Development', mkoa: 'Arusha' },
  { code: 'TC-MON',   name: 'Monduli Teachers College', mkoa: 'Arusha' },
  { code: 'TC-PAT',   name: 'Patandi Teachers College', mkoa: 'Arusha' },
  // DAR ES SALAAM
  { code: 'BANDARI',  name: 'Bandari College', mkoa: 'Dar es Salaam' },
  { code: 'CATC',     name: 'Civil Aviation Training Centre', mkoa: 'Dar es Salaam' },
  { code: 'CBE',      name: 'College of Business Education (Makao Makuu)', mkoa: 'Dar es Salaam' },
  { code: 'DIT',      name: 'Dar es Salaam Institute of Technology (Makao Makuu)', mkoa: 'Dar es Salaam' },
  { code: 'DMI',      name: 'Dar es Salaam Maritime Institute', mkoa: 'Dar es Salaam' },
  { code: 'DPA',      name: 'Dar es Salaam Police Academy', mkoa: 'Dar es Salaam' },
  { code: 'CFR',      name: 'Dr. Salim Ahmed Salim Centre for Foreign Relations', mkoa: 'Dar es Salaam' },
  { code: 'EASTC',    name: 'Eastern Africa Statistical Training Centre', mkoa: 'Dar es Salaam' },
  { code: 'FRTI',     name: 'Fire and Rescue Training Institute', mkoa: 'Dar es Salaam' },
  { code: 'IAA-DSM',  name: 'Institute of Accountancy Arusha - Dar es Salaam', mkoa: 'Dar es Salaam' },
  { code: 'IAE',      name: 'Institute of Adult Education (Makao Makuu)', mkoa: 'Dar es Salaam' },
  { code: 'IFM',      name: 'Institute of Finance Management (Makao Makuu)', mkoa: 'Dar es Salaam' },
  { code: 'ISW',      name: 'Institute of Social Work (Makao Makuu)', mkoa: 'Dar es Salaam' },
  { code: 'ITA',      name: 'Institute of Tax Administration', mkoa: 'Dar es Salaam' },
  { code: 'LST',      name: 'Law School of Tanzania', mkoa: 'Dar es Salaam' },
  { code: 'LITA-TEM', name: 'Livestock Training Agency - Temeke', mkoa: 'Dar es Salaam' },
  { code: 'LUGALO',   name: 'Lugalo Military Medical School', mkoa: 'Dar es Salaam' },
  { code: 'CHAS-MUH', name: 'Muhimbili College of Health and Allied Sciences', mkoa: 'Dar es Salaam' },
  { code: 'NCT-TEM',  name: 'National College of Tourism - Temeke', mkoa: 'Dar es Salaam' },
  { code: 'NCT-BUS',  name: 'National College of Tourism - Bustani', mkoa: 'Dar es Salaam' },
  { code: 'NIT',      name: 'National Institute of Transport', mkoa: 'Dar es Salaam' },
  { code: 'SLADS',    name: 'School of Library, Archives and Documentation Studies', mkoa: 'Dar es Salaam' },
  { code: 'TCTA',     name: 'Tanzania Correctional Training Academy', mkoa: 'Dar es Salaam' },
  { code: 'TIA',      name: 'Tanzania Institute of Accountancy (Makao Makuu)', mkoa: 'Dar es Salaam' },
  { code: 'TPSC-DSM', name: 'Tanzania Public Service College - Dar es Salaam', mkoa: 'Dar es Salaam' },
  { code: 'MNMA',     name: 'Mwalimu Nyerere Memorial Academy (Makao Makuu)', mkoa: 'Dar es Salaam' },
  { code: 'UCC',      name: 'University of Dar es Salaam Computing Centre', mkoa: 'Dar es Salaam' },
  { code: 'WI',       name: 'Water Institute (Makao Makuu)', mkoa: 'Dar es Salaam' },
  // DODOMA
  { code: 'IHAS-BMI',  name: 'Benjamin Mkapa Institute of Health and Allied Sciences', mkoa: 'Dodoma' },
  { code: 'CBE-DOD',   name: 'College of Business Education - Dodoma', mkoa: 'Dodoma' },
  { code: 'IHAS-DOD',  name: 'Dodoma Institute of Health and Allied Sciences', mkoa: 'Dodoma' },
  { code: 'IAA-DOD',   name: 'Institute of Accountancy Arusha - Dodoma', mkoa: 'Dodoma' },
  { code: 'IFM-DOD',   name: 'Institute of Finance Management - Dodoma', mkoa: 'Dodoma' },
  { code: 'IRDP',      name: 'Institute of Rural Development Planning (Makao Makuu)', mkoa: 'Dodoma' },
  { code: 'KONDOA-SN', name: 'Kondoa School of Nursing', mkoa: 'Dodoma' },
  { code: 'LITA-MPW',  name: 'Livestock Training Agency - Mpwapwa', mkoa: 'Dodoma' },
  { code: 'LGTI-HOM',  name: 'Local Government Training Institute - Hombolo (Makao Makuu)', mkoa: 'Dodoma' },
  { code: 'LGTI-DOD',  name: 'Local Government Training Institute - Dodoma Mjini', mkoa: 'Dodoma' },
  { code: 'MRI',       name: 'Mineral Resources Institute (Madini)', mkoa: 'Dodoma' },
  { code: 'IHAS-MPW',  name: 'Mpwapwa Institute of Health and Allied Sciences', mkoa: 'Dodoma' },
  { code: 'UCC-DOD',   name: 'University of Dar es Salaam Computing Centre - Dodoma', mkoa: 'Dodoma' },
  { code: 'TC-BUS',    name: 'Bustani Teachers College', mkoa: 'Dodoma' },
  { code: 'TC-MPW',    name: 'Mpwapwa Teachers College', mkoa: 'Dodoma' },
  // GEITA
  { code: 'IHAS-CHA',  name: 'Chato Institute of Health and Allied Sciences', mkoa: 'Geita' },
  { code: 'GEITA-SN',  name: 'Geita School of Nursing', mkoa: 'Geita' },
  { code: 'IAA-BUK',   name: 'Institute of Accountancy Arusha - Bukombe', mkoa: 'Geita' },
  { code: 'IFM-GEI',   name: 'Institute of Finance Management - Chato', mkoa: 'Geita' },
  // IRINGA
  { code: 'CHAS-MAF',  name: 'Mafinga College of Health and Allied Sciences', mkoa: 'Iringa' },
  { code: 'PHCI',      name: 'Primary Health Care Institute', mkoa: 'Iringa' },
  { code: 'CDTI-RUA',  name: 'Community Development Training Institute - Ruaha', mkoa: 'Iringa' },
  { code: 'CDTI-RUN',  name: 'Community Development Training Institute - Rungemba', mkoa: 'Iringa' },
  { code: 'TC-KLE',    name: 'Kleruu Teachers College', mkoa: 'Iringa' },
  // KAGERA
  { code: 'KAGEMU',    name: 'Kagemu School of Environmental Health Sciences', mkoa: 'Kagera' },
  { code: 'MATI-MAR',  name: 'Ministry of Agriculture Training Institute - Maruku', mkoa: 'Kagera' },
  { code: 'TC-KAT',    name: 'Katoke Teachers College', mkoa: 'Kagera' },
  // KATAVI
  { code: 'CHAS-MPA',  name: 'Mpanda College of Health and Allied Sciences', mkoa: 'Katavi' },
  // KIGOMA
  { code: 'COTC-KIG',  name: 'Clinical Officers Training Centre - Kigoma', mkoa: 'Kigoma' },
  { code: 'COTC-KIB',  name: 'Clinical Officers Training Centre - Kibondo', mkoa: 'Kigoma' },
  { code: 'KIBONDO-SN',name: 'Kibondo School of Nursing', mkoa: 'Kigoma' },
  { code: 'FETA-KIG',  name: 'Fisheries Education and Training Agency - Kigoma', mkoa: 'Kigoma' },
  { code: 'MATI-MUB',  name: 'Ministry of Agriculture Training Institute - Mubondo', mkoa: 'Kigoma' },
  { code: 'NMTC',      name: 'National Meteorological Training Centre', mkoa: 'Kigoma' },
  { code: 'TIA-KIG',   name: 'Tanzania Institute of Accountancy - Kigoma', mkoa: 'Kigoma' },
  { code: 'TC-KAB',    name: 'Kabanga Teachers College', mkoa: 'Kigoma' },
  { code: 'TC-KAS',    name: 'Kasulu Teachers College', mkoa: 'Kigoma' },
  // KILIMANJARO
  { code: 'CAWM',      name: 'College of African Wildlife Management - Mweka', mkoa: 'Kilimanjaro' },
  { code: 'FITI',      name: 'Forest Industries Training Institute', mkoa: 'Kilimanjaro' },
  { code: 'ISW-KIS',   name: 'Institute of Social Work - Kisangara', mkoa: 'Kilimanjaro' },
  { code: 'KATC',      name: 'Kilimanjaro Agricultural Training Centre', mkoa: 'Kilimanjaro' },
  { code: 'CHAS-KIL',  name: 'Kilimanjaro College of Health and Allied Sciences', mkoa: 'Kilimanjaro' },
  { code: 'SAME-SN',   name: 'Same School of Nursing', mkoa: 'Kilimanjaro' },
  { code: 'TC-MAN',    name: 'Mandaka Teachers College', mkoa: 'Kilimanjaro' },
  { code: 'TC-MRG',    name: 'Marangu Teachers College', mkoa: 'Kilimanjaro' },
  { code: 'TC-SIN',    name: 'Singachini Teachers College', mkoa: 'Kilimanjaro' },
  // LINDI
  { code: 'CHAS-LIN',  name: 'Lindi College of Health and Allied Sciences', mkoa: 'Lindi' },
  { code: 'NACH-SN',   name: 'Nachingwea School of Nursing', mkoa: 'Lindi' },
  { code: 'TC-NAC',    name: 'Nachingwea Teachers College', mkoa: 'Lindi' },
  // MANYARA
  { code: 'IAA-BAB',   name: 'Institute of Accountancy Arusha - Babati', mkoa: 'Manyara' },
  { code: 'MBULU-SN',  name: 'Mbulu School of Nursing', mkoa: 'Manyara' },
  { code: 'TC-MAM',    name: 'Mamire Teachers College', mkoa: 'Manyara' },
  // MARA
  { code: 'CDTI-BUH',  name: 'Community Development Training Institute - Buhare', mkoa: 'Mara' },
  { code: 'COTC-MUS',  name: 'Clinical Officers Training Centre - Musoma', mkoa: 'Mara' },
  { code: 'TC-BUN',    name: 'Bunda Teachers College', mkoa: 'Mara' },
  { code: 'TC-TAR',    name: 'Tarime Teachers College', mkoa: 'Mara' },
  // MBEYA
  { code: 'ADEM-MBY',  name: 'Agency for the Development of Educational Management - Mbeya', mkoa: 'Mbeya' },
  { code: 'CBE-MBY',   name: 'College of Business Education - Mbeya', mkoa: 'Mbeya' },
  { code: 'CDTI-UYO',  name: 'Community Development Training Institute - Uyole', mkoa: 'Mbeya' },
  { code: 'KIWIRA',    name: 'Kiwira Prisons Staff College', mkoa: 'Mbeya' },
  { code: 'CHAS-MBY',  name: 'Mbeya College of Health and Allied Sciences', mkoa: 'Mbeya' },
  { code: 'MATI-IGU',  name: 'Ministry of Agriculture Training Institute - Igurusi', mkoa: 'Mbeya' },
  { code: 'MATI-INY',  name: 'Ministry of Agriculture Training Institute - Inyala', mkoa: 'Mbeya' },
  { code: 'MATI-UYO',  name: 'Ministry of Agriculture Training Institute - Uyole', mkoa: 'Mbeya' },
  { code: 'TIA-MBY',   name: 'Tanzania Institute of Accountancy - Mbeya', mkoa: 'Mbeya' },
  { code: 'TPSC-MBY',  name: 'Tanzania Public Service College - Mbeya', mkoa: 'Mbeya' },
  { code: 'TUKUYU-SN', name: 'Tukuyu School of Nursing', mkoa: 'Mbeya' },
  { code: 'TC-MPU',    name: 'Mpuguso Teachers College', mkoa: 'Mbeya' },
  { code: 'TC-TUK',    name: 'Tukuyu Teachers College', mkoa: 'Mbeya' },
  // MOROGORO
  { code: 'ARIMO',     name: 'Ardhi Institute Morogoro', mkoa: 'Morogoro' },
  { code: 'IAE-MOR',   name: 'Institute of Adult Education - Morogoro', mkoa: 'Morogoro' },
  { code: 'ICT',       name: 'Institute of Construction Technology', mkoa: 'Morogoro' },
  { code: 'COTC-KIL',  name: 'Clinical Officers Training Centre - Kilosa', mkoa: 'Morogoro' },
  { code: 'LITA-MOR',  name: 'Livestock Training Agency - Morogoro', mkoa: 'Morogoro' },
  { code: 'MATI-ILO',  name: 'Ministry of Agriculture Training Institute - Ilonga', mkoa: 'Morogoro' },
  { code: 'MAS',       name: 'Military Aviation School', mkoa: 'Morogoro' },
  { code: 'MCHS',      name: 'Morogoro College of Health Science', mkoa: 'Morogoro' },
  { code: 'NSI',       name: 'National Sugar Institute - Kidatu', mkoa: 'Morogoro' },
  { code: 'TIRTEC-MOR',name: 'Tanzania Institute of Rail Technology - Morogoro', mkoa: 'Morogoro' },
  { code: 'TC-DAK',    name: 'Dakawa Teachers College', mkoa: 'Morogoro' },
  { code: 'TC-ILO',    name: 'Ilonga Teachers College', mkoa: 'Morogoro' },
  { code: 'TC-MHO',    name: 'Mhonda Teachers College', mkoa: 'Morogoro' },
  { code: 'TC-MOR',    name: 'Morogoro Teachers College', mkoa: 'Morogoro' },
  // MTWARA
  { code: 'CHAS-MAS',  name: 'Masasi College of Health and Allied Sciences', mkoa: 'Mtwara' },
  { code: 'CHAS-MTW',  name: 'Mtwara College of Health and Allied Sciences', mkoa: 'Mtwara' },
  { code: 'MATI-MTW',  name: 'Ministry of Agriculture Training Institute - Mtwara', mkoa: 'Mtwara' },
  { code: 'NEWALA-SN', name: 'Newala School of Nursing', mkoa: 'Mtwara' },
  { code: 'TIA-MTW',   name: 'Tanzania Institute of Accountancy - Mtwara', mkoa: 'Mtwara' },
  { code: 'TPSC-MTW',  name: 'Tanzania Public Service College - Mtwara', mkoa: 'Mtwara' },
  { code: 'TC-KIT',    name: 'Kitangali Teachers College', mkoa: 'Mtwara' },
  // MWANZA
  { code: 'ADEM-MWZ',  name: 'Agency for the Development of Educational Management - Mwanza', mkoa: 'Mwanza' },
  { code: 'BOT',       name: 'Bank of Tanzania Academy', mkoa: 'Mwanza' },
  { code: 'CBE-MWZ',   name: 'College of Business Education - Mwanza', mkoa: 'Mwanza' },
  { code: 'DIT-MWZ',   name: 'Dar es Salaam Institute of Technology - Mwanza', mkoa: 'Mwanza' },
  { code: 'FETA-NYE',  name: 'Fisheries Education and Training Agency - Nyegezi', mkoa: 'Mwanza' },
  { code: 'IAE-MWZ',   name: 'Institute of Adult Education - Mwanza', mkoa: 'Mwanza' },
  { code: 'IFM-MWZ',   name: 'Institute of Finance Management - Mwanza', mkoa: 'Mwanza' },
  { code: 'IRDP-MWZ',  name: 'Institute of Rural Development Planning - Mwanza', mkoa: 'Mwanza' },
  { code: 'LITA-MAB',  name: 'Livestock Training Agency - Mabuki', mkoa: 'Mwanza' },
  { code: 'MALYA',     name: 'Malya College of Sports Development', mkoa: 'Mwanza' },
  { code: 'MATI-UKI',  name: 'Ministry of Agriculture Training Institute - Ukiriguru', mkoa: 'Mwanza' },
  { code: 'MCMS-MWZ',  name: 'Military College of Medical Sciences - Mwanza', mkoa: 'Mwanza' },
  { code: 'CDTTI-MIS', name: 'Community Development Technical Training Institute - Misungwi', mkoa: 'Mwanza' },
  { code: 'CHAS-MWZ',  name: 'Mwanza College of Health and Allied Sciences', mkoa: 'Mwanza' },
  { code: 'NCT-MWZ',   name: 'National College of Tourism - Mwanza', mkoa: 'Mwanza' },
  { code: 'NGUDU-EHS', name: 'Ngudu School of Environmental Health Sciences', mkoa: 'Mwanza' },
  { code: 'PWTI',      name: 'Pasiansi Wildlife Training Institute', mkoa: 'Mwanza' },
  { code: 'TIA-MWZ',   name: 'Tanzania Institute of Accountancy - Mwanza', mkoa: 'Mwanza' },
  { code: 'TC-BUT',    name: 'Butimba Teachers College', mkoa: 'Mwanza' },
  { code: 'TC-MUR',    name: 'Murutunguru Teachers College', mkoa: 'Mwanza' },
  // NJOMBE
  { code: 'NJIHAS',    name: 'Njombe Institute of Health and Allied Sciences', mkoa: 'Njombe' },
  { code: 'TC-TAN',    name: 'Tandala Teachers College', mkoa: 'Njombe' },
  // PWANI
  { code: 'ADEM-BAG',  name: 'Agency for the Development of Educational Management - Bagamoyo (Makao Makuu)', mkoa: 'Pwani' },
  { code: 'BAG-SN',    name: 'Bagamoyo School of Nursing', mkoa: 'Pwani' },
  { code: 'FETA-MBG',  name: 'Fisheries Education and Training Agency - Mbegani', mkoa: 'Pwani' },
  { code: 'CHAS-KIB',  name: 'Kibaha College of Health and Allied Sciences', mkoa: 'Pwani' },
  { code: 'SLADS-BAG', name: 'School of Library, Archives and Documentation Studies - Bagamoyo', mkoa: 'Pwani' },
  { code: 'TaSUBa',    name: 'Taasisi ya Sanaa na Utamaduni Bagamoyo', mkoa: 'Pwani' },
  { code: 'TC-VIK',    name: 'Vikindu Teachers College', mkoa: 'Pwani' },
  // RUKWA
  { code: 'CHAS-SUM',  name: 'Sumbawanga College of Health and Allied Sciences', mkoa: 'Rukwa' },
  { code: 'TC-SUM',    name: 'Sumbawanga Teachers College', mkoa: 'Rukwa' },
  // RUVUMA
  { code: 'CBCTC',     name: 'Community Based Conservation Training Centre - Likuyu Sekamaganga', mkoa: 'Ruvuma' },
  { code: 'IAA-SON',   name: 'Institute of Accountancy Arusha - Songea', mkoa: 'Ruvuma' },
  { code: 'IAE-SON',   name: 'Institute of Adult Education - Songea', mkoa: 'Ruvuma' },
  { code: 'LITA-MAD',  name: 'Livestock Training Agency - Madaba', mkoa: 'Ruvuma' },
  { code: 'CDTI-MLA',  name: 'Community Development Training Institute - Mlale', mkoa: 'Ruvuma' },
  { code: 'CHAS-SON',  name: 'Songea College of Health and Allied Sciences', mkoa: 'Ruvuma' },
  { code: 'TC-SON',    name: 'Songea Teachers College', mkoa: 'Ruvuma' },
  // SHINYANGA
  { code: 'KAH-SN',   name: 'Kahama School of Nursing', mkoa: 'Shinyanga' },
  { code: 'LGTI-SHI', name: 'Local Government Training Institute - Shinyanga', mkoa: 'Shinyanga' },
  { code: 'TC-SHI',   name: 'Shinyanga Teachers College', mkoa: 'Shinyanga' },
  // SIMIYU
  { code: 'COTC-MAS', name: 'Clinical Officers Training Centre - Maswa', mkoa: 'Simiyu' },
  { code: 'IFM-SIM',  name: 'Institute of Finance Management - Simiyu', mkoa: 'Simiyu' },
  // SINGIDA
  { code: 'KIOMBOI-SN',name: 'Kiomboi School of Nursing', mkoa: 'Singida' },
  { code: 'CHAS-SIG',  name: 'Singida College of Health Sciences and Technology', mkoa: 'Singida' },
  { code: 'TIA-SIG',   name: 'Tanzania Institute of Accountancy - Singida', mkoa: 'Singida' },
  { code: 'TPSC-SIG',  name: 'Tanzania Public Service College - Singida', mkoa: 'Singida' },
  { code: 'WI-SIG',    name: 'Water Institute - Singida', mkoa: 'Singida' },
  { code: 'TC-KIN',    name: 'Kinampanda Teachers College', mkoa: 'Singida' },
  // SONGWE
  { code: 'DIT-MYU',  name: 'Dar es Salaam Institute of Technology - Myunga', mkoa: 'Songwe' },
  { code: 'MBOZI-SN', name: 'Mbozi School of Nursing', mkoa: 'Songwe' },
  // TABORA
  { code: 'ARITA',     name: 'Ardhi Institute Tabora', mkoa: 'Tabora' },
  { code: 'BTI',       name: 'Beekeeping Training Institute', mkoa: 'Tabora' },
  { code: 'MATI-TUM',  name: 'Ministry of Agriculture Training Institute - Tumbi', mkoa: 'Tabora' },
  { code: 'NZEGA-SN',  name: 'Nzega Nursing School', mkoa: 'Tabora' },
  { code: 'CHAS-TAB',  name: 'Tabora College of Health and Allied Sciences', mkoa: 'Tabora' },
  { code: 'TIRTEC-TAB',name: 'Tanzania Institute of Rail Technology - Tabora', mkoa: 'Tabora' },
  { code: 'TPSC-TAB',  name: 'Tanzania Public Service College - Tabora', mkoa: 'Tabora' },
  { code: 'TC-NDA',    name: 'Ndala Teachers College', mkoa: 'Tabora' },
  { code: 'TC-TAB',    name: 'Tabora Teachers College', mkoa: 'Tabora' },
  // TANGA
  { code: 'IJA',       name: 'Institute of Judicial Administration - Lushoto', mkoa: 'Tanga' },
  { code: 'KOR-SN',    name: 'Korogwe School of Nursing', mkoa: 'Tanga' },
  { code: 'LITA-BUH',  name: 'Livestock Training Agency - Buhuri', mkoa: 'Tanga' },
  { code: 'CDTTI-MAB', name: 'Community Development Technical Training Institute - Mabughai', mkoa: 'Tanga' },
  { code: 'MATI-MLI',  name: 'Ministry of Agriculture Training Institute - Mlingano', mkoa: 'Tanga' },
  { code: 'CHAS-MUH-T',name: 'Muheza College of Health and Allied Sciences', mkoa: 'Tanga' },
  { code: 'SAD',       name: 'School of Air Defence', mkoa: 'Tanga' },
  { code: 'CHAS-TAN',  name: 'Tanga College of Health and Allied Sciences', mkoa: 'Tanga' },
  { code: 'TIA-TAN',   name: 'Tanzania Institute of Accountancy - Tanga', mkoa: 'Tanga' },
  { code: 'TPSC-TAN',  name: 'Tanzania Public Service College - Tanga', mkoa: 'Tanga' },
  { code: 'TC-KOR',    name: 'Korogwe Teachers College', mkoa: 'Tanga' },
  // ZANZIBAR - UNGUJA
  { code: 'IFM-ZAN',  name: 'Institute of Finance Management - Zanzibar', mkoa: 'Zanzibar' },
  { code: 'IPA',       name: 'Institute of Public Administration (Makao Makuu)', mkoa: 'Zanzibar' },
  { code: 'JKU',       name: 'JKU School of Engineering and Allied Sciences', mkoa: 'Zanzibar' },
  { code: 'KIST',      name: 'Karume Institute of Science and Technology (Makao Makuu)', mkoa: 'Zanzibar' },
  { code: 'MCMS-ZAN',  name: 'Military College of Medical Sciences - Zanzibar', mkoa: 'Zanzibar' },
  { code: 'MNMA-ZAN',  name: 'Mwalimu Nyerere Memorial Academy - Zanzibar', mkoa: 'Zanzibar' },
  { code: 'TIA-ZAN',   name: 'Tanzania Institute of Accountancy - Zanzibar', mkoa: 'Zanzibar' },
  { code: 'ZLRC',      name: 'Zanzibar Law Resource Centre', mkoa: 'Zanzibar' },
  // ZANZIBAR - PEMBA
  { code: 'IPA-PMB',  name: 'Institute of Public Administration - Pemba', mkoa: 'Pemba' },
  { code: 'KIST-PMB', name: 'Karume Institute of Science and Technology - Pemba', mkoa: 'Pemba' },
  { code: 'MNMA-PMB', name: 'Mwalimu Nyerere Memorial Academy - Pemba', mkoa: 'Pemba' },
];

/* ─── VETA — Vyuo vya Ufundi Stadi (80) ─── */
export const VETA: Inst[] = [
  // ARUSHA
  { code: 'ARU-VTC',   name: 'Arusha Vocational Training Centre', mkoa: 'Arusha' },
  { code: 'VHTTI',     name: 'VETA Hotel and Tourism Training Institute', mkoa: 'Arusha' },
  { code: 'KAR-DVTC',  name: 'Karatu District Vocational Training Centre', mkoa: 'Arusha' },
  { code: 'LON-DVTC',  name: 'Longido District Vocational Training Centre', mkoa: 'Arusha' },
  { code: 'MON-DVTC',  name: 'Monduli District Vocational Training Centre', mkoa: 'Arusha' },
  { code: 'NGO-DVTC',  name: 'Ngorongoro District Vocational Training Centre', mkoa: 'Arusha' },
  // DAR ES SALAAM
  { code: 'DSM-RVTSC', name: 'Dar es Salaam Regional Vocational Training and Services Centre (Chang\'ombe)', mkoa: 'Dar es Salaam' },
  { code: 'KIP-ICT',   name: 'VETA Kipawa Information and Communication Technology Centre', mkoa: 'Dar es Salaam' },
  // DODOMA
  { code: 'DOD-RVTSC', name: 'Dodoma Regional Vocational Training and Services Centre', mkoa: 'Dodoma' },
  { code: 'BAH-DVTC',  name: 'Bahi District Vocational Training Centre', mkoa: 'Dodoma' },
  { code: 'CHE-DVTC',  name: 'Chemba District Vocational Training Centre', mkoa: 'Dodoma' },
  { code: 'KON-DVTC',  name: 'Kongwa District Vocational Training Centre', mkoa: 'Dodoma' },
  // GEITA
  { code: 'GEI-RVTSC', name: 'Geita Regional Vocational Training and Services Centre', mkoa: 'Geita' },
  { code: 'CHA-DVTC',  name: 'Chato District Vocational Training Centre', mkoa: 'Geita' },
  // IRINGA
  { code: 'IRI-RVTSC', name: 'Iringa Regional Vocational Training and Services Centre', mkoa: 'Iringa' },
  { code: 'IRI-DVTC',  name: 'Iringa District Vocational Training Centre', mkoa: 'Iringa' },
  // KAGERA
  { code: 'KAG-RVTSC', name: 'Kagera Regional Vocational Training and Services Centre', mkoa: 'Kagera' },
  { code: 'KAG-VTC',   name: 'Kagera Vocational Training Centre', mkoa: 'Kagera' },
  { code: 'KAR-VTC',   name: 'Karagwe Vocational Training Centre', mkoa: 'Kagera' },
  { code: 'NDO-VTC',   name: 'Ndolage Vocational Training Centre', mkoa: 'Kagera' },
  // KATAVI
  { code: 'MPA-VTC',   name: 'Mpanda Vocational Training Centre', mkoa: 'Katavi' },
  // KIGOMA
  { code: 'KIG-RVTSC', name: 'Kigoma Regional Vocational Training and Services Centre', mkoa: 'Kigoma' },
  { code: 'BUH-DVTC',  name: 'Buhigwe District Vocational Training Centre', mkoa: 'Kigoma' },
  { code: 'KAS-DVTC',  name: 'Kasulu District Vocational Training Centre', mkoa: 'Kigoma' },
  { code: 'NYA-VTC',   name: 'Nyamidaho Vocational Training Centre', mkoa: 'Kigoma' },
  { code: 'UVI-DVTC',  name: 'Uvinza District Vocational Training Centre', mkoa: 'Kigoma' },
  // KILIMANJARO
  { code: 'MOS-RVTSC', name: 'Moshi Regional Vocational Training and Services Centre', mkoa: 'Kilimanjaro' },
  // LINDI
  { code: 'LIN-RVTSC', name: 'Lindi Regional Vocational Training and Services Centre', mkoa: 'Lindi' },
  { code: 'RUA-DVTC',  name: 'Ruangwa District Vocational Training Centre', mkoa: 'Lindi' },
  // MANYARA
  { code: 'MAN-RVTSC', name: 'Manyara Regional Vocational Training and Services Centre', mkoa: 'Manyara' },
  { code: 'GOR-DVTC',  name: 'Gorowa District Vocational Training Centre', mkoa: 'Manyara' },
  { code: 'SIM-VTC',   name: 'Simanjiro Vocational Training Centre', mkoa: 'Manyara' },
  // MARA
  { code: 'MAR-VTC',   name: 'Mara Vocational Training Centre', mkoa: 'Mara' },
  { code: 'BUT-DVTC',  name: 'Butiama District Vocational Training Centre', mkoa: 'Mara' },
  // MBEYA
  { code: 'MBY-RVTSC', name: 'Mbeya Regional Vocational Training and Services Centre', mkoa: 'Mbeya' },
  { code: 'BUS-DVTC',  name: 'Busokelo District Vocational Training Centre', mkoa: 'Mbeya' },
  { code: 'CHU-DVTC',  name: 'Chunya District Vocational Training Centre', mkoa: 'Mbeya' },
  { code: 'KYE-DVTC',  name: 'Kyela District Vocational Training Centre', mkoa: 'Mbeya' },
  { code: 'MBA-DVTC',  name: 'Mbarali District Vocational Training Centre', mkoa: 'Mbeya' },
  // MOROGORO
  { code: 'KIH-RVTSC', name: 'Kihonda Regional Vocational Training and Services Centre', mkoa: 'Morogoro' },
  { code: 'MVTTC',     name: 'Morogoro Vocational Teachers Training College', mkoa: 'Morogoro' },
  { code: 'DAK-VTC',   name: 'Dakawa Vocational Training Centre', mkoa: 'Morogoro' },
  { code: 'MIK-VTC',   name: 'Mikumi Vocational Training Centre', mkoa: 'Morogoro' },
  { code: 'ULA-DVTC',  name: 'Ulanga District Vocational Training Centre', mkoa: 'Morogoro' },
  // MTWARA
  { code: 'MTW-RVTSC', name: 'Mtwara Regional Vocational Training and Services Centre', mkoa: 'Mtwara' },
  { code: 'KIT-DVTC',  name: 'Kitangali District Vocational Training Centre', mkoa: 'Mtwara' },
  { code: 'MAS-DVTC',  name: 'Masasi District Vocational Training Centre', mkoa: 'Mtwara' },
  // MWANZA
  { code: 'MWZ-RVTSC', name: 'Mwanza Regional Vocational Training and Services Centre', mkoa: 'Mwanza' },
  { code: 'KWI-DVTC',  name: 'Kwimba District Vocational Training Centre', mkoa: 'Mwanza' },
  { code: 'UKE-DVTC',  name: 'Ukerewe District Vocational Training Centre', mkoa: 'Mwanza' },
  // NJOMBE
  { code: 'NJO-RVTSC', name: 'Njombe Regional Vocational Training and Services Centre', mkoa: 'Njombe' },
  { code: 'MAK-DVTC',  name: 'Makete District Vocational Training Centre', mkoa: 'Njombe' },
  { code: 'WAN-DVTC',  name: 'Wanging\'ombe District Vocational Training Centre', mkoa: 'Njombe' },
  // PWANI
  { code: 'PWA-RVTSC', name: 'Pwani Regional Vocational Training and Services Centre (Kibaha)', mkoa: 'Pwani' },
  { code: 'MAF-DVTC',  name: 'Mafia District Vocational Training Centre', mkoa: 'Pwani' },
  { code: 'RUF-DVTC',  name: 'Rufiji District Vocational Training Centre', mkoa: 'Pwani' },
  // RUKWA
  { code: 'RUK-RVTSC', name: 'Rukwa Regional Vocational Training and Services Centre', mkoa: 'Rukwa' },
  { code: 'NKA-DVTC',  name: 'Nkasi District Vocational Training Centre', mkoa: 'Rukwa' },
  // RUVUMA
  { code: 'SON-VTC',   name: 'Songea Vocational Training Centre', mkoa: 'Ruvuma' },
  { code: 'NAM-DVTC',  name: 'Namtumbo District Vocational Training Centre', mkoa: 'Ruvuma' },
  { code: 'NYA-DVTC',  name: 'Nyasa District Vocational Training Centre', mkoa: 'Ruvuma' },
  // SHINYANGA
  { code: 'SHI-VTC',   name: 'Shinyanga Vocational Training Centre', mkoa: 'Shinyanga' },
  { code: 'KIS-DVTC',  name: 'Kishapu District Vocational Training Centre', mkoa: 'Shinyanga' },
  // SIMIYU
  { code: 'SIM-RVTSC', name: 'Simiyu Regional Vocational Training and Services Centre', mkoa: 'Simiyu' },
  { code: 'KAN-VTC',   name: 'Kanadi Vocational Training Centre', mkoa: 'Simiyu' },
  // SINGIDA
  { code: 'SIN-VTC',   name: 'Singida Vocational Training Centre', mkoa: 'Singida' },
  { code: 'IKU-DVTC',  name: 'Ikungi District Vocational Training Centre', mkoa: 'Singida' },
  // SONGWE
  { code: 'ILE-DVTC',  name: 'Ileje District Vocational Training Centre', mkoa: 'Songwe' },
  // TABORA
  { code: 'TAB-RVTSC', name: 'Tabora Regional Vocational Training and Services Centre', mkoa: 'Tabora' },
  { code: 'IGU-DVTC',  name: 'Igunga District Vocational Training Centre', mkoa: 'Tabora' },
  { code: 'ULY-VTC',   name: 'Ulyankulu Vocational Training Centre', mkoa: 'Tabora' },
  { code: 'URA-DVTC',  name: 'Urambo District Vocational Training Centre', mkoa: 'Tabora' },
  { code: 'UYU-DVTC',  name: 'Uyui District Vocational Training Centre', mkoa: 'Tabora' },
  // TANGA
  { code: 'TAN-RVTSC', name: 'Tanga Regional Vocational Training and Services Centre', mkoa: 'Tanga' },
  { code: 'KIL-DVTC',  name: 'Kilindi District Vocational Training Centre', mkoa: 'Tanga' },
  { code: 'KOG-DVTC',  name: 'Korogwe District Vocational Training Centre', mkoa: 'Tanga' },
  { code: 'LUS-DVTC',  name: 'Lushoto District Vocational Training Centre', mkoa: 'Tanga' },
  { code: 'MAB-VTC',   name: 'Mabalanga Vocational Training Centre', mkoa: 'Tanga' },
  { code: 'MKI-DVTC',  name: 'Mkinga District Vocational Training Centre', mkoa: 'Tanga' },
  { code: 'PAN-DVTC',  name: 'Pangani District Vocational Training Centre', mkoa: 'Tanga' },
  // VETA haina vyuo Zanzibar
];

/* ─── Helpers ─── */

export function getInstByMkoa(list: Inst[], mkoa: string): Inst[] {
  const lower = mkoa.toLowerCase();
  return list.filter((i) => i.mkoa.toLowerCase() === lower);
}

export function getMikoa(list: Inst[]): string[] {
  return Array.from(new Set(list.map((i) => i.mkoa))).sort();
}

export const MIKOA_TCU    = getMikoa(TCU);
export const MIKOA_NACTVET = getMikoa(NACTVET);
export const MIKOA_VETA   = getMikoa(VETA);
