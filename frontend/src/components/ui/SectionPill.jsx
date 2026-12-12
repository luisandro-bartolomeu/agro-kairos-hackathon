/** Pill badge com ícone para identificar cada secção (inspirado no padrão SpaceGenes+). */
export default function SectionPill({ icon, children, className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border border-line-strong bg-surface px-3.5 py-1 font-mono text-[11px] font-medium tracking-wider text-label uppercase ${className}`}
    >
      {icon}
      <span>{children}</span>
    </span>
  );
}
