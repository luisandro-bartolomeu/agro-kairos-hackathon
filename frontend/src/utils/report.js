import { formatDate, formatMm, formatMoisture, formatScore, toPlainText, toSafeList } from './formatters.js';
import { cropLabel } from '../config/catalogFallback.js';

export function buildReportText({ selection, evaluation, advisory, t, lang = 'pt' }) {
  const source = advisory ?? evaluation ?? {};
  const metricas = source.metricas ?? evaluation?.metricas ?? {};
  const status = source.status ?? evaluation?.status;
  const lines = [
    t('report.title'),
    '',
    `${t('report.verdict')}: ${status ? t(`status.${status}`) : '—'}`,
    `${t('report.confidence')}: ${formatScore(source.score_confianca ?? evaluation?.score_confianca)}`,
    `${t('report.location')}: ${selection.municipio}, ${selection.provincia}`,
    `${t('report.crop')}: ${cropLabel(selection.cultura, lang)}`,
    `${t('report.date')}: ${selection.data_consulta} (${formatDate(selection.data_consulta, lang)})`,
    '',
    `${t('metrics.recentRain')}: ${formatMm(metricas.chuva_acumulada_recente_mm, lang)}`,
    `${t('metrics.rootMoisture')}: ${formatMoisture(metricas.humidade_solo_raiz)}`,
    `${t('metrics.forecast7d')}: ${formatMm(metricas.previsao_7dias_mm, lang)}`,
  ];

  const recommendation = toPlainText(advisory?.recomendacao_extensao);
  if (recommendation) lines.push('', `${t('report.recommendation')}:`, recommendation);

  const reasons = toSafeList(evaluation?.justificacoes_tecnicas).map(toPlainText).filter(Boolean);
  if (reasons.length) {
    lines.push('', `${t('report.reasons')}:`);
    reasons.forEach((r) => lines.push(`- ${r}`));
  }

  if (source.is_fallback_weather || advisory?.fonte_sintese === 'local') {
    lines.push('', t('fallback.report'));
  }

  lines.push('', t('report.footer'));
  return lines.join('\n');
}

export async function copyReport(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  try {
    return document.execCommand('copy');
  } finally {
    area.remove();
  }
}

export function printReport() {
  window.print();
}

export async function shareReport({ title, text }) {
  if (typeof navigator.share !== 'function') return false;
  try {
    await navigator.share({ title, text });
    return true;
  } catch (error) {
    if (error?.name === 'AbortError') return false;
    throw error;
  }
}
