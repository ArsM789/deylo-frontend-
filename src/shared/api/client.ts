import type { TelegramWebApp } from '../telegram/types'

const ENV_API_BASE_URL = ((import.meta as ImportMeta & { env?: ImportMetaEnv }).env?.VITE_DEYLO_API_URL ?? '').replace(/\/+$/, '')
let configuredApiBaseUrl = ENV_API_BASE_URL
const REQUEST_TIMEOUT_MS = 12_000
const MAX_GET_ATTEMPTS = 3

export function isMockMode(): boolean { return !configuredApiBaseUrl }

export class ApiError extends Error {
  readonly status: number
  readonly requestId?: string
  readonly details?: unknown

  constructor(message: string, status: number, requestId?: string, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.requestId = requestId
    this.details = details
  }
}

export class ApiConfigurationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ApiConfigurationError'
  }
}

let accessToken: string | null = null

export function setAccessToken(token: string | null): void {
  accessToken = token
}

export function getAccessToken(): string | null {
  return accessToken
}

export function configureApiBaseUrl(url: string): void {
  configuredApiBaseUrl = url.replace(/\/+$/, '')
}

export function getApiBaseUrl(): string {
  const API_BASE_URL = configuredApiBaseUrl
  if (!API_BASE_URL) {
    throw new ApiConfigurationError('API Deylo не настроен. Укажи VITE_DEYLO_API_URL.')
  }
  try {
    const url = new URL(API_BASE_URL)
    if (url.protocol !== 'https:' && url.hostname !== 'localhost' && url.hostname !== '127.0.0.1') {
      throw new ApiConfigurationError('API Deylo должен использовать HTTPS.')
    }
  } catch (error) {
    if (error instanceof ApiConfigurationError) throw error
    throw new ApiConfigurationError('Некорректный адрес API Deylo.')
  }
  return API_BASE_URL
}

