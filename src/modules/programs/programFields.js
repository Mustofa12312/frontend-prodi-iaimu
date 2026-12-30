import { useMemo } from 'react'
import { useOptions, useUnitFields } from '@/components/unitFields'
import { SEMESTERS } from '@/constants/labels'
import { usePeriod } from '@/hooks/useApi'

export function useProgramFields(locked) {
  const units = useUnitFields({ institution: true })
  const o = useOptions()
  const { year, semester } = usePeriod()
  return useMemo(() => [
    { name: 'name', label: 'Nama program', required: true, span: 2, disabled: locked },
    { name: 'code', label: 'Kode', hint: 'Kosongkan untuk dibuat otomatis.', disabled: locked },
    { name: 'program_category_id', label: 'Kategori', type: 'select', required: true, options: o.categories, disabled: locked },
    ...units.map((u) => ({ ...u, disabled: locked })),
    { name: 'year', label: 'Tahun akademik', type: 'number', required: true, default: year, min: 2000, max: 2100, disabled: locked },
    { name: 'semester', label: 'Semester', type: 'select', required: true, default: semester || 'odd', options: SEMESTERS, disabled: locked },
    { name: 'start_date', label: 'Tanggal mulai', type: 'date', required: true, disabled: locked },
    { name: 'end_date', label: 'Tanggal selesai', type: 'date', required: true, disabled: locked },
    { name: 'description', label: 'Deskripsi', type: 'textarea' },
    { name: 'responsible_id', label: 'Penanggung jawab', type: 'person' },
    !locked && { name: 'budget_amount', label: 'Anggaran diajukan (Rp)', type: 'money', min: 0 },
    { name: 'pic_ids', label: 'PIC', type: 'people' },
    { name: 'success_indicator', label: 'Indikator keberhasilan', type: 'textarea', rows: 2 },
    { name: 'targets', label: 'Target', type: 'rows', grid: 'sm:grid-cols-[2fr_1fr_1fr_1fr]', fields: [{ name: 'description', label: 'Uraian', required: true }, { name: 'target_value', label: 'Target', type: 'number' }, { name: 'realized_value', label: 'Realisasi', type: 'number' }, { name: 'unit', label: 'Satuan' }] },
    o.goals.length > 0 && { name: 'goal_ids', label: 'Sasaran strategis', type: 'checks', options: o.goals },
    { name: 'is_strategic', label: 'Program strategis', type: 'checkbox' },
  ].filter(Boolean), [units, o, year, semester, locked])
}
export const programValues = (p) => ({ ...p, budget_amount: p.budget?.proposed_amount, pic_ids: p.pics?.map((x) => x.id), goal_ids: p.goals?.map((x) => x.id) })
