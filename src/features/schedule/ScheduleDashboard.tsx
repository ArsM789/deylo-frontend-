import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getDaySchedule } from './schedule-api'
import { deyloApi, type GradeItem, type HomeworkItem, type SyncItem } from '../../shared/api/client'
import type { DaySchedule, Lesson, StudentProfile, StudentTask } from './schedule-types'
import { triggerLightImpact, triggerSelectionChanged } from '../../shared/telegram/haptics'
import './ScheduleDashboard.css'

type Tab = 'schedule' | 'homework' | 'profile'
type LoadState = 'loading' | 'ready' | 'error'

const DAY_NAMES = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']

function startOfWeek(date: Date): Date {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  result.setDate(result.getDate() - ((result.getDay() + 6) % 7))
  return result
}
function addDays(date: Date, amount: number): Date {
  const result = new Date(date)
  result.setDate(result.getDate() + amount)
  return result
}
function parseLocalDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}
function dateKey(date: Date): string {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}
function greeting(date: Date): string {
  const hour = date.getHours()
  if (hour < 5) return 'Доброй ночи'
  if (hour < 12) return 'Доброе утро'
  if (hour < 18) return 'Добрый день'
  return 'Добрый вечер'
}
function Icon({ name }: { name: 'calendar' | 'book' | 'user' | 'chevron' | 'check' | 'clock' | 'task' }) {
  const common = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true as const }
  if (name === 'calendar') return <svg {...common}><rect x="3.5" y="5" width="17" height="16" rx="3"/><path d="M7.5 3v4M16.5 3v4M4 9.5h16"/></svg>
  if (name === 'book') return <svg {...common}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22z"/><path d="M4 5.5v14A2.5 2.5 0 0 1 6.5 17H20"/></svg>
  if (name === 'user') return <svg {...common}><circle cx="12" cy="8" r="3.5"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/></svg>
  if (name === 'chevron') return <svg {...common}><path d="m9 18 6-6-6-6"/></svg>
  if (name === 'check') return <svg {...common}><path d="m5 12 4 4L19 6"/></svg>
  if (name === 'clock') return <svg {...common}><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
  return <svg {...common}><path d="M8 3h8M8 3v3h8V3M6 5H4v16h16V5h-2M8 12h8M8 16h5"/></svg>
}

function LessonCard({ lesson }: { lesson: Lesson }) {
  return (
    <article className={`schedule-lesson${lesson.status === 'changed' ? ' schedule-lesson--changed' : ''}${lesson.status === 'cancelled' ? ' schedule-lesson--cancelled' : ''}`}>
      <div className="schedule-lesson__meta">
        <span className="schedule-lesson__order">{lesson.order} урок</span>
        {lesson.status === 'changed' && <span className="schedule-status">Замена</span>}
        {lesson.status === 'cancelled' && <span className="schedule-status">Отменён</span>}{lesson.assessment && <span className="schedule-status">{lesson.assessment}</span>}
      </div>
      <h3>{lesson.status === 'changed' && lesson.originalSubject && <span className="schedule-lesson__original">{lesson.originalSubject}</span>}{lesson.subject}</h3>
      {lesson.homework && <div className="schedule-homework"><span className="schedule-homework__label"><Icon name="book"/> Домашнее задание</span><p>{lesson.homework}</p></div>}
    </article>
  )
}

function TasksBlock({ tasks, onToggle }: { tasks: StudentTask[]; onToggle: (id: string) => void }) {
  if (!tasks.length) return null
  return <section className="schedule-tasks"><div className="schedule-section-heading"><h2>Мои задачи</h2><span>{tasks.filter((task) => !task.completed).length} осталось</span></div>
    {tasks.map((task) => <button key={task.id} className={`schedule-task${task.completed ? ' is-complete' : ''}`} onClick={() => onToggle(task.id)} type="button" aria-pressed={task.completed}>
      <span className="schedule-task__check">{task.completed && <Icon name="check"/>}</span><span className="schedule-task__title">{task.title}</span>{task.dueAt && <time>{task.dueAt}</time>}
    </button>)}
  </section>
}

