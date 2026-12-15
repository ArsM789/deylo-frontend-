import { useMemo, useState, type FormEvent } from 'react'
import { triggerLightImpact, triggerSelectionChanged, triggerSuccessNotification } from '../../../shared/telegram/haptics'
import { getRegistrationIdentity } from './registration-model'
import { getNextRegistrationStep, getPreviousRegistrationStep, isCityValid, isRegistrationReady, isSchoolValid, type RegistrationStep } from './registration-flow'
import { WelcomeCarousel } from './WelcomeCarousel'
import { GlassCard } from '../../../components/liquid-glass/glass-card'
import './RegistrationScreen.css'

interface RegistrationDraft {
  city: string
  school: string
  classNumber: number | null
  consent: boolean
}

const INITIAL_DRAFT: RegistrationDraft = {
  city: 'Казань',
  school: '',
  classNumber: null,
  consent: false,
}

const STEPS: RegistrationStep[] = ['city', 'school', 'class', 'review', 'consent']
const STEP_LABELS = ['Город', 'Школа', 'Класс', 'Проверка', 'Согласие']

export function RegistrationScreen() {
  const identity = getRegistrationIdentity()
  const [step, setStep] = useState<RegistrationStep | 'welcome' | 'done'>('welcome')
  const [draft, setDraft] = useState<RegistrationDraft>(INITIAL_DRAFT)
  const [cityError, setCityError] = useState('')
  const [schoolError, setSchoolError] = useState('')
  const [submitState, setSubmitState] = useState<'idle' | 'preparing'>('idle')

  const currentStepIndex = STEPS.indexOf(step as RegistrationStep)
  const progress = currentStepIndex < 0 ? 0 : ((currentStepIndex + 1) / STEPS.length) * 100
  const canContinue = useMemo(() => {
    if (step === 'city') return isCityValid(draft.city)
    if (step === 'school') return isSchoolValid(draft.school)
    if (step === 'class') return draft.classNumber !== null
    if (step === 'review') return true
    if (step === 'consent') return isRegistrationReady(draft)
    return false
  }, [draft, step])

  const start = () => {
    triggerLightImpact()
    setStep('city')
  }

  const goBack = () => {
    const previous = getPreviousRegistrationStep(step as RegistrationStep)
    triggerLightImpact()
    setStep(previous ?? 'welcome')
  }

  const continueStep = (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault()
    if (step === 'city' && !isCityValid(draft.city)) {
      setCityError('Укажи название города — не менее двух символов.')
      return
    }
    if (step === 'school' && !isSchoolValid(draft.school)) {
      setSchoolError('Укажи название школы — не менее трёх символов.')
      return
    }
    if (step === 'class' && draft.classNumber === null) return
    if (step === 'consent' && !draft.consent) return

    triggerLightImpact()
    if (step === 'consent') {
      // The frontend flow is ready, but profile creation requires the backend API.
      setSubmitState('preparing')
      window.setTimeout(() => {
        setSubmitState('idle')
        triggerSuccessNotification()
        setStep('done')
      }, 280)
      return
    }
    const next = getNextRegistrationStep(step as RegistrationStep)
    if (next) setStep(next)
  }

  const updateCity = (city: string) => {
    setDraft((current) => ({ ...current, city }))
    if (cityError) setCityError('')
  }

  const updateSchool = (school: string) => {
    setDraft((current) => ({ ...current, school }))
    if (schoolError) setSchoolError('')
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
                <button className="welcome-button welcome-button--primary" type="button" onClick={start}>
                  Начать
                  <span aria-hidden="true">→</span>
                </button>
                <p className="welcome-privacy">Регистрация займёт около минуты. Пароль и номер телефона не нужны.</p>
              </div>
            </div>
          </section>
        </>
      ) : step === 'done' ? (
        <section className="registration-layout registration-layout--done">
          <div className="registration-brand">Deylo</div>
          <div className="registration-step registration-step--done" key="done">
            <div className="registration-success-mark" aria-hidden="true">✓</div>
            <p className="registration-eyebrow">ПЕРВЫЙ ШАГ ГОТОВ</p>
            <h1>Данные собраны</h1>
            <p className="registration-description">
              Экран регистрации готов. Создание профиля и загрузка расписания заработают после подключения серверного API.
            </p>
            <div className="registration-summary">
              <span>{draft.city}</span>
              <span>{draft.school}</span>
              <span>{draft.classNumber} класс</span>
            </div>
            <button className="registration-button registration-button--primary" type="button" onClick={() => { triggerLightImpact(); setStep('welcome') }}>
              На главный экран
            </button>
          </div>
        </section>
      ) : (
        <section className="registration-layout" aria-label="Регистрация ученика">
          <header className="registration-header">
            <button className="registration-back" type="button" onClick={goBack} aria-label="Назад">
              <span aria-hidden="true">←</span>
            </button>
            <div className="registration-brand">Deylo</div>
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
                <p className="registration-description">Найдём твою школу и привяжем расписание к нужному городу.</p>
                <form className="registration-form" onSubmit={continueStep}>
                  <label className="registration-field">
                    <span>Город</span>
                    <input value={draft.city} onChange={(event) => updateCity(event.target.value)} placeholder="Например, Казань" autoComplete="address-level2" />
                    {cityError && <small className="registration-error">{cityError}</small>}
                  </label>
                  <p className="registration-hint">Сейчас выбран город Казань. Его можно изменить.</p>
                  <button className="registration-button registration-button--primary" type="submit" disabled={!canContinue}>Продолжить <span aria-hidden="true">→</span></button>
                </form>
              </>
            )}

            {step === 'school' && (
              <>
                <h1>В какой школе учишься?</h1>
                <p className="registration-description">Укажи школу, чтобы Deylo мог подобрать расписание твоего класса.</p>
                <form className="registration-form" onSubmit={continueStep}>
                  <label className="registration-field">
                    <span>Название или номер школы</span>
                    <input value={draft.school} onChange={(event) => updateSchool(event.target.value)} placeholder="Например, школа № 12" autoComplete="organization" />
                    {schoolError && <small className="registration-error">{schoolError}</small>}
                  </label>
                  <p className="registration-hint">Каталог школ подключается отдельно. Пока это поле сохраняет выбранное название в форме.</p>
                  <button className="registration-button registration-button--primary" type="submit" disabled={!canContinue}>Продолжить <span aria-hidden="true">→</span></button>
                </form>
              </>
            )}

            {step === 'class' && (
              <>
                <h1>В каком ты классе?</h1>
                <p className="registration-description">Это нужно, чтобы показывать расписание и домашние задания именно твоего класса.</p>
                <div className="class-grid" role="group" aria-label="Выбери класс">
                  {Array.from({ length: 11 }, (_, index) => index + 1).map((classNumber) => (
                    <button
                      className={`class-option${draft.classNumber === classNumber ? ' is-selected' : ''}`}
                      key={classNumber}
                      type="button"
                      aria-pressed={draft.classNumber === classNumber}
                      onClick={() => { triggerSelectionChanged(); setDraft((current) => ({ ...current, classNumber })) }}
                    >
                      {classNumber}
                    </button>
                  ))}
                </div>
                <button className="registration-button registration-button--primary" type="button" disabled={!canContinue} onClick={() => continueStep()}>
                  Продолжить <span aria-hidden="true">→</span>
                </button>
              </>
            )}

            {step === 'review' && (
              <>
                <h1>Проверь данные</h1>
                <p className="registration-description">Убедись, что мы правильно указали твою школу и класс.</p>
                <GlassCard material="tinted" className="registration-glass-card">
                  <div className="registration-review-row"><span>Город</span><strong>{draft.city}</strong></div>
                  <div className="registration-review-row"><span>Школа</span><strong>{draft.school}</strong></div>
                  <div className="registration-review-row"><span>Класс</span><strong>{draft.classNumber} класс</strong></div>
                </GlassCard>
                <button className="registration-button registration-button--primary" type="button" onClick={() => continueStep()}>
                  Всё верно <span aria-hidden="true">→</span>
                </button>
              </>
            )}

            {step === 'consent' && (
              <>
                <h1>Почти готово</h1>
                <p className="registration-description">Подтверди, что данные можно использовать для настройки твоего профиля.</p>
                <label className="registration-consent">
                  <input type="checkbox" checked={draft.consent} onChange={(event) => { triggerSelectionChanged(); setDraft((current) => ({ ...current, consent: event.target.checked })) }} />
                  <span>Я подтверждаю, что данные указаны верно, и разрешаю использовать их для настройки моего профиля Deylo.</span>
                </label>
                <p className="registration-hint">Telegram ID используется для связи профиля с аккаунтом. Телефон, почта и пароль не запрашиваются.</p>
                <button className="registration-button registration-button--primary" type="button" disabled={!canContinue || submitState === 'preparing'} onClick={() => continueStep()}>
                  {submitState === 'preparing' ? 'Подготавливаем…' : 'Подготовить профиль'}
                  {submitState !== 'preparing' && <span aria-hidden="true">→</span>}
                </button>
              </>
            )}
          </div>
        </section>
      )}
    </main>
  )
}
