import { format, formatDistanceToNow, parseISO } from 'date-fns'
import { id } from 'date-fns/locale'

const numberFormat = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 })
const compactFormat = new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 })

export const number = (v) => (v === null || v === undefined || v === '' ? '–' : numberFormat.format(v))
export const percent = (v) => (v === null || v === undefined ? '–' : `${numberFormat.format(Math.round(v * 10) / 10)}%`)
export const rupiah = (v) => (v === null || v === undefined ? '–' : `Rp${numberFormat.format(v)}`)
export const rupiahShort = (v) => (v === null || v === undefined ? '–' : `Rp${compactFormat.format(v)}`)
export const date = (v) => (v ? format(parseISO(v), 'd MMM yyyy', { locale: id }) : '–')
export const dateTime = (v) => (v ? format(parseISO(v), 'd MMM yyyy, HH.mm', { locale: id }) : '–')
export const time = (v) => (v ? format(parseISO(v), 'HH.mm') : '')
export const ago = (v) => (v ? formatDistanceToNow(parseISO(v), { addSuffix: true, locale: id }) : '')
export const dayKey = (d) => format(d, 'yyyy-MM-dd')
export const today = () => dayKey(new Date())
export const unitName = (r) => r?.study_program?.name ?? r?.faculty?.name ?? r?.organizational_unit?.name ?? (r?.field ? `Bidang ${r.field.name}` : 'Institusi')
export const semesterName = (s) => ({ odd: 'Ganjil', even: 'Genap', annual: 'Tahunan' })[s] ?? s
export const fileSize = (b) => (b > 1048576 ? `${number(b / 1048576)} MB` : `${Math.max(1, Math.round((b ?? 0) / 1024))} KB`)
export const cx = (...names) => names.filter(Boolean).join(' ')
