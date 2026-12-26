import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { triggerLightImpact, triggerSelectionChanged, triggerSuccessNotification } from '../../../shared/telegram/haptics'
import { getRegistrationIdentity } from './registration-model'
import { getNextRegistrationStep, getPreviousRegistrationStep, isRegistrationReady, isStudentNameValid, type RegistrationStep } from './registration-flow'
import { WelcomeCarousel } from './WelcomeCarousel'
import { GlassCard } from '../../../components/liquid-glass/glass-card'
import { GlassSlideToConfirm } from '../../../components/liquid-glass/glass-slide-to-confirm'
import { sweepFrom, sweepPage } from '../../../components/liquid-glass/glass-sweep'
import { ScheduleDashboard } from '../../schedule/ScheduleDashboard'
import { getDemoProfile } from '../../schedule/schedule-api'
import './RegistrationScreen.css'
import '../../../components/liquid-glass/glass-slide-to-confirm.css'

interface RegistrationDraft {
  firstName: string
  lastName: string
  city: string
  classNumber: number | null
  classLetter: string
  consent: boolean
}

const INITIAL_DRAFT: RegistrationDraft = {
  firstName: '',
  lastName: '',
  city: 'Казань',
  classNumber: null,
  classLetter: '',
  consent: false,
}

const STEPS: RegistrationStep[] = ['school', 'student', 'class', 'review', 'consent']
const CLASS_LETTERS = ['А', 'Б', 'В', 'Г', 'Д', 'Е', 'Ж', 'З']

function Brand({ className = '' }: { className?: string }) {
  return <div className={`registration-brand ${className}`}><span>Deylo</span><span className="beta-badge">BETA</span></div>
}

