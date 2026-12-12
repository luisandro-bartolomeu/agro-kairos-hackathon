import re
import unicodedata

PROVINCIAS = ("Huambo", "Bié", "Huíla")

CULTURAS = ("Milho", "Feijão", "Soja", "Mandioca", "Arroz")

CULTURA_NOMES = {
    "Milho": {"pt": "Milho", "en": "Maize"},
    "Feijão": {"pt": "Feijão", "en": "Beans"},
    "Soja": {"pt": "Soja", "en": "Soybean"},
    "Mandioca": {"pt": "Mandioca", "en": "Cassava"},
    "Arroz": {"pt": "Arroz", "en": "Rice"},
}

CULTURA_CHUVA_MIN_MM = {
    "Milho": 100.0,
    "Feijão": 90.0,
    "Soja": 110.0,
    "Mandioca": 70.0,
    "Arroz": 130.0,
}

MUNICIPIOS = (
    ("Huambo", "Huambo", -12.776, 15.739),
    ("Bailundo", "Huambo", -12.190, 15.860),
    ("Caála", "Huambo", -12.850, 15.560),
    ("Catchiungo", "Huambo", -12.550, 15.620),
    ("Chicala-Choloanga", "Huambo", -12.250, 15.400),
    ("Chinjenje", "Huambo", -12.400, 14.970),
    ("Ecunha", "Huambo", -12.960, 15.210),
    ("Londuimbali", "Huambo", -12.300, 15.700),
    ("Longonjo", "Huambo", -12.900, 15.260),
    ("Mungo", "Huambo", -11.950, 15.550),
    ("Ucuma", "Huambo", -11.400, 15.400),
    ("Kuito", "Bié", -12.380, 16.940),
    ("Andulo", "Bié", -11.470, 16.710),
    ("Camacupa", "Bié", -12.000, 17.480),
    ("Catabola", "Bié", -12.150, 17.280),
    ("Chinguar", "Bié", -12.550, 16.330),
    ("Chitembo", "Bié", -13.500, 16.770),
    ("Cuemba", "Bié", -12.150, 18.100),
    ("Cunhinga", "Bié", -12.900, 17.750),
    ("Nharea", "Bié", -12.200, 16.900),
    ("Lubango", "Huíla", -14.920, 13.490),
    ("Caconda", "Huíla", -13.730, 15.070),
    ("Cacula", "Huíla", -14.570, 14.060),
    ("Caluquembe", "Huíla", -13.780, 14.680),
    ("Chiange", "Huíla", -15.700, 13.850),
    ("Chibia", "Huíla", -15.200, 13.700),
    ("Chicomba", "Huíla", -13.700, 14.900),
    ("Chipindo", "Huíla", -13.830, 15.800),
    ("Humpata", "Huíla", -15.000, 13.370),
    ("Jamba", "Huíla", -14.700, 16.000),
    ("Kuvango", "Huíla", -14.470, 16.300),
    ("Matala", "Huíla", -14.730, 15.000),
    ("Quilengues", "Huíla", -14.100, 14.070),
)

FALSA_PARTIDA_NOV = {
    "Huambo": {"probabilidade_pct": 0, "eventos": 0, "epocas": 24, "ic90_pct": (0, 14)},
    "Bié": {"probabilidade_pct": 8, "eventos": 2, "epocas": 24, "ic90_pct": (2, 26)},
    "Huíla": {"probabilidade_pct": 38, "eventos": 9, "epocas": 24, "ic90_pct": (21, 57)},
}

REFERENCIA_NOVEMBRO = {
    "Huambo": {"chuva_mm": 219.5, "humidade_raiz": 0.48, "semana47_pct": 68},
    "Bié": {"chuva_mm": 152.9, "humidade_raiz": 0.30, "semana47_pct": 60},
    "Huíla": {"chuva_mm": 137.6, "humidade_raiz": 0.44, "semana47_pct": 24},
}

IDIOMAS = ("pt", "en")


def normalize(value: str) -> str:
    text = unicodedata.normalize("NFKD", str(value))
    text = "".join(ch for ch in text if not unicodedata.combining(ch))
    text = re.sub(r"[^a-z0-9]+", " ", text.lower())
    return text.strip()


def _index(values):
    return {normalize(v): v for v in values}


_PROVINCIA_INDEX = _index(PROVINCIAS)
_CULTURA_INDEX = _index(CULTURAS)
_MUNICIPIO_INDEX = {normalize(nome): (nome, prov) for nome, prov, _, _ in MUNICIPIOS}


def canonical_provincia(value: str) -> str | None:
    return _PROVINCIA_INDEX.get(normalize(value))


def canonical_cultura(value: str) -> str | None:
    return _CULTURA_INDEX.get(normalize(value))


def canonical_municipio(value: str) -> tuple[str, str] | None:
    return _MUNICIPIO_INDEX.get(normalize(value))


def canonical_lang(value: str) -> str | None:
    lang = str(value).strip().lower()
    for code in IDIOMAS:
        if lang == code or lang.startswith(code + "-"):
            return code
    return None


def municipios_da_provincia(provincia: str | None = None):
    return [m for m in MUNICIPIOS if provincia is None or m[1] == provincia]
