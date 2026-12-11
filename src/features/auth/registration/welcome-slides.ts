import scheduleImage from '../../../assets/images/deylo-logo.png'
import homeworkImage from '../../../assets/images/deylo-sky-radost.png'
import weatherImage from '../../../assets/images/deylo-sky-things.png'

export interface WelcomeSlide {
  id: string
  image: string
  imageAlt: string
  text: string
}

/**
 * Images are imported from src/assets so Vite can fingerprint them
 * and rewrite their URLs for both development and GitHub Pages builds.
 */
export const welcomeSlides: WelcomeSlide[] = [
  {
    id: 'schedule',
    image: scheduleImage,
    imageAlt: 'Иллюстрация расписания на день',
    text: 'Расписание на день всегда под рукой — занятия и планы в одном месте.',
  },
  {
    id: 'homework',
    image: homeworkImage,
    imageAlt: 'Иллюстрация домашних заданий',
    text: 'Домашние задания не теряются: Deylo помогает держать их под контролем.',
  },
  {
    id: 'weather',
    image: weatherImage,
    imageAlt: 'Иллюстрация погоды и рекомендаций по одежде',
    text: 'Узнавай погоду и получай подсказку, как одеться перед выходом.',
  },
  {
    id: 'reminders',
    image: homeworkImage,
    imageAlt: 'Иллюстрация напоминаний о делах',
    text: 'Важные дела и события дня — с напоминаниями в нужный момент.',
  },
]
