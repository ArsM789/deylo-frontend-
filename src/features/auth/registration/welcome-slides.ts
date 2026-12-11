import scheduleImage from '../../../assets/onboarding/schedule.svg'
import homeworkImage from '../../../assets/onboarding/homework.svg'
import weatherImage from '../../../assets/onboarding/weather.svg'
import remindersImage from '../../../assets/onboarding/reminders.svg'

export interface WelcomeSlide {
  id: string
  image: string
  imageAlt: string
  text: string
}

export const welcomeSlides: WelcomeSlide[] = [
  { id: 'schedule', image: scheduleImage, imageAlt: '', text: 'Расписание на день всегда под рукой — занятия и планы в одном месте.' },
  { id: 'homework', image: homeworkImage, imageAlt: '', text: 'Домашние задания не теряются: Deylo помогает держать их под контролем.' },
  { id: 'weather', image: weatherImage, imageAlt: '', text: 'Узнавай погоду и получай подсказку, как одеться перед выходом.' },
  { id: 'reminders', image: remindersImage, imageAlt: '', text: 'Важные дела и события дня — с напоминаниями в нужный момент.' },
]
