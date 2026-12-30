import { useMemo } from 'react'
import { useCan, useLookups } from '@/hooks/useApi'

const toOptions = (rows, label = (r) => r.name) => rows.map((r) => ({ value: r.id, label: label(r) }))

/** Pilihan lookup siap pakai untuk form dan filter. */
export function useOptions() {
  const l = useLookups()
  return useMemo(() => ({
    faculties: toOptions(l.faculties), studyPrograms: toOptions(l.study_programs), units: toOptions(l.organizational_units), fields: toOptions(l.fields),
    categories: toOptions(l.program_categories, (c) => (c.parent_id ? `${l.program_categories.find((p) => p.id === c.parent_id)?.name} › ${c.name}` : c.name)),
    documentCategories: toOptions(l.document_categories), goals: toOptions(l.strategic_goals, (g) => `${g.code} — ${g.description}`), schemes: toOptions(l.accreditation_schemes, (s) => `${s.name} (${s.version})`),
    programsOf: (facultyId) => toOptions(l.study_programs.filter((p) => !facultyId || p.faculty_id === Number(facultyId))), periods: l.periods,
  }), [l])
}

/** Field unit: prodi dipilih otomatis bila pengguna hanya mengelola satu prodi. */
export function useUnitFields({ requireProgram = false, institution = false } = {}) {
  const o = useOptions()
  const can = useCan()
  return useMemo(() => {
    const only = o.studyPrograms.length === 1 ? o.studyPrograms[0].value : undefined
    return [
      !requireProgram && !only && { name: 'faculty_id', label: 'Fakultas', type: 'select', options: o.faculties, placeholder: institution ? 'Tingkat institusi' : 'Pilih fakultas…' },
      { name: 'study_program_id', label: 'Program studi', type: 'select', required: requireProgram, default: only, options: (v) => o.programsOf(v.faculty_id), placeholder: requireProgram || only ? 'Pilih prodi…' : 'Tingkat fakultas/institusi' },
      institution && can('scope.global') && { name: 'organizational_unit_id', label: 'Unit kerja', type: 'select', options: o.units, placeholder: 'Tidak ada' },
    ].filter(Boolean)
  }, [o, can, requireProgram, institution])
}

export function useUnitFilters() {
  const o = useOptions()
  return (state) => [
    o.faculties.length > 1 && { name: 'faculty_id', label: 'Semua fakultas', options: o.faculties },
    o.studyPrograms.length > 1 && { name: 'study_program_id', label: 'Semua prodi', options: o.programsOf(state.faculty_id) },
  ]
}
