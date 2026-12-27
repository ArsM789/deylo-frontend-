export interface StudentProfile {
  firstName: string
  lastName: string
  city: string
  schoolName: string
  className: string
}

export interface Lesson {
  id: string
  order: number
  subject: string
  originalSubject?: string
  startsAt: string
  endsAt: string
  room?: string
  homework?: string
  status?: 'normal' | 'changed' | 'cancelled'
  assessment?: string
}

export interface StudentTask {
  id: string
  title: string
  dueAt?: string
  completed: boolean
}

export interface DaySchedule {
  date: string
  lessons: Lesson[]
  tasks: StudentTask[]
  dayType: 'school' | 'weekend' | 'holiday' | 'quarter-break' | 'free-form'
  quarter: number
  academicYear: string
  notice?: string
}

export type ScheduleResult =
  | { status: 'success'; data: DaySchedule }
  | { status: 'empty'; data: DaySchedule }
  | { status: 'holiday'; data: DaySchedule }
  | { status: 'unavailable'; message: string }
