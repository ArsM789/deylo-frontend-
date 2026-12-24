import type { DaySchedule, Lesson, ScheduleResult, StudentProfile } from './schedule-types'

const DEMO_PROFILE: StudentProfile = {
  firstName: 'Арсений',
  lastName: 'Минин',
  city: 'Казань',
  schoolName: 'Школа № 12',
  className: '9Д',
}

const DEMO_LESSONS: Lesson[] = [
  { id: 'geo', order: 1, subject: 'География', startsAt: '08:30', endsAt: '09:15', room: '402', homework: '§ 4 прочитать, устно ответить на вопросы' },
  { id: 'bio', order: 2, subject: 'Биология', startsAt: '09:25', endsAt: '10:10', room: '306', homework: 'Рис. 576, задания 59–60 выучить' },
  { id: 'lit', order: 3, subject: 'Литература', startsAt: '10:25', endsAt: '11:10', room: '304' },
  { id: 'rus', order: 4, subject: 'Русский язык', startsAt: '11:30', endsAt: '12:15', room: '304', homework: 'Повторить правило и выполнить упражнение' },
  { id: 'math', order: 5, subject: 'Алгебра', startsAt: '12:25', endsAt: '13:10', room: '208', homework: '№ 412, 414' },
  { id: 'eng', order: 6, subject: 'Английский язык', startsAt: '13:20', endsAt: '14:05', room: '215' },
]

function localDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function isHoliday(date: Date): boolean {
  const month = date.getMonth()
  const day = date.getDate()
  return (month === 11 && day >= 31) || (month === 0 && day <= 8)
}

function isQuarterBreak(date: Date): boolean {
  return date.getMonth() === 0 && date.getDate() >= 1 && date.getDate() <= 11
}

/**
 * API boundary. Replace DEMO_PROFILE/DEMO_LESSONS with a server request when
 * the backend endpoint is ready. The UI depends only on ScheduleResult.
 */
export async function getDaySchedule(
  date: Date,
  profile: StudentProfile = DEMO_PROFILE,
  signal?: AbortSignal,
): Promise<ScheduleResult> {
  void profile
  await new Promise<void>((resolve, reject) => {
    const timeout = globalThis.setTimeout(resolve, 180)
    signal?.addEventListener('abort', () => {
      globalThis.clearTimeout(timeout)
      reject(new DOMException('Request aborted', 'AbortError'))
    }, { once: true })
  })
  if (signal?.aborted) throw new DOMException('Request aborted', 'AbortError')

  const key = localDateKey(date)
  const weekday = date.getDay()
  const month = date.getMonth()
  const quarter = month >= 8 && month <= 10 ? 1 : month === 11 || month <= 1 ? 2 : month >= 2 && month <= 4 ? 3 : 4
  const base: DaySchedule = {
    date: key,
    lessons: [],
    tasks: [],
    dayType: 'school',
    quarter,
    academicYear: '2026/2027',
  }

  if (isHoliday(date)) {
    return { status: 'holiday', data: { ...base, dayType: 'holiday', notice: 'Новогодние каникулы. Отдыхай и набирайся сил!' } }
  }
  if (localDateKey(date) === '2026-12-26') {
    return { status: 'holiday', data: { ...base, dayType: 'free-form', notice: 'Свободная форма обучения. Следи за заданиями от учителей.' } }
  }
  if (isQuarterBreak(date)) {
    return { status: 'holiday', data: { ...base, dayType: 'quarter-break', notice: 'Каникулы между четвертями. Скоро начнётся новая четверть.' } }
  }
  if (weekday === 0 || weekday === 6) {
    return { status: 'holiday', data: { ...base, dayType: 'weekend', notice: 'Сегодня выходной. Уроков по расписанию нет.' } }
  }

  const lessons = DEMO_LESSONS.map((lesson) => ({ ...lesson }))
  if (localDateKey(date) === '2026-12-25') {
    lessons[0] = { ...lessons[0], subject: 'Физкультура', originalSubject: lessons[0].subject, status: 'changed' }
    lessons[3] = { ...lessons[3], subject: 'ОБЖ', originalSubject: lessons[3].subject, status: 'changed' }
  }
  const tasks = date.getDate() % 3 === 0
    ? [{ id: 'task-reading', title: 'Подготовить сообщение по литературе', dueAt: '18:00', completed: false }]
    : []
  const data = { ...base, lessons, tasks, notice: localDateKey(date) === '2026-12-25' ? 'В расписании есть замены · Демонстрационные данные' : 'Демонстрационные данные · Школа № 12' }
  return lessons.length || tasks.length ? { status: 'success', data } : { status: 'empty', data }
}

export function getDemoProfile(firstName?: string, lastName?: string, className?: string): StudentProfile {
  return {
    ...DEMO_PROFILE,
    firstName: firstName?.trim() || DEMO_PROFILE.firstName,
    lastName: lastName?.trim() || DEMO_PROFILE.lastName,
    className: className || DEMO_PROFILE.className,
  }
}
