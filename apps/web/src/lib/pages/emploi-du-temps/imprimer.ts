import type { Evenement } from '$lib/runtime/types.js'
import { exportLessons } from '$lib/noyau/exportsEdt.js'
import { readAlternance, weekLabel } from '$lib/exportsEdt.js'
import { addDays } from '@ecole2recte/protocol'
export const load = async ({ locals, url, cookies, setHeaders }: Evenement) => {
  const { week, lessons } = await exportLessons(locals, url, 7)
  setHeaders({ 'Cache-Control': 'private, no-store' })
  return { week, label: weekLabel(week, readAlternance(cookies.get('e2r-alternance'))), days: Array.from({ length: 6 }, (_, index) => ({ date: addDays(week, index), lessons: lessons.filter((lesson) => lesson.start.startsWith(addDays(week, index)) && !lesson.canceled) })) }
}
