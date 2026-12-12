import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import { clearCatalogCache, getCrops, getMunicipalities, getProvinces } from '../services/api.js';
import { CULTURAS, PROVINCIAS, fallbackCrops, fallbackMunicipalities, fallbackProvinces } from '../config/catalogFallback.js';
import { useI18n } from '../i18n/I18nContext.jsx';
import { todayIso } from '../utils/formatters.js';

const ExplorerSelectionContext = createContext(null);

const DEFAULT_SELECTION = Object.freeze({
  provincia: 'Huambo',
  municipio: 'Caála',
  cultura: 'Milho',
  data_consulta: todayIso(),
});

export function ExplorerSelectionProvider({ children, initial }) {
  const { lang } = useI18n();
  const [selection, setSelection] = useState(() => {
    clearCatalogCache();
    return { ...DEFAULT_SELECTION, data_consulta: todayIso(), ...initial };
  });
  const [provinces, setProvinces] = useState(fallbackProvinces);
  const [muniState, setMuniState] = useState({ provincia: null, items: [] });
  const [crops, setCrops] = useState(() => fallbackCrops(lang));
  const [catalogOffline, setCatalogOffline] = useState(false);
  const [catalogError, setCatalogError] = useState(null);
  const muniRequest = useRef(0);

  useEffect(() => {
    let active = true;
    getProvinces()
      .then((res) => {
        if (!active) return;
        if (res.items.length) setProvinces(res.items);
        if (res.fromFallback) {
          setCatalogOffline(true);
          setCatalogError(res.error ?? null);
        }
      })
      .catch((error) => active && setCatalogError(error));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    getCrops(lang)
      .then((res) => {
        if (!active) return;
        if (res.items.length) setCrops(res.items);
        if (res.fromFallback) setCatalogOffline(true);
      })
      .catch(() => active && setCrops(fallbackCrops(lang)));
    return () => {
      active = false;
    };
  }, [lang]);

  useEffect(() => {
    const id = ++muniRequest.current;
    const provincia = selection.provincia;
    getMunicipalities(provincia)
      .then((res) => {
        if (id !== muniRequest.current) return;
        const items = res.items.length ? res.items : fallbackMunicipalities(provincia);
        setMuniState({ provincia, items });
        if (res.fromFallback) setCatalogOffline(true);
        setSelection((prev) => {
          if (prev.provincia !== provincia) return prev;
          if (items.some((m) => m.nome === prev.municipio)) return prev;
          return { ...prev, municipio: items[0]?.nome ?? '' };
        });
      })
      .catch(() => {
        if (id === muniRequest.current) setMuniState({ provincia, items: fallbackMunicipalities(provincia) });
      });
  }, [selection.provincia]);

  const municipalities = useMemo(
    () => (muniState.provincia === selection.provincia ? muniState.items : fallbackMunicipalities(selection.provincia)),
    [muniState, selection.provincia],
  );

  const setProvincia = useCallback((provincia) => {
    if (!PROVINCIAS.includes(provincia)) return;
    setSelection((prev) => {
      if (prev.provincia === provincia) return prev;
      const first = fallbackMunicipalities(provincia)[0]?.nome ?? '';
      return { ...prev, provincia, municipio: first };
    });
  }, []);

  const setMunicipio = useCallback((municipio) => {
    setSelection((prev) => (prev.municipio === municipio ? prev : { ...prev, municipio }));
  }, []);

  const setCultura = useCallback((cultura) => {
    if (!CULTURAS.some((c) => c.id === cultura)) return;
    setSelection((prev) => (prev.cultura === cultura ? prev : { ...prev, cultura }));
  }, []);

  const setDataConsulta = useCallback((data_consulta) => {
    setSelection((prev) => (prev.data_consulta === data_consulta ? prev : { ...prev, data_consulta }));
  }, []);

  const updateSelection = useCallback((patch) => {
    setSelection((prev) => {
      const next = { ...prev, ...patch };
      if (patch.provincia && patch.provincia !== prev.provincia && !patch.municipio) {
        next.municipio = fallbackMunicipalities(patch.provincia)[0]?.nome ?? '';
      }
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({
      selection,
      provinces,
      municipalities,
      crops,
      catalogOffline,
      catalogError,
      setProvincia,
      setMunicipio,
      setCultura,
      setDataConsulta,
      updateSelection,
    }),
    [selection, provinces, municipalities, crops, catalogOffline, catalogError, setProvincia, setMunicipio, setCultura, setDataConsulta, updateSelection],
  );

  return <ExplorerSelectionContext.Provider value={value}>{children}</ExplorerSelectionContext.Provider>;
}

export function useExplorerSelection() {
  const ctx = useContext(ExplorerSelectionContext);
  if (!ctx) throw new Error('useExplorerSelection deve ser usado dentro de <ExplorerSelectionProvider>.');
  return ctx;
}

const ALL_FIELDS = ['provincia', 'municipio', 'cultura', 'data_consulta'];

export function SelectionFields({ fields = ALL_FIELDS, errors = {}, disabled = false }) {
  const { t } = useI18n();
  const {
    selection, provinces, municipalities, crops, catalogOffline,
    setProvincia, setMunicipio, setCultura, setDataConsulta,
  } = useExplorerSelection();
  const baseId = useId();
  const fid = (name) => `${baseId}-${name}`;

  const common = (name) => ({
    id: fid(name),
    className: 'ak-input',
    disabled,
    'aria-invalid': errors[name] ? 'true' : undefined,
    'aria-describedby': errors[name] ? `${fid(name)}-error` : undefined,
  });

  const field = (name, label, control) => (
    <div className="ak-field" key={name}>
      <label className="ak-label" htmlFor={fid(name)}>
        {label}
      </label>
      {control}
      {errors[name] ? (
        <p id={`${fid(name)}-error`} className="ak-field-error">
          {errors[name]}
        </p>
      ) : null}
    </div>
  );

  const controls = {
    provincia: () =>
      field(
        'provincia',
        t('common.province'),
        <select {...common('provincia')} value={selection.provincia} onChange={(e) => setProvincia(e.target.value)}>
          {provinces.map((p) => (
            <option key={p.nome} value={p.nome}>
              {p.nome}
            </option>
          ))}
        </select>,
      ),
    municipio: () =>
      field(
        'municipio',
        t('common.municipality'),
        <select {...common('municipio')} value={selection.municipio} onChange={(e) => setMunicipio(e.target.value)}>
          {municipalities.map((m) => (
            <option key={m.nome} value={m.nome}>
              {m.nome}
            </option>
          ))}
        </select>,
      ),
    cultura: () =>
      field(
        'cultura',
        t('common.crop'),
        <select {...common('cultura')} value={selection.cultura} onChange={(e) => setCultura(e.target.value)}>
          {crops.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </select>,
      ),
    data_consulta: () =>
      field(
        'data_consulta',
        t('common.date'),
        <input {...common('data_consulta')} type="date" value={selection.data_consulta} onChange={(e) => setDataConsulta(e.target.value)} />,
      ),
  };

  return (
    <div className="flex flex-col gap-3">
      {catalogOffline ? (
        <p role="alert" className="ak-alert ak-alert-warning text-sm">
          {t('fallback.catalogs')}
        </p>
      ) : null}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">{fields.map((name) => controls[name]())}</div>
    </div>
  );
}
