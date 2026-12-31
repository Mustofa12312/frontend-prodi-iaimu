import { useGet } from '@/hooks/useApi'
import { cx } from '@/utils/format'

export function Letterhead({ data: provided, role, unit, className }) {
  const query = useGet('/letterhead', { role, unit }, { enabled: !provided, staleTime: 60_000 })
  const lh = provided ?? query.data?.data
  if (!lh) return null

  const accent = lh.accent_color || '#12305c'
  const borderStyle = lh.border_style === 'double' ? '3px double' : '2px solid'
  const logo = lh.logo_data_uri
  const centerLogo = lh.logo_position === 'center'

  return (
    <header
      className={cx('mb-5 pb-3 text-ink', className)}
      style={{ borderBottom: `${borderStyle} ${accent}` }}
    >
      {logo && centerLogo && (
        <div className="mb-2 flex justify-center">
          <img src={logo} alt="Logo institusi" className="max-h-14 max-w-32 object-contain" />
        </div>
      )}
      <div className={cx('flex items-center gap-3 sm:gap-4', !logo && 'justify-center')}>
        {logo && !centerLogo && (
          <img src={logo} alt="Logo institusi" className="h-11 w-11 shrink-0 object-contain sm:h-14 sm:w-14" />
        )}
        <div className="min-w-0 flex-1 text-center">
          {lh.parent_organization && (
            <p className="text-[10px] font-medium tracking-wider text-muted sm:text-[11px]">{lh.parent_organization}</p>
          )}
          <p className="text-sm leading-snug font-bold tracking-tight sm:text-base md:text-lg" style={{ color: accent }}>
            {lh.resolved_title}
          </p>
          {lh.resolved_subhead && (
            <p className="mt-0.5 text-xs font-bold tracking-wide text-ink md:text-[13px]">{lh.resolved_subhead}</p>
          )}
          {lh.resolved_address && (
            <p className="mt-1 text-[11px] text-muted">{lh.resolved_address}</p>
          )}
          {lh.resolved_contact && (
            <p className="text-[11px] text-muted">{lh.resolved_contact}</p>
          )}
        </div>
        {logo && !centerLogo && <div className="hidden w-14 shrink-0 sm:block" aria-hidden />}
      </div>
    </header>
  )
}
