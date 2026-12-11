export interface WelcomeSlide {
  id: string
  image: string
  imageAlt: string
  text: string
}

/**
 * Пути к изображениям указываются здесь.
 * Например: '/images/onboarding/schedule.png'
 * Файлы положи в public/images/onboarding/.
 */
export const welcomeSlides: WelcomeSlide[] = [
  {
    id: 'schedule',
    image: '/images/onboarding/schedule.png',
    imageAlt: 'Расписание на день',
    text: 'Расписание на день всегда под рукой — занятия и планы в одном месте.',
  },
  {
    id: 'homework',
    image: '/images/onboarding/homework.png',
    imageAlt: 'Домашние задания',
    text: 'Домашние задания не теряются: Deylo помогает держать их под контролем.',
  },
  {
    id: 'weather',
    image: '/images/onboarding/weather.png',
    imageAlt: 'Погода и рекомендации по одежде',
    text: 'Узнавай погоду и получай подсказку, как одеться перед выходом.',
  },
  {
    id: 'reminders',
    image: '/images/onboarding/reminders.png',
    imageAlt: 'Напоминания о делах',
    text: 'Важные дела и события дня — с напоминаниями в нужный момент.',
  },
]
