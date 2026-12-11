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
    image: `${import.meta.env.BASE_URL}src/assets/images/deylo-logo.png`,
    imageAlt: 'Расписание на день',
    text: 'Расписание на день всегда под рукой — занятия и планы в одном месте.',
  },
  {
    id: 'homework',
    image: `${import.meta.env.BASE_URL}src/assets/images/deylo-sky-radost.png`,
    imageAlt: 'Домашние задания',
    text: 'Домашние задания не теряются: Deylo помогает держать их под контролем.',
  },
  {
    id: 'weather',
    image: `${import.meta.env.BASE_URL}src/assets/images/deylo-sky-things.png`,
    imageAlt: 'Погода и рекомендации по одежде',
    text: 'Узнавай погоду и получай подсказку, как одеться перед выходом.',
  },
  {
    id: 'reminders',
    image: `${import.meta.env.BASE_URL}src/assets/images/deylo-sky-radost.png`,
    imageAlt: 'Напоминания о делах',
    text: 'Важные дела и события дня — с напоминаниями в нужный момент.',
  },
]
