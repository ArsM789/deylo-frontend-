export type RegistrationStep = 'school' | 'student' | 'class' | 'review' | 'consent'

const STEPS: RegistrationStep[] = ['school', 'student', 'class', 'review', 'consent']

export function isStudentNameValid(value: string): boolean {
  return /^[А-ЯЁа-яё]{3,}$/u.test(value.trim())
}

export function getNextRegistrationStep(step: RegistrationStep): RegistrationStep | null {
  const index = STEPS.indexOf(step)
  return index >= 0 ? STEPS[index + 1] ?? null : null
}

export function getPreviousRegistrationStep(step: RegistrationStep): RegistrationStep | null {
  const index = STEPS.indexOf(step)
  return index > 0 ? STEPS[index - 1] : null
}

export function isRegistrationReady(input: {
  city: string
  firstName: string
  lastName: string
  classNumber: number | null
  classLetter: string
  consent: boolean
}): boolean {
  return input.city === 'Казань'
    && isStudentNameValid(input.firstName)
    && isStudentNameValid(input.lastName)
    && input.classNumber !== null
    && input.classNumber >= 1
    && input.classNumber <= 11
    && /^[АБВГДЕЖЗ]$/.test(input.classLetter)
    && input.consent
}
