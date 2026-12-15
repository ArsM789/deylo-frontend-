export type RegistrationStep = 'city' | 'school' | 'class' | 'review' | 'consent'

export function isCityValid(value: string): boolean {
  return value.trim().length >= 2
}

export function isSchoolValid(value: string): boolean {
  return value.trim().length >= 3
}

export function getNextRegistrationStep(step: RegistrationStep): RegistrationStep | null {
  const steps: RegistrationStep[] = ['city', 'school', 'class', 'review', 'consent']
  const index = steps.indexOf(step)
  return index >= 0 ? steps[index + 1] ?? null : null
}

export function getPreviousRegistrationStep(step: RegistrationStep): RegistrationStep | null {
  const steps: RegistrationStep[] = ['city', 'school', 'class', 'review', 'consent']
  const index = steps.indexOf(step)
  return index > 0 ? steps[index - 1] : null
}

export function isRegistrationReady(input: {
  city: string
  school: string
  classNumber: number | null
  consent: boolean
}): boolean {
  return isCityValid(input.city)
    && isSchoolValid(input.school)
    && input.classNumber !== null
    && input.classNumber >= 1
    && input.classNumber <= 11
    && input.consent
}