const ONBOARDING_STORAGE_KEY = 'deylo:onboarding:v1'

const ONBOARDING_PAGES = [
  { icon: 'calendar', eyebrow: 'ТВОЙ ШКОЛЬНЫЙ ДЕНЬ', title: 'Расписание всегда под рукой', description: 'Смотри уроки на сегодня и всю неделю. Замены и изменения будут отображаться прямо в расписании.', accent: 'blue' },
  { icon: 'book', eyebrow: 'БЕЗ ЗАБЫТЫХ ЗАДАНИЙ', title: 'Домашка и задачи в одном месте', description: 'Проверяй задания, отмечай выполненное и следи за личными делами и сроками.', accent: 'violet' },
  { icon: 'spark', eyebrow: 'ВСЁ В ОДНОМ DEYLO', title: 'Важное — без лишнего шума', description: 'Оценки, обновления и школьные события собраны в одном понятном пространстве.', accent: 'cyan' },
] as const

function OnboardingIcon({ name }: { name: (typeof ONBOARDING_PAGES)[number]['icon'] }) {
  const common = { width: 31, height: 31, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true as const }
  if (name === 'calendar') return <svg {...common}><rect x="3.5" y="5" width="17" height="16" rx="3"/><path d="M7.5 3v4M16.5 3v4M4 9.5h16M8 13h3M8 16h6"/></svg>
  if (name === 'book') return <svg {...common}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22z"/><path d="M4 5.5v14A2.5 2.5 0 0 1 6.5 17H20M8 8h8M8 12h6"/></svg>
  return <svg {...common}><path d="m12 2 1.9 6.1L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.9L12 2Z"/><path d="m19 16 .9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9L19 16Z"/></svg>
}

function Onboarding({ onComplete }: { onComplete: () => void }) {
  const [page, setPage] = useState(0)
  const current = ONBOARDING_PAGES[page]
  const finish = () => {
    try { window.localStorage.setItem(ONBOARDING_STORAGE_KEY, 'done') } catch { /* Storage can be disabled in embedded browsers. */ }
    onComplete()
  }
  return (
    <div className={`onboarding-overlay onboarding-overlay--${current.accent}`} role="dialog" aria-modal="true" aria-labelledby="onboarding-title" aria-describedby="onboarding-description">
      <div className="onboarding-glow" aria-hidden="true" />
      <div className="onboarding-topline"><span className="onboarding-brand">Deylo <span>BETA</span></span><button type="button" className="onboarding-skip" onClick={finish}>Пропустить</button></div>
      <div className="onboarding-progress" aria-label={`Экран ${page + 1} из ${ONBOARDING_PAGES.length}`}>{ONBOARDING_PAGES.map((item, index) => <span key={item.title} className={index <= page ? 'is-filled' : ''} />)}</div>
      <div className="onboarding-content" key={current.title}>
        <div className="onboarding-art" aria-hidden="true"><div className="onboarding-art__halo"/><div className="onboarding-art__icon"><OnboardingIcon name={current.icon}/></div><span className="onboarding-art__spark onboarding-art__spark--one"/><span className="onboarding-art__spark onboarding-art__spark--two"/></div>
        <p className="onboarding-eyebrow">{current.eyebrow}</p>
        <h1 id="onboarding-title">{current.title}</h1>
        <p id="onboarding-description">{current.description}</p>
      </div>
      <div className="onboarding-footer"><div className="onboarding-dots" aria-hidden="true">{ONBOARDING_PAGES.map((item, index) => <span key={item.title} className={index === page ? 'is-active' : ''}/>)}</div><button type="button" className="onboarding-next" onClick={() => page === ONBOARDING_PAGES.length - 1 ? finish() : setPage((value) => value + 1)}>{page === ONBOARDING_PAGES.length - 1 ? 'Начать пользоваться' : 'Далее'}<span aria-hidden="true">→</span></button></div>
    </div>
  )
}


