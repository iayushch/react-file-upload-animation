/**
 * Mock upload API: replace uploadFile / finalizeUploads with calls to your own storage
 * (e.g. a presigned PUT with XMLHttpRequest upload.onprogress).
 *
 * Timing is fixed so the animation's beats always keep the same rhythm:
 *  - the first file of a batch opens the connection (CONNECT_MS), later files reuse it;
 *  - the first file takes FIRST_MS, the rest NEXT_MS, whatever their size.
 * A file whose name contains "offline" loses the connection at 62 % (once per name), and
 * simulateDropout() makes the next upload do the same.
 */
export const MAX_BYTES = 50 * 1024 * 1024
export const CONNECT_MS = 720
export const NEXT_CONNECT_MS = 80
export const FIRST_MS = 1150
export const NEXT_MS = 600
export const FINALIZE_MS = 650
export const DROP_AT = 0.62

export interface UploadTarget {
  name: string
  size: number
}

export class UploadError extends Error {
  constructor(
    message: string,
    public code: 'connection_lost' | 'aborted',
  ) {
    super(message)
  }
}

let started = 0
let dropNext: number | null = null
const dropped = new Set<string>()

/** Make the next upload lose its connection part-way (to try the retry flow). */
export function simulateDropout(at = DROP_AT) {
  dropNext = at
}

/** Smooth, monotone progress curve (real networks are choppier; the UI smooths either way). */
const curve = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, t)))

export function uploadFile(
  file: UploadTarget,
  onProgress: (fraction: number) => void,
  signal?: AbortSignal,
): Promise<{ url: string }> {
  const index = started++
  const connect = index === 0 ? CONNECT_MS : NEXT_CONNECT_MS
  const duration = index === 0 ? FIRST_MS : NEXT_MS
  let failAt: number | null = null
  if (dropNext !== null) {
    failAt = dropNext
    dropNext = null
  } else if (/offline/i.test(file.name) && !dropped.has(file.name)) {
    failAt = DROP_AT
    dropped.add(file.name)
  }

  return new Promise((resolve, reject) => {
    let raf = 0
    let timer = 0
    const abort = () => {
      cancelAnimationFrame(raf)
      clearTimeout(timer)
      reject(new UploadError('Upload cancelled', 'aborted'))
    }
    if (signal?.aborted) return abort()
    signal?.addEventListener('abort', abort, { once: true })

    timer = window.setTimeout(() => {
      const t0 = performance.now()
      const step = () => {
        const t = (performance.now() - t0) / duration
        const p = curve(t)
        if (failAt !== null && p >= failAt) {
          onProgress(failAt)
          // the connection hangs for a moment before the request errors out
          timer = window.setTimeout(() => {
            signal?.removeEventListener('abort', abort)
            reject(new UploadError('Connection lost', 'connection_lost'))
          }, 520)
          return
        }
        onProgress(p)
        if (t >= 1) {
          signal?.removeEventListener('abort', abort)
          resolve({ url: `https://files.example.com/${encodeURIComponent(file.name)}` })
          return
        }
        raf = requestAnimationFrame(step)
      }
      onProgress(0)
      raf = requestAnimationFrame(step)
    }, connect)
  })
}

/** Server-side processing once a batch is in (virus scan, thumbnails…). */
export function finalizeUploads(): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, FINALIZE_MS))
}

/** A new batch: the next file opens a fresh connection again. */
export function resetUploadService() {
  started = 0
  dropNext = null
  dropped.clear()
}