function delay(ms: number, signal?: AbortSignal | null): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Request aborted', 'AbortError'))
      return
    }
    const timer = globalThis.setTimeout(resolve, ms)
    signal?.addEventListener('abort', () => {
      globalThis.clearTimeout(timer)
      reject(new DOMException('Request aborted', 'AbortError'))
    }, { once: true })
  })
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  retryableGet = false,
): Promise<T> {
  if (isMockMode()) {
    const { mockApiRequest } = await import('./mock-api')
    return mockApiRequest<T>(path, options)
  }
  const baseUrl = getApiBaseUrl()
  const headers = new Headers(options.headers)
  headers.set('Accept', 'application/json')
  if (options.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)

  const attempts = retryableGet ? MAX_GET_ATTEMPTS : 1
  let lastError: unknown

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    const controller = new AbortController()
    const externalSignal = options.signal
    const abortFromExternal = () => controller.abort(externalSignal?.reason)
    if (externalSignal?.aborted) abortFromExternal()
    else externalSignal?.addEventListener('abort', abortFromExternal, { once: true })
    const timer = globalThis.setTimeout(() => controller.abort(new DOMException('Request timed out', 'TimeoutError')), REQUEST_TIMEOUT_MS)

    try {
      const response = await fetch(`${baseUrl}${path}`, {
        ...options,
        headers,
        signal: controller.signal,
      })
      if (!response.ok) {
        const payload: unknown = await response.json().catch(() => null)
        const detail = typeof payload === 'object' && payload !== null && 'detail' in payload
          ? String((payload as { detail: unknown }).detail)
          : `Ошибка API (${response.status})`
        const error = new ApiError(detail, response.status, response.headers.get('X-Request-ID') ?? undefined, payload)
        if (retryableGet && attempt < attempts && (response.status === 408 || response.status === 429 || response.status >= 500)) {
          lastError = error
          await delay(250 * 2 ** (attempt - 1), externalSignal)
          continue
        }
        throw error
      }
      if (response.status === 204) return undefined as T
      return await response.json() as T
    } catch (error) {
      if (externalSignal?.aborted) throw new DOMException('Request aborted', 'AbortError')
      if (error instanceof ApiError) throw error
      lastError = error
      if (!retryableGet || attempt === attempts) throw error
      await delay(250 * 2 ** (attempt - 1), externalSignal)
    } finally {
      globalThis.clearTimeout(timer)
      externalSignal?.removeEventListener('abort', abortFromExternal)
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Не удалось выполнить запрос к API.')
}

export interface ApiUser {
  telegram_id: number
  username: string | null
  first_name: string | null
  display_name: string
  city: string
  timezone: string
  notifications_enabled: boolean
}
export interface AuthResponse { access_token: string; expires_in: number; user: ApiUser }
export interface School { id: number; name: string; city: string | null }
export interface SchoolClass {
  id: number
  school_id: number
  name: string
  grade: number
  letter: string
  academic_year_id: number
  academic_year_name: string
}
export interface RegistrationProfile {
  school_id: number
  school_name: string
  class_id: number
  class_name: string
  grade: number
  letter: string
  academic_year_id: number
  academic_year_name: string
}
export interface RegistrationStatus { registered: boolean; profile: RegistrationProfile | null }
export interface ApiLesson {
  id: number
  lesson_date: string
  weekday: number
  lesson_number: number
  subject: string
  starts_at: string | null
  ends_at: string | null
  room: string | null
  original_subject?: string | null
  status?: 'normal' | 'changed' | 'cancelled'
  assessment_type?: string | null
}
export interface ScheduleDay { date: string; lessons: ApiLesson[]; day_type?: 'school' | 'weekend' | 'holiday' | 'quarter-break' | 'free-form'; notice?: string | null }
export interface HomeworkItem {
  id: number
  subject: string
  assigned_date: string
  due_date: string | null
  description: string
  status: 'pending' | 'completed'
  updated_at: string | null
}
export interface GradeItem {
  id: number
  subject: string
  value: string
  grade_date: string
  assessment_type: string | null
  comment: string | null
}
export interface TaskItem {
  id: number
  title: string
  description: string | null
  due_date: string | null
  due_time: string | null
  priority: number
  status: 'pending' | 'completed' | 'cancelled'
  source: string
  created_at: string
  updated_at: string
  completed_at: string | null
}
export interface SyncItem {
  entity_type: string
  provider: string | null
  status: 'idle' | 'running' | 'success' | 'error' | 'unavailable'
  is_loading: boolean
  retryable: boolean
  last_synced_at: string | null
  last_error: string | null
  updated_at: string | null
}
export interface Page<T> { items: T[]; limit: number; offset: number }

export const deyloApi = {
  authenticate(initData: string) {
    return request<AuthResponse>('/api/v1/auth/telegram', {
      method: 'POST',
      body: JSON.stringify({ init_data: initData }),
    })
  },
  getSession(signal?: AbortSignal) {
    return request<{ authenticated: boolean; user: ApiUser }>('/api/v1/auth/session', { signal }, true)
  },
  logout() {
    return request<{ success: boolean }>('/api/v1/auth/logout', { method: 'POST' })
  },
  me(signal?: AbortSignal) {
    return request<ApiUser>('/api/v1/me', { signal }, true)
  },
  schools(signal?: AbortSignal) {
    return request<School[]>('/api/v1/schools', { signal }, true)
  },
  classes(schoolId: number, signal?: AbortSignal) {
    return request<SchoolClass[]>(`/api/v1/schools/${schoolId}/classes`, { signal }, true)
  },
  registrationStatus(signal?: AbortSignal) {
    return request<RegistrationStatus>('/api/v1/registration/status', { signal }, true)
  },
  saveRegistration(payload: { school_id: number; class_id: number; academic_year_id: number }) {
    return request<RegistrationStatus>('/api/v1/registration', { method: 'POST', body: JSON.stringify(payload) })
  },
  schedule(date: string, signal?: AbortSignal) {
    return request<ScheduleDay>(`/api/v1/schedule?date=${encodeURIComponent(date)}`, { signal }, true)
  },
  homework(signal?: AbortSignal) {
    return request<Page<HomeworkItem>>('/api/v1/homework?limit=100&offset=0', { signal }, true)
  },
  setHomeworkStatus(id: number, status: 'pending' | 'completed') {
    return request<HomeworkItem>(`/api/v1/homework/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) })
  },
  grades(signal?: AbortSignal) {
    return request<Page<GradeItem>>('/api/v1/grades?limit=100&offset=0', { signal }, true)
  },
  tasks(signal?: AbortSignal) {
    return request<Page<TaskItem>>('/api/v1/tasks?limit=100&offset=0', { signal }, true)
  },
  updateTask(id: number, status: 'pending' | 'completed' | 'cancelled') {
    return request<TaskItem>(`/api/v1/tasks/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) })
  },
  syncStatus(signal?: AbortSignal) {
    return request<{ items: SyncItem[] }>('/api/v1/sync/status', { signal }, true)
  },
  reloadDemoData() {
    return request<{ status: string; message: string }>('/api/v1/dev/demo/reload', { method: 'POST' })
  },
}

export function getTelegramInitData(webApp: TelegramWebApp | undefined = window.Telegram?.WebApp): string {
  return webApp && typeof (webApp as TelegramWebApp & { initData?: string }).initData === 'string'
    ? (webApp as TelegramWebApp & { initData: string }).initData
    : ''
}
