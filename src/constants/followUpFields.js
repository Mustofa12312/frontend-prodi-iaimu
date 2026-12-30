import { PRIORITY, toOptions } from './labels'

export const RECOMMEND_FIELDS = [
  { name: 'description', label: 'Rekomendasi', type: 'textarea', required: true }, { name: 'pic_id', label: 'PIC', type: 'person', required: true },
  { name: 'due_date', label: 'Tenggat', type: 'date', required: true }, { name: 'priority', label: 'Prioritas', type: 'select', required: true, options: toOptions(PRIORITY), default: 'medium' },
]
