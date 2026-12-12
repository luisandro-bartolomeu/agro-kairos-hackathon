/**
 * Agricultural municipalities per Central Plateau pilot province
 * (matching geoBoundaries Angola ADM2 geometries).
 */

export const MUNICIPALITIES_BY_PROVINCE = {
  Huambo: [
    { id: 'huambo-huambo', label: 'Huambo', value: 'Huambo', isSeat: true },
    { id: 'huambo-bailundo', label: 'Bailundo', value: 'Bailundo' },
    { id: 'huambo-caala', label: 'Caála', value: 'Caála' },
    { id: 'huambo-catchiungo', label: 'Catchiungo', value: 'Catchiungo' },
    { id: 'huambo-ekunha', label: 'Ekunha', value: 'Ekunha' },
    { id: 'huambo-longonjo', label: 'Longonjo', value: 'Longonjo' },
    { id: 'huambo-londuimbale', label: 'Londuimbale', value: 'Londuimbale' },
    { id: 'huambo-mungo', label: 'Mungo', value: 'Mungo' },
    { id: 'huambo-chicala-cholohanga', label: 'Chicala-Cholohanga', value: 'Chicala-Cholohanga' },
    { id: 'huambo-tchinjenje', label: 'Tchinjenje', value: 'Tchinjenje' },
    { id: 'huambo-ukuma', label: 'Ukuma', value: 'Ukuma' },
  ],
  Bié: [
    { id: 'bie-kuito', label: 'Kuito', value: 'Kuito', isSeat: true },
    { id: 'bie-andulo', label: 'Andulo', value: 'Andulo' },
    { id: 'bie-camacupa', label: 'Camacupa', value: 'Camacupa' },
    { id: 'bie-catabola', label: 'Catabola', value: 'Catabola' },
    { id: 'bie-chinguar', label: 'Chinguar', value: 'Chinguar' },
    { id: 'bie-chitembo', label: 'Chitembo', value: 'Chitembo' },
    { id: 'bie-cuemba', label: 'Cuemba', value: 'Cuemba' },
    { id: 'bie-cunhinga', label: 'Cunhinga', value: 'Cunhinga' },
    { id: 'bie-nharea', label: "N'harea", value: "N'harea" },
  ],
  Huíla: [
    { id: 'huila-lubango', label: 'Lubango', value: 'Lubango', isSeat: true },
    { id: 'huila-caconda', label: 'Caconda', value: 'Caconda' },
    { id: 'huila-caluquembe', label: 'Caluquembe', value: 'Caluquembe' },
    { id: 'huila-chibia', label: 'Chibia', value: 'Chibia' },
    { id: 'huila-chicomba', label: 'Chicomba', value: 'Chicomba' },
    { id: 'huila-chipindo', label: 'Chipindo', value: 'Chipindo' },
    { id: 'huila-cuvango', label: 'Cuvango', value: 'Cuvango' },
    { id: 'huila-gambos', label: 'Gambos (Chiange)', value: 'Gambos (Chiange)' },
    { id: 'huila-humpata', label: 'Humpata', value: 'Humpata' },
    { id: 'huila-jamba', label: 'Jamba', value: 'Jamba' },
    { id: 'huila-matala', label: 'Matala', value: 'Matala' },
    { id: 'huila-quilengues', label: 'Quilengues', value: 'Quilengues' },
    { id: 'huila-quipungo', label: 'Quipungo', value: 'Quipungo' },
  ],
};

const GEO_MUNICIPALITY_ALIASES = Object.freeze({
  caala: 'Caála',
  'ecunha (ekunha)': 'Ekunha',
  'tchikala-tcholohanga': 'Chicala-Cholohanga',
  cuito: 'Kuito',
  'gambos(chiange)': 'Gambos (Chiange)',
});

/** Normalizes a GeoJSON ADM2 `nome` to the canonical municipality name accepted by the API. */
export function canonicalMunicipalityName(geoName) {
  if (!geoName) return '';
  const key = String(geoName).trim().toLowerCase();
  return GEO_MUNICIPALITY_ALIASES[key] ?? String(geoName).trim();
}

function normalizeCoordKey(name) {
  return String(name ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '');
}

/** Exact coordinates [lat, lon] matching backend `config.py` MUNICIPALITIES & PROVINCES. */
export const REGION_COORDS = Object.freeze({
  huambo: [-12.7761, 15.7392],
  caala: [-12.8525, 15.5606],
  bailundo: [-12.1936, 15.8697],
  'chicala-cholohanga': [-12.9833, 16.0333],
  longonjo: [-12.9067, 15.2533],
  ukuma: [-12.85, 15.0667],
  ekunha: [-12.6739, 15.5133],
  catchiungo: [-12.5667, 16.2167],
  londuimbale: [-12.2333, 15.3],
  mungo: [-11.8333, 16.2167],
  tchinjenje: [-12.8833, 14.95],
  bie: [-12.3833, 16.9333],
  kuito: [-12.3833, 16.9333],
  camacupa: [-12.0167, 17.4833],
  catabola: [-12.15, 17.2833],
  chinguar: [-12.5833, 16.35],
  andulo: [-11.4833, 16.9667],
  chitembo: [-13.5167, 16.75],
  cuemba: [-12.15, 18.0833],
  cunhinga: [-11.9667, 16.75],
  "n'harea": [-11.4667, 17.5167],
  huila: [-14.9172, 13.5414],
  lubango: [-14.9172, 13.5414],
  matala: [-15.6833, 15.0333],
  caconda: [-13.7333, 15.0667],
  chibia: [-15.1833, 13.6833],
  caluquembe: [-13.7833, 14.6833],
  quilengues: [-14.0833, 14.0833],
  chicomba: [-14.15, 14.95],
  chipindo: [-13.8333, 15.8],
  cuvango: [-14.4667, 16.3],
  'gambos (chiange)': [-15.8, 14.1],
  humpata: [-15.0167, 13.3833],
  jamba: [-14.6833, 16.05],
  quipungo: [-14.8167, 14.5667],
});

export function getRegionCoordinates(name) {
  return REGION_COORDS[normalizeCoordKey(name)] ?? null;
}