export function ScheduleDashboard({ profile, avatarUrl }: { profile: StudentProfile; avatarUrl: string | null }) {
  const today = useMemo(() => new Date(), [])
  const [selectedDate, setSelectedDate] = useState(() => new Date(today.getFullYear(), today.getMonth(), today.getDate()))
  const [schedule, setSchedule] = useState<DaySchedule | null>(null)
  const [loadState, setLoadState] = useState<LoadState>('loading')
  const [activeTab, setActiveTab] = useState<Tab>('schedule')
  const [reloadToken, setReloadToken] = useState(0)
  const [refreshNotice, setRefreshNotice] = useState('')
  const [visibleWeekIndex, setVisibleWeekIndex] = useState(52)
  const [tasks, setTasks] = useState<StudentTask[]>([])
  const [homework, setHomework] = useState<HomeworkItem[]>([])
  const [homeworkState, setHomeworkState] = useState<LoadState>('loading')
  const [grades, setGrades] = useState<GradeItem[]>([])
  const [syncItems, setSyncItems] = useState<SyncItem[]>([])
  const [profileState, setProfileState] = useState<LoadState>('loading')
  const [taskError, setTaskError] = useState('')
  const [showOnboarding, setShowOnboarding] = useState(() => {
    try { return window.localStorage.getItem(ONBOARDING_STORAGE_KEY) !== 'done' } catch { return true }
  })
  const weekScroller = useRef<HTMLDivElement>(null)
  const weekRefs = useRef(new Map<number, HTMLDivElement>())
  const requestId = useRef(0)
  const weekScrollTimer = useRef<number | null>(null)
  const selectedKey = dateKey(selectedDate)
  const weeks = useMemo(() => Array.from({ length: 105 }, (_, index) => {
    const monday = startOfWeek(today)
    return addDays(monday, (index - 52) * 7)
  }), [today])

  useEffect(() => {
    const element = weekRefs.current.get(startOfWeek(today).getTime())
    if (element && weekScroller.current) {
      weekScroller.current.scrollLeft = element.offsetLeft - (weekScroller.current.clientWidth - element.clientWidth) / 2
    }
  }, [today])

  useEffect(() => {
    const controller = new AbortController()
    const id = ++requestId.current
    getDaySchedule(selectedDate, profile, controller.signal).then((result) => {
      if (id !== requestId.current) return
      if (result.status === 'unavailable') {
        setLoadState('error')
        setSchedule(null)
        return
      }
      setSchedule(result.data)
      setTasks(result.data.tasks)
      setLoadState('ready')
    }).catch((error: unknown) => {
      if (error instanceof DOMException && error.name === 'AbortError') return
      if (id === requestId.current) setLoadState('error')
    })
    return () => controller.abort()
  }, [selectedDate, profile, reloadToken])

  const scrollToWeek = useCallback((date: Date, behavior: ScrollBehavior = 'smooth') => {
    const monday = startOfWeek(date)
    const index = weeks.findIndex((week) => week.getTime() === monday.getTime())
    const target = weekRefs.current.get(monday.getTime())
    if (index >= 0) setVisibleWeekIndex(index)
    if (target && weekScroller.current) {
      const container = weekScroller.current
      const targetLeft = target.getBoundingClientRect().left - container.getBoundingClientRect().left + container.scrollLeft
      container.scrollTo({
        left: targetLeft - (container.clientWidth - target.clientWidth) / 2,
        behavior,
      })
    }
  }, [weeks])
  useEffect(() => {
    if (activeTab !== 'schedule') return
    const frame = window.requestAnimationFrame(() => scrollToWeek(selectedDate, 'auto'))
    return () => window.cancelAnimationFrame(frame)
  }, [activeTab, scrollToWeek, selectedDate])

  const selectDate = useCallback((date: Date) => {
    triggerSelectionChanged()
    setLoadState('loading')
    setSelectedDate(new Date(date.getFullYear(), date.getMonth(), date.getDate()))
  }, [])
  const moveWeek = useCallback((direction: number) => {
    const nextDate = addDays(selectedDate, direction * 7)
    if (weeks.some((week) => week.getTime() === startOfWeek(nextDate).getTime())) {
      selectDate(nextDate)
      scrollToWeek(nextDate)
    }
  }, [selectedDate, weeks, selectDate, scrollToWeek])
  const handleWeekScroll = useCallback(() => {
    if (weekScrollTimer.current !== null) window.clearTimeout(weekScrollTimer.current)
    weekScrollTimer.current = window.setTimeout(() => {
      const container = weekScroller.current
      if (!container) return
      const center = container.scrollLeft + container.clientWidth / 2
      let nearest: HTMLDivElement | null = null
      let nearestDistance = Number.POSITIVE_INFINITY
      weekRefs.current.forEach((element) => {
        const elementCenter = element.offsetLeft + element.clientWidth / 2
        const distance = Math.abs(elementCenter - center)
        if (distance < nearestDistance) { nearest = element; nearestDistance = distance }
      })
      if (nearest) {
        const weekStart = parseLocalDate((nearest as HTMLDivElement).dataset.weekStart || '')
        const nextIndex = weeks.findIndex((week) => week.getTime() === weekStart.getTime())
        if (nextIndex >= 0) setVisibleWeekIndex(nextIndex)
      }
      weekScrollTimer.current = null
    }, 90)
  }, [weeks])

  useEffect(() => () => { if (weekScrollTimer.current !== null) window.clearTimeout(weekScrollTimer.current) }, [])

  const toggleTask = useCallback(async (id: string) => {
    triggerLightImpact()
    const previous = tasks.find((task) => task.id === id)
    if (!previous) return
    const nextCompleted = !previous.completed
    setTaskError('')
    setTasks((current) => current.map((task) => task.id === id ? { ...task, completed: nextCompleted } : task))
    try {
      await deyloApi.updateTask(Number(id), nextCompleted ? 'completed' : 'pending')
    } catch (error) {
      setTasks((current) => current.map((task) => task.id === id ? previous : task))
      setTaskError(error instanceof Error ? error.message : 'Не удалось сохранить задачу.')
    }
  }, [tasks])

  useEffect(() => {
    if (activeTab !== 'homework') return
    const controller = new AbortController()
    deyloApi.homework(controller.signal).then((result) => {
      setHomework(result.items)
      setHomeworkState('ready')
    }).catch((error: unknown) => {
      if (error instanceof DOMException && error.name === 'AbortError') return
      setHomeworkState('error')
    })
    return () => controller.abort()
  }, [activeTab, reloadToken])

  useEffect(() => {
    if (activeTab !== 'profile') return
    const controller = new AbortController()
    Promise.all([deyloApi.grades(controller.signal), deyloApi.syncStatus(controller.signal)]).then(([gradePage, sync]) => {
      setGrades(gradePage.items)
      setSyncItems(sync.items)
      setProfileState('ready')
    }).catch((error: unknown) => {
      if (error instanceof DOMException && error.name === 'AbortError') return
      setProfileState('error')
    })
    return () => controller.abort()
  }, [activeTab, reloadToken])

  const name = `${profile.firstName} ${profile.lastName}`.trim()
  const isToday = selectedKey === dateKey(today)

  return <main className="dashboard-shell">
    <header className="dashboard-header">
      <div className="dashboard-greeting"><span>{greeting(new Date())},</span><h1>{name || 'Ученик'}</h1></div>
      <div className="dashboard-avatar" aria-label="Аватар пользователя">{avatarUrl ? <img src={avatarUrl} alt="" referrerPolicy="no-referrer"/> : <span>{(profile.firstName[0] || 'У').toUpperCase()}{(profile.lastName[0] || '').toUpperCase()}</span>}</div>
    </header>

    {activeTab === 'schedule' && <section className="dashboard-calendar" aria-label="Выбор даты">
      <div className="dashboard-calendar__top"><div><p>{selectedDate.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' })}</p></div><div className="dashboard-calendar__actions"><button type="button" onClick={() => { selectDate(today); scrollToWeek(today) }} disabled={isToday && visibleWeekIndex === weeks.findIndex((week) => week.getTime() === startOfWeek(today).getTime())}>Сегодня</button><button type="button" aria-label="Обновить расписание" onClick={() => { setLoadState('loading'); setRefreshNotice('Расписание обновлено'); setReloadToken((value) => value + 1); window.setTimeout(() => setRefreshNotice(''), 2200) }}>↻</button><button type="button" aria-label="Предыдущая неделя" onClick={() => moveWeek(-1)}>‹</button><button type="button" aria-label="Следующая неделя" onClick={() => moveWeek(1)}>›</button></div></div>
      <div className="dashboard-week" ref={weekScroller} onScroll={handleWeekScroll} aria-label="Недели">
        {weeks.map((monday) => {
          const mondayKey = monday.getTime()
          return <div className="dashboard-week__page" key={mondayKey} data-week-start={dateKey(monday)} ref={(node) => { if (node) weekRefs.current.set(mondayKey, node); else weekRefs.current.delete(mondayKey) }}>
            {Array.from({ length: 7 }, (_, index) => {
              const date = addDays(monday, index)
              const key = dateKey(date)
              const selected = key === selectedKey
              const todayDate = key === dateKey(today)
              return <button type="button" key={key} className={`dashboard-day${selected ? ' is-selected' : ''}${todayDate ? ' is-today' : ''}`} aria-pressed={selected} aria-current={todayDate ? 'date' : undefined} aria-label={date.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })} onClick={() => selectDate(date)}>
                <span className="dashboard-day__name">{DAY_NAMES[index]}</span><span className="dashboard-day__number">{date.getDate()}</span>
              </button>
            })}
          </div>
        })}
      </div>
    </section>}

    <section className="dashboard-content" key={activeTab}>
      {activeTab === 'schedule' ? <>
        <div className="schedule-heading"><h2>{isToday ? 'Расписание на сегодня' : 'Расписание'}</h2></div>
        {refreshNotice && <p className="schedule-toast" role="status">{refreshNotice}</p>}
        {taskError && <p className="schedule-notice" role="alert">{taskError}</p>}
        {loadState === 'loading' && <div className="schedule-state"><span className="schedule-spinner"/><p>Загружаем расписание…</p></div>}
        {loadState === 'error' && <div className="schedule-state"><div className="schedule-state__icon">!</div><h3>Не удалось загрузить данные</h3><p>Проверь соединение и попробуй ещё раз.</p><button type="button" onClick={() => { setLoadState('loading'); setReloadToken((value) => value + 1) }}>Повторить</button></div>}
        {loadState === 'ready' && schedule && <>
          {schedule.notice && <p className="schedule-notice">{schedule.notice}</p>}
          {schedule.dayType !== 'school' ? <div className="schedule-state schedule-state--holiday"><div className="schedule-state__icon">✦</div><h3>{schedule.dayType === 'weekend' ? 'Выходной' : schedule.dayType === 'free-form' ? 'Свободная форма' : schedule.dayType === 'quarter-break' ? 'Каникулы' : 'Праздничный день'}</h3><p>{schedule.notice}</p></div> : <>
            <TasksBlock tasks={tasks} onToggle={toggleTask}/>
            {schedule.lessons.length ? <div className="schedule-lessons">{schedule.lessons.map((lesson) => <div key={lesson.id}><LessonCard lesson={lesson}/></div>)}</div> : <div className="schedule-state"><h3>На этот день уроков нет</h3><p>Пока расписание пустое. Можно заняться своими задачами.</p></div>}
            {!tasks.length && !schedule.lessons.length && <div className="schedule-state"><h3>Пока здесь пусто</h3><p>Когда появятся уроки и задачи, они будут отображаться здесь.</p></div>}
          </>}
        </>}
      </> : activeTab === 'homework' ? <section className="dashboard-homework"><div className="schedule-heading"><h2>Домашние задания</h2></div>{homeworkState === 'loading' && <div className="schedule-state"><span className="schedule-spinner"/><p>Загружаем задания…</p></div>}{homeworkState === 'error' && <div className="schedule-state"><h3>Не удалось загрузить задания</h3><button type="button" onClick={() => setReloadToken((value) => value + 1)}>Повторить</button></div>}{homeworkState === 'ready' && (homework.length ? homework.map((item) => <article className="schedule-lesson" key={item.id}><div className="schedule-lesson__meta"><span className="schedule-lesson__order">{item.subject}</span><span className="schedule-status">{item.status === 'completed' ? 'Выполнено' : 'К выполнению'}</span></div><p>{item.description}</p>{item.due_date && <time>До {new Date(item.due_date + 'T00:00:00').toLocaleDateString('ru-RU')}</time>}<button type="button" onClick={async () => { const status = item.status === 'completed' ? 'pending' : 'completed'; try { const updated = await deyloApi.setHomeworkStatus(item.id, status); setHomework((current) => current.map((entry) => entry.id === item.id ? updated : entry)) } catch { setTaskError('Не удалось обновить статус домашнего задания.') } }}>{item.status === 'completed' ? 'Вернуть в активные' : 'Отметить выполненным'}</button></article>) : <div className="schedule-state"><h3>Домашних заданий пока нет</h3></div>)}</section> : <section className="dashboard-profile"><div className="schedule-heading"><h2>Профиль</h2></div><div className="schedule-lesson"><strong>{name}</strong><p>{profile.city} · {profile.schoolName} · {profile.className}</p></div>{profileState === 'loading' && <div className="schedule-state"><span className="schedule-spinner"/><p>Загружаем профиль…</p></div>}{profileState === 'error' && <div className="schedule-state"><p>Не удалось загрузить оценки и статус синхронизации.</p><button type="button" onClick={() => setReloadToken((value) => value + 1)}>Повторить</button></div>}{profileState === 'ready' && <><div className="schedule-section-heading"><h2>Последние оценки</h2></div>{grades.length ? grades.map((grade) => <article className="schedule-lesson" key={grade.id}><div className="schedule-lesson__meta"><span className="schedule-lesson__order">{grade.subject}</span><strong>{grade.value}</strong></div><p>{grade.assessment_type || 'Оценка'} · {new Date(grade.grade_date + 'T00:00:00').toLocaleDateString('ru-RU')}</p></article>) : <p className="schedule-notice">Оценок пока нет.</p>}<div className="schedule-section-heading"><h2>Синхронизация данных</h2></div>{syncItems.map((item) => <div className="schedule-lesson" key={item.entity_type}><div className="schedule-lesson__meta"><span className="schedule-lesson__order">{({ profile: 'Профиль', schedule: 'Расписание', homework: 'Домашние задания', grades: 'Оценки' } as Record<string, string>)[item.entity_type] ?? item.entity_type}</span><span className="schedule-status">{item.status === 'success' ? 'Готово' : item.status === 'running' ? 'Обновляется' : item.status === 'error' ? 'Ошибка' : 'Нет данных'}</span></div>{item.last_synced_at && <p>Обновлено: {new Date(item.last_synced_at).toLocaleString('ru-RU')}</p>}{item.last_error && <p role="alert">{item.last_error}</p>}</div>)}</>}</section>}
    </section>

    {showOnboarding && <Onboarding onComplete={() => setShowOnboarding(false)}/>}

    <nav className="dashboard-tabbar" aria-label="Основная навигация">
      {([{ id: 'schedule', label: 'Расписание', icon: 'calendar' }, { id: 'homework', label: 'Домашка', icon: 'book' }, { id: 'profile', label: 'Профиль', icon: 'user' }] as const).map((item) => <button type="button" key={item.id} className={`dashboard-tab${activeTab === item.id ? ' is-active' : ''}`} aria-current={activeTab === item.id ? 'page' : undefined} onClick={() => { if (activeTab !== item.id) { triggerSelectionChanged(); setActiveTab(item.id) } }}><span className="dashboard-tab__icon"><Icon name={item.icon}/></span><span>{item.label}</span></button>)}
    </nav>
  </main>
}


