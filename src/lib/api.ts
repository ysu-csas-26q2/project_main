/**
 * 백엔드(server/) 호출용 최소 fetch 래퍼.
 *
 * - 개발 중에는 Vite 프록시(vite.config.ts)가 `/api` 를 서버로 넘기므로 BASE_URL 이 비어 있어도 된다.
 * - 프론트만 따로 배포(Vercel 등)할 때는 `VITE_API_URL=https://api.example.com` 을 지정한다.
 */
const BASE_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? ''

/** 서버가 내려준 에러. `field` 가 있으면 해당 입력칸 아래에 메시지를 붙일 수 있다. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly field?: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export const isApiError = (err: unknown): err is ApiError => err instanceof ApiError

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  token?: string | null
}

export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {}
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'
  if (options.token) headers.Authorization = `Bearer ${options.token}`

  let res: Response
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    })
  } catch {
    throw new ApiError(0, 'NETWORK', '서버에 연결할 수 없어요. 네트워크 상태를 확인해 주세요.')
  }

  if (res.status === 204) return undefined as T

  const data: unknown = await res.json().catch(() => null)

  if (!res.ok) {
    const body = (data ?? {}) as { code?: string; message?: string; field?: string }
    throw new ApiError(
      res.status,
      body.code ?? 'UNKNOWN',
      body.message ?? '요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.',
      body.field,
    )
  }

  return data as T
}
