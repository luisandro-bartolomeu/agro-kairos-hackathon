export const PROVINCIAS = ['Huambo', 'Bié', 'Huíla'];

export const PROVINCIA_ISO = { Huambo: 'AO-HUA', 'Bié': 'AO-BIE', 'Huíla': 'AO-HUI' };

export const MUNICIPIOS = [
  { nome: 'Huambo', provincia: 'Huambo', latitude: -12.776, longitude: 15.739 },
  { nome: 'Bailundo', provincia: 'Huambo', latitude: -12.19, longitude: 15.86 },
  { nome: 'Caála', provincia: 'Huambo', latitude: -12.85, longitude: 15.56 },
  { nome: 'Catchiungo', provincia: 'Huambo', latitude: -12.55, longitude: 15.62 },
  { nome: 'Chicala-Choloanga', provincia: 'Huambo', latitude: -12.25, longitude: 15.4 },
  { nome: 'Chinjenje', provincia: 'Huambo', latitude: -12.4, longitude: 14.97 },
  { nome: 'Ecunha', provincia: 'Huambo', latitude: -12.96, longitude: 15.21 },
  { nome: 'Londuimbali', provincia: 'Huambo', latitude: -12.3, longitude: 15.7 },
  { nome: 'Longonjo', provincia: 'Huambo', latitude: -12.9, longitude: 15.26 },
  { nome: 'Mungo', provincia: 'Huambo', latitude: -11.95, longitude: 15.55 },
  { nome: 'Ucuma', provincia: 'Huambo', latitude: -11.4, longitude: 15.4 },
  { nome: 'Kuito', provincia: 'Bié', latitude: -12.38, longitude: 16.94 },
  { nome: 'Andulo', provincia: 'Bié', latitude: -11.47, longitude: 16.71 },
  { nome: 'Camacupa', provincia: 'Bié', latitude: -12.0, longitude: 17.48 },
  { nome: 'Catabola', provincia: 'Bié', latitude: -12.15, longitude: 17.28 },
  { nome: 'Chinguar', provincia: 'Bié', latitude: -12.55, longitude: 16.33 },
  { nome: 'Chitembo', provincia: 'Bié', latitude: -13.5, longitude: 16.77 },
  { nome: 'Cuemba', provincia: 'Bié', latitude: -12.15, longitude: 18.1 },
  { nome: 'Cunhinga', provincia: 'Bié', latitude: -12.9, longitude: 17.75 },
  { nome: 'Nharea', provincia: 'Bié', latitude: -12.2, longitude: 16.9 },
  { nome: 'Lubango', provincia: 'Huíla', latitude: -14.92, longitude: 13.49 },
  { nome: 'Caconda', provincia: 'Huíla', latitude: -13.73, longitude: 15.07 },
  { nome: 'Cacula', provincia: 'Huíla', latitude: -14.57, longitude: 14.06 },
  { nome: 'Caluquembe', provincia: 'Huíla', latitude: -13.78, longitude: 14.68 },
  { nome: 'Chiange', provincia: 'Huíla', latitude: -15.7, longitude: 13.85 },
  { nome: 'Chibia', provincia: 'Huíla', latitude: -15.2, longitude: 13.7 },
  { nome: 'Chicomba', provincia: 'Huíla', latitude: -13.7, longitude: 14.9 },
  { nome: 'Chipindo', provincia: 'Huíla', latitude: -13.83, longitude: 15.8 },
  { nome: 'Humpata', provincia: 'Huíla', latitude: -15.0, longitude: 13.37 },
  { nome: 'Jamba', provincia: 'Huíla', latitude: -14.7, longitude: 16.0 },
  { nome: 'Kuvango', provincia: 'Huíla', latitude: -14.47, longitude: 16.3 },
  { nome: 'Matala', provincia: 'Huíla', latitude: -14.73, longitude: 15.0 },
  { nome: 'Quilengues', provincia: 'Huíla', latitude: -14.1, longitude: 14.07 },
];

export const CULTURAS = [
  { id: 'Milho', pt: 'Milho', en: 'Maize' },
  { id: 'Feijão', pt: 'Feijão', en: 'Beans' },
  { id: 'Soja', pt: 'Soja', en: 'Soybean' },
  { id: 'Mandioca', pt: 'Mandioca', en: 'Cassava' },
  { id: 'Arroz', pt: 'Arroz', en: 'Rice' },
];

export const BASELINE_NOVEMBRO = {
  Huambo: {
    chuva_mm: 219.5,
    humidade_raiz: 0.48,
    semana47_pct: 68,
    falsos_inicios_pct: 0,
    falsos_inicios_ocorrencias: 0,
    total_epocas: 24,
    ic90_pct: [0, 14],
  },
  'Bié': {
    chuva_mm: 152.9,
    humidade_raiz: 0.3,
    semana47_pct: 60,
    falsos_inicios_pct: 8,
    falsos_inicios_ocorrencias: 2,
    total_epocas: 24,
    ic90_pct: [2, 26],
  },
  'Huíla': {
    chuva_mm: 137.6,
    humidade_raiz: 0.44,
    semana47_pct: 24,
    falsos_inicios_pct: 38,
    falsos_inicios_ocorrencias: 9,
    total_epocas: 24,
    ic90_pct: [21, 57],
  },
};

export function fallbackProvinces() {
  return PROVINCIAS.map((nome) => ({
    nome,
    total_municipios: MUNICIPIOS.filter((m) => m.provincia === nome).length,
  }));
}

export function fallbackMunicipalities(provincia) {
  return MUNICIPIOS.filter((m) => !provincia || m.provincia === provincia).map((m) => ({ ...m }));
}

export function fallbackCrops(lang = 'pt') {
  return CULTURAS.map((c) => ({ id: c.id, nome: lang === 'en' ? c.en : c.pt }));
}

export function cropLabel(id, lang = 'pt') {
  const crop = CULTURAS.find((c) => c.id === id);
  if (!crop) return id;
  return lang === 'en' ? crop.en : crop.pt;
}

export function findMunicipality(nome) {
  return MUNICIPIOS.find((m) => m.nome === nome) ?? null;
}
