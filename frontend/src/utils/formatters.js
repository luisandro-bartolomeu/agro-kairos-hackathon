export const STATUS = Object.freeze({
  FAVORAVEL: 'FAVORAVEL',
  AGUARDAR: 'AGUARDAR',
  DESFAVORAVEL: 'DESFAVORAVEL',
});

export const STATUS_COLOR = Object.freeze({
  FAVORAVEL: 'var(--color-favoravel)',
  AGUARDAR: 'var(--color-aguardar)',
  DESFAVORAVEL: 'var(--color-desfavoravel)',
});

export function normalizeScore(score) {
  const n = Number(score);
  if (!Number.isFinite(n)) return null;
  return Math.min(100, Math.max(0, Math.round(n)));
}

export function formatScore(score) {
  const n = normalizeScore(score);
  return n === null ? '—/100' : `${n}/100`;
}

function locale(lang) {
  return lang === 'en' ? 'en-US' : 'pt-PT';
}

export function formatNumber(value, lang = 'pt', digits = 1) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  return new Intl.NumberFormat(locale(lang), { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
}

export function formatMm(value, _lang = 'pt', digits = 1) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  return `${n.toFixed(digits)} mm`;
}

export function formatMoisture(value, digits = 2) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  return `${n.toFixed(digits)} m³/m³`;
}

export function formatPercent(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  return `${Math.round(Math.min(99, Math.max(0, n)))}%`;
}

export function formatRange([min, max] = []) {
  if (!Number.isFinite(Number(min)) || !Number.isFinite(Number(max))) return '—';
  return `${Math.round(min)}–${Math.round(max)}%`;
}

export function parseIsoDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso ?? ''));
  if (!m) return null;
  const date = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  if (date.getUTCMonth() !== Number(m[2]) - 1) return null;
  return date;
}

export function formatDate(iso, lang = 'pt', options = { day: 'numeric', month: 'long', year: 'numeric' }) {
  const date = parseIsoDate(iso);
  if (!date) return String(iso ?? '');
  return new Intl.DateTimeFormat(locale(lang), { ...options, timeZone: 'UTC' }).format(date);
}

export function formatShortDate(iso, lang = 'pt') {
  return formatDate(iso, lang, { day: 'numeric', month: 'short' });
}

export function todayIso(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function toSafeText(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return '';
}

export function stripMarkdown(text) {
  return toSafeText(text)
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\*\*([^*]*)\*\*/g, '$1')
    .replace(/__([^_]*)__/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s*/gm, '')
    .replace(/\s#{2,6}\s/g, ' ')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/[*`#]/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .trim();
}

export function toParagraphs(text) {
  return toSafeText(text)
    .split(/\n{2,}|\r\n\r\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function toSafeList(values) {
  if (!Array.isArray(values)) return [];
  return values.map(toSafeText).filter((v) => v.trim() !== '');
}

export function toPlainText(value) {
  return stripMarkdown(value).replace(/<[^>]*>/g, '').trim();
}
