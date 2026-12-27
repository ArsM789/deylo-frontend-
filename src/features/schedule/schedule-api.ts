import { deyloApi } from '../../shared/api/client'
import type { DaySchedule, Lesson, ScheduleResult, StudentProfile, StudentTask } from './schedule-types'

function localDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function mapLesson(item: Awaited<ReturnType<typeof deyloApi.schedule>>['lessons'][number]): Lesson {
  return {
    id: String(item.id),
    order: item.lesson_number,
    subject: item.subject,
    startsAt: item.starts_at ?? '',
    endsAt: item.ends_at ?? '',
    room: item.room ?? undefined,
    originalSubject: item.original_subject ?? undefined,
    status: item.status === 'changed' || item.status === 'cancelled' ? item.status : 'normal',
    assessment: item.assessment_type ?? undefined,
  }
}

function mapTask(item: Awaited<ReturnType<typeof deyloApi.tasks>>['items'][number]): StudentTask {
  return {
    id: String(item.id),
    title: item.title,
    dueAt: item.due_time ?? undefined,
    completed: item.status === 'completed',
  }
}

export async function getDaySchedule(
  date: Date,
  _profile: StudentProfile,
  signal?: AbortSignal,
): Promise<ScheduleResult> {
  try {
    const key = localDateKey(date)
    const [day, homework, taskPage] = await Promise.all([
      deyloApi.schedule(key, signal),
      deyloApi.homework(signal),
      deyloApi.tasks(signal),
    ])
    const lessons = day.lessons.map(mapLesson)
    const homeworkBySubject = new Map<string, string[]>()
    for (const item of homework.items) {
      if (item.status !== 'completed' && (!item.due_date || item.due_date === key)) {
        const entries = homeworkBySubject.get(item.subject) ?? []
        entries.push(item.description)
        homeworkBySubject.set(item.subject, entries)
      }
    }
    for (const lesson of lessons) {
      const entries = homeworkBySubject.get(lesson.subject)
      if (entries?.length) lesson.homework = entries.join('\n')
    }
    const tasks = taskPage.items
      .filter((task) => task.status !== 'cancelled' && (!task.due_date || task.due_date === key))
      .map(mapTask)
    const data: DaySchedule = {
      date: key,
      lessons,
      tasks,
      dayType: day.day_type ?? 'school',
      quarter: Math.floor(date.getMonth() / 3) + 1,
      academicYear: '2026/2027',
      notice: day.notice ?? undefined,
    }
    if ((date.getDay() === 0 || date.getDay() === 6) && data.dayType === 'school') data.dayType = 'weekend'
    return lessons.length || tasks.length
      ? { status: 'success', data }
      : { status: 'empty', data }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    return {
      status: 'unavailable',
      message: error instanceof Error ? error.message : 'Не удалось загрузить данные Deylo.',
    }
  }
}

export function createStudentProfile(firstName?: string, lastName?: string, className?: string): StudentProfile {
  return {
    firstName: firstName?.trim() || 'Ученик',
    lastName: lastName?.trim() || '',
    city: 'Казань',
    schoolName: 'Школа № 12',
    className: className || '',
  }
}