export function RegistrationScreen() {
  const identity = getRegistrationIdentity()
  const [step, setStep] = useState<RegistrationStep | 'welcome' | 'done'>('welcome')
  const [draft, setDraft] = useState<RegistrationDraft>(INITIAL_DRAFT)
  const [nameTouched, setNameTouched] = useState({ firstName: false, lastName: false })
  const [isLoading, setIsLoading] = useState(false)
  const transitionTimer = useRef<number | null>(null)
  const completionStarted = useRef(false)

  useEffect(() => () => {
    if (transitionTimer.current !== null) window.clearTimeout(transitionTimer.current)
  }, [])

  const currentStepIndex = STEPS.indexOf(step as RegistrationStep)
  const progress = currentStepIndex < 0 ? 0 : ((currentStepIndex + 1) / STEPS.length) * 100
  const canContinue = useMemo(() => {
    if (step === 'school') return true
    if (step === 'student') return isStudentNameValid(draft.firstName) && isStudentNameValid(draft.lastName)
    if (step === 'class') return draft.classNumber !== null && !!draft.classLetter
    if (step === 'review') return true
    if (step === 'consent') return isRegistrationReady(draft)
    return false
  }, [draft, step])

  const advance = (next: RegistrationStep | 'done') => {
    setIsLoading(true)
    transitionTimer.current = window.setTimeout(() => {
      setStep(next)
      setIsLoading(false)
      transitionTimer.current = null
      triggerSelectionChanged()
    }, 500)
  }

  const start = () => {
    if (isLoading) return
    triggerLightImpact()
    advance('school')
  }

  const goBack = () => {
    if (isLoading) return
    const previous = getPreviousRegistrationStep(step as RegistrationStep)
    triggerLightImpact()
    setStep(previous ?? 'welcome')
  }

  const firstNameError = nameTouched.firstName && !isStudentNameValid(draft.firstName)
    ? 'Используй русские буквы без пробелов и знаков.'
    : ''
  const lastNameError = nameTouched.lastName && !isStudentNameValid(draft.lastName)
    ? 'Используй не менее 3 русских букв, без пробелов и символов.'
    : ''

  const continueStep = (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault()
    if (isLoading) return
    if (step === 'student' && (!isStudentNameValid(draft.firstName) || !isStudentNameValid(draft.lastName))) {
      setNameTouched({ firstName: true, lastName: true })
      return
    }
    if (step === 'class' && (!draft.classNumber || !draft.classLetter)) return
    if (step === 'consent' && !draft.consent) return
    triggerLightImpact()
    const next = getNextRegistrationStep(step as RegistrationStep)
    if (next) advance(next)
  }

  const completeRegistration = async () => {
    // The slider locks itself while pending; this guard also protects against duplicate
    // callbacks from rapid pointer/key events or a repeated browser event.
    if (completionStarted.current) return
    completionStarted.current = true

    const work = new Promise<void>((resolve) => window.setTimeout(resolve, 500))
    const slider = document.querySelector('.registration-slide-wrap [role="slider"]')
    const change = () => {
      flushSync(() => {
        triggerSuccessNotification()
        setStep('done')
      })
    }

    // Sweep is progressive enhancement: unsupported browsers still complete the flow normally.
    const swept = slider instanceof HTMLElement
      ? sweepPage({ ...sweepFrom(slider, 'center'), work, change })
      : false

    if (!swept) {
      await work
      change()
      return
    }

    // sweepPage invokes change after work settles, inside the View Transition.
    await work
  }

  const updateName = (field: 'firstName' | 'lastName', value: string) => {
    setDraft((current) => ({ ...current, [field]: value }))
  }

  return (
    <main className="welcome-screen">
      <div className="welcome-screen__atmosphere" aria-hidden="true">
        <span className="atmosphere-orb atmosphere-orb--blue" />
        <span className="atmosphere-orb atmosphere-orb--violet" />
        <span className="atmosphere-orb atmosphere-orb--mist" />
      </div>

      {step === 'welcome' ? (
        <>
          <section className="welcome-hero" aria-labelledby="brand-title">
            <div className="welcome-hero__content"><WelcomeCarousel /></div>
          </section>
          <section className="welcome-panel welcome-panel--welcome">
            <div className="welcome-panel__content">
              <h2 className="welcome-title" id="welcome-title">
                <span>{identity.displayName ? 'Добро пожаловать,' : 'Добро пожаловать'}</span>
                {identity.displayName && (
                  <span className="welcome-title__name">
                    {identity.avatarUrl && <img className="welcome-avatar" src={identity.avatarUrl} alt="" referrerPolicy="no-referrer" />}
                    {identity.displayName}
                  </span>
                )}
              </h2>
              <p className="welcome-subtitle">твой утренний помощник</p>
              <div className="welcome-actions">
                <button className="welcome-button welcome-button--primary" type="button" onClick={start} disabled={isLoading}>
                  {isLoading ? <><span className="button-spinner" aria-hidden="true" />Подготавливаем…</> : <>Начать <span aria-hidden="true">→</span></>}
                </button>
                <p className="welcome-privacy">Регистрация займёт около минуты. Пароль и номер телефона не нужны.</p>
              </div>
            </div>
          </section>
        </>
      ) : step === 'done' ? (
        <ScheduleDashboard
          profile={getDemoProfile(draft.firstName, draft.lastName, `${draft.classNumber}${draft.classLetter}`)}
          avatarUrl={identity.avatarUrl}
        />
      ) : (
        <section className="registration-layout" aria-label="Регистрация ученика">
          <header className="registration-header">
            <button className="registration-back" type="button" onClick={goBack} aria-label="Назад" disabled={isLoading}>
              <span aria-hidden="true">←</span>
            </button>
            <Brand />
            <span className="registration-counter">{currentStepIndex + 1} / {STEPS.length}</span>
          </header>

          <div className="registration-progress" aria-label={`Шаг ${currentStepIndex + 1} из ${STEPS.length}`}>
            <span style={{ width: `${progress}%` }} />
          </div>

          <div className="registration-step" key={step}>
            <p className="registration-eyebrow">НАСТРОИМ DEYLO ПОД ТЕБЯ</p>
            {step === 'school' && (
              <>
                <h1>Где ты учишься?</h1>
                <p className="registration-description">Укажи город и школу, в которых учишься.</p>
                <div className="registration-school-fields" aria-label="Доступные город и школа">
                  <div className="registration-school-select">
                    <span className="registration-school-select__label">Город</span>
                    <div className="registration-school-select__value" aria-disabled="true">
                      <span>Казань</span><span className="registration-school-select__chevron" aria-hidden="true">⌄</span>
                    </div>
                  </div>
                  <div className="registration-school-select">
                    <span className="registration-school-select__label">Школа</span>
                    <div className="registration-school-select__value" aria-disabled="true">
                      <span>Школа № 12</span><span className="registration-school-select__chevron" aria-hidden="true">⌄</span>
                    </div>
                  </div>
                </div>
                <p className="registration-beta-note">Пока доступна только школа № 12 в Казани.</p>
                <button className="registration-button registration-button--primary" type="button" onClick={() => continueStep()} disabled={isLoading}>
                  {isLoading ? <><span className="button-spinner" aria-hidden="true" />Загружаем…</> : <>Продолжить <span aria-hidden="true">→</span></>}
                </button>
              </>
            )}

            {step === 'student' && (
              <>
                <h1>Как тебя зовут?</h1>
                <p className="registration-description">Укажи имя и фамилию, чтобы отображать их в твоём профиле.</p>
                <form className="registration-form" onSubmit={continueStep}>
                  <label className="registration-field" htmlFor="student-first-name">
                    <span>Имя</span>
                    <input id="student-first-name" value={draft.firstName} onChange={(event) => updateName('firstName', event.target.value)} onBlur={() => setNameTouched((current) => ({ ...current, firstName: true }))} placeholder="Например, Арсений" autoComplete="given-name" autoCapitalize="words" spellCheck={false} maxLength={40} aria-invalid={Boolean(firstNameError)} aria-describedby={firstNameError ? 'student-first-name-error' : 'student-name-hint'} />
                    {firstNameError && <small className="registration-error" id="student-first-name-error">{firstNameError}</small>}
                  </label>
                  <label className="registration-field" htmlFor="student-last-name">
                    <span>Фамилия</span>
                    <input id="student-last-name" value={draft.lastName} onChange={(event) => updateName('lastName', event.target.value)} onBlur={() => setNameTouched((current) => ({ ...current, lastName: true }))} placeholder="Например, Иванов" autoComplete="family-name" autoCapitalize="words" spellCheck={false} maxLength={40} aria-invalid={Boolean(lastNameError)} aria-describedby={lastNameError ? 'student-last-name-error' : 'student-name-hint'} />
                    {lastNameError && <small className="registration-error" id="student-last-name-error">{lastNameError}</small>}
                  </label>
                  <small className="registration-name-hint" id="student-name-hint">Имя и фамилия — на русском языке, без лишних пробелов.</small>
                  <button className="registration-button registration-button--primary" type="submit" disabled={!canContinue || isLoading}>
                    {isLoading ? <><span className="button-spinner" aria-hidden="true" />Загружаем…</> : <>Продолжить <span aria-hidden="true">→</span></>}
                  </button>
                </form>
              </>
            )}

            {step === 'class' && (
              <>
                <h1>Твой класс</h1>
                <p className="registration-description">Выбери номер класса и его букву.</p>
                <span className="registration-field-label">Класс</span>
                <div className="class-grid" role="group" aria-label="Выбери класс">
                  {Array.from({ length: 11 }, (_, index) => index + 1).map((classNumber) => (
                    <button className={`class-option${draft.classNumber === classNumber ? ' is-selected' : ''}`} key={classNumber} type="button" aria-pressed={draft.classNumber === classNumber} onClick={() => { triggerSelectionChanged(); setDraft((current) => ({ ...current, classNumber })) }}>{classNumber}</button>
                  ))}
                </div>
                <span className="registration-field-label registration-field-label--letter">Буква класса</span>
                <div className="letter-grid" role="group" aria-label="Выбери букву класса">
                  {CLASS_LETTERS.map((letter) => <button className={`letter-option${draft.classLetter === letter ? ' is-selected' : ''}`} key={letter} type="button" aria-pressed={draft.classLetter === letter} onClick={() => { triggerSelectionChanged(); setDraft((current) => ({ ...current, classLetter: letter })) }}>{letter}</button>)}
                </div>
                <button className="registration-button registration-button--primary" type="button" disabled={!canContinue || isLoading} onClick={() => continueStep()}>
                  {isLoading ? <><span className="button-spinner" aria-hidden="true" />Загружаем…</> : <>Продолжить <span aria-hidden="true">→</span></>}
                </button>
              </>
            )}

            {step === 'review' && (
              <>
                <h1>Проверь данные</h1>
                <p className="registration-description">Убедись, что всё указано верно.</p>
                <GlassCard material="tinted" className="registration-glass-card">
                  <div className="registration-review-row"><span>Имя</span><strong>{draft.firstName} {draft.lastName}</strong></div>
                  <div className="registration-review-row"><span>Город</span><strong>{draft.city}</strong></div>
                  <div className="registration-review-row"><span>Школа</span><strong>№ 12</strong></div>
                  <div className="registration-review-row"><span>Класс</span><strong>{draft.classNumber}{draft.classLetter}</strong></div>
                </GlassCard>
                <button className="registration-button registration-button--primary" type="button" onClick={() => continueStep()} disabled={isLoading}>
                  {isLoading ? <><span className="button-spinner" aria-hidden="true" />Загружаем…</> : <>Всё верно <span aria-hidden="true">→</span></>}
                </button>
              </>
            )}

            {step === 'consent' && (
              <>
                <h1>Подтверди данные</h1>
                <p className="registration-description">Проверь информацию и сдвинь ползунок, чтобы завершить предварительную регистрацию.</p>
                <label className="registration-consent">
                  <input type="checkbox" checked={draft.consent} onChange={(event) => { triggerSelectionChanged(); setDraft((current) => ({ ...current, consent: event.target.checked })) }} />
                  <span>Я подтверждаю, что указанные данные верны и могут использоваться для настройки моего профиля.</span>
                </label>
                <p className="registration-hint">Пока это демонстрационный этап: данные ещё не отправляются на сервер и не сохраняются в профиле.</p>
                <div className="registration-slide-wrap">
                  <GlassSlideToConfirm
                    disabled={!draft.consent}
                    size="xl"
                    fillClassName="bg-white text-[#171923]"
                    pendingLabel="Подтверждаем…"
                    successLabel="Готово"
                    errorLabel="Не удалось завершить. Попробуй ещё раз"
                    threshold={0.82}
                    hint={false}
                    shimmer={false}
                    onConfirm={completeRegistration}
                    onConfirmError={() => { completionStarted.current = false; triggerLightImpact() }}
                  >
                    Завершить регистрацию
                  </GlassSlideToConfirm>
                  {!draft.consent && (
                    <p className="registration-slide-hint">Сначала подтверди данные галочкой выше.</p>
                  )}
                </div>
              </>
            )}
          </div>
        </section>
      )}
    </main>
  )
}
