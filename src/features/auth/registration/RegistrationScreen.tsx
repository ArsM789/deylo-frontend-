import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { triggerLightImpact, triggerSelectionChanged, triggerSuccessNotification } from '../../../shared/telegram/haptics'
import { getRegistrationIdentity } from './registration-model'
import { getNextRegistrationStep, getPreviousRegistrationStep, isCityValid, isRegistrationReady, isStudentNameValid, type RegistrationStep } from './registration-flow'
import { WelcomeCarousel } from './WelcomeCarousel'
import { GlassCard } from '../../../components/liquid-glass/glass-card'
import { GlassSlideToConfirm } from '../../../components/liquid-glass/glass-slide-to-confirm'
import { sweepFrom, sweepPage } from '../../../components/liquid-glass/glass-sweep'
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

const STEPS: RegistrationStep[] = ['city', 'school', 'student', 'class', 'review', 'consent']
const CLASS_LETTERS = ['А', 'Б', 'В', 'Г', 'Д', 'Е', 'Ж', 'З']

function Brand({ className = '' }: { className?: string }) {
  return <div className={`registration-brand ${className}`}><span>Deylo</span><span className="beta-badge">BETA</span></div>
}

export function RegistrationScreen() {
  const identity = getRegistrationIdentity()
  const [step, setStep] = useState<RegistrationStep | 'welcome' | 'done'>('welcome')
  const [draft, setDraft] = useState<RegistrationDraft>(INITIAL_DRAFT)
  const [cityError, setCityError] = useState('')
  const [nameError, setNameError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const transitionTimer = useRef<number | null>(null)
  const completionStarted = useRef(false)

  useEffect(() => () => {
    if (transitionTimer.current !== null) window.clearTimeout(transitionTimer.current)
  }, [])

  const currentStepIndex = STEPS.indexOf(step as RegistrationStep)
  const progress = currentStepIndex < 0 ? 0 : ((currentStepIndex + 1) / STEPS.length) * 100
  const canContinue = useMemo(() => {
    if (step === 'city') return isCityValid(draft.city)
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
    advance('city')
  }

  const goBack = () => {
    if (isLoading) return
    const previous = getPreviousRegistrationStep(step as RegistrationStep)
    triggerLightImpact()
    setStep(previous ?? 'welcome')
  }

  const continueStep = (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault()
    if (isLoading) return
    if (step === 'city' && !isCityValid(draft.city)) {
      setCityError('Укажи название города — не менее двух символов.')
      return
    }
    if (step === 'student' && (!isStudentNameValid(draft.firstName) || !isStudentNameValid(draft.lastName))) {
      setNameError('Укажи имя и фамилию.')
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

  const updateCity = (city: string) => {
    setDraft((current) => ({ ...current, city }))
    if (cityError) setCityError('')
  }

  const updateName = (field: 'firstName' | 'lastName', value: string) => {
    setDraft((current) => ({ ...current, [field]: value }))
    if (nameError) setNameError('')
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
        <section className="registration-layout registration-layout--done">
          <Brand />
          <div className="registration-step registration-step--done" key="done">
            <div className="registration-success-mark" aria-hidden="true">✓</div>
            <p className="registration-eyebrow">BETA · ПРЕДВАРИТЕЛЬНАЯ РЕГИСТРАЦИЯ</p>
            <h1>Всё готово</h1>
            <p className="registration-description">
              Данные заполнены. Создание профиля и загрузка расписания появятся после подключения серверной части.
            </p>
            <div className="registration-summary">
              <span>{draft.firstName} {draft.lastName}</span>
              <span>{draft.city}, школа № 12</span>
              <span>{draft.classNumber}{draft.classLetter} класс</span>
            </div>
            <button className="registration-button registration-button--primary" type="button" onClick={() => { triggerLightImpact(); setStep('welcome') }}>
              На главный экран
            </button>
          </div>
        </section>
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
            {step === 'city' && (
              <>
                <h1>В каком ты городе?</h1>
                <p className="registration-description">Укажи город, в котором находится твоя школа.</p>
                <form className="registration-form" onSubmit={continueStep}>
                  <label className="registration-field">
                    <span>Город</span>
                    <input value={draft.city} onChange={(event) => updateCity(event.target.value)} placeholder="Например, Казань" autoComplete="address-level2" />
                    {cityError && <small className="registration-error">{cityError}</small>}
                  </label>
                  <button className="registration-button registration-button--primary" type="submit" disabled={!canContinue || isLoading}>
                    {isLoading ? <><span className="button-spinner" aria-hidden="true" />Загружаем…</> : <>Продолжить <span aria-hidden="true">→</span></>}
                  </button>
                </form>
              </>
            )}

            {step === 'school' && (
              <>
                <h1>Твоя школа</h1>
                <p className="registration-description">На этапе Beta Deylo работает только с одной школой.</p>
                <GlassCard material="tinted" className="registration-school-card">
                  <span className="registration-school-icon" aria-hidden="true">12</span>
                  <div><strong>Школа № 12</strong><span>{draft.city}</span></div>
                  <span className="registration-school-check" aria-label="Выбрано">✓</span>
                </GlassCard>
                <p className="registration-beta-note"><span className="beta-badge">BETA</span> Пока доступна только школа № 12. Поддержку других школ добавим позже.</p>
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
                  <label className="registration-field"><span>Имя</span><input value={draft.firstName} onChange={(event) => updateName('firstName', event.target.value)} placeholder="Имя" autoComplete="given-name" /></label>
                  <label className="registration-field"><span>Фамилия</span><input value={draft.lastName} onChange={(event) => updateName('lastName', event.target.value)} placeholder="Фамилия" autoComplete="family-name" /></label>
                  {nameError && <small className="registration-error">{nameError}</small>}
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
