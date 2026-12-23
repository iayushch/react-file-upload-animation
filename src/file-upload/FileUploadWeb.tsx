import './file-upload.css'
import './web.css'
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import gsap from 'gsap'
import { BellIcon, ChevronRightIcon, CloudIcon, FolderOpenIcon, SearchIcon, ShieldCheckIcon, UserPlusIcon } from './icons'
import { spring } from './lib/tokens'
import { alpha } from './lib/color'
import { flyToFolder, gulp } from './choreography'
import { ACCEPT, formatSize } from './files'
import { FOLDER_FILES, PROJECT, type FolderFile } from './folder'
import { CLOUD_H, CLOUD_Y, LIFT, PROCESS_DY, ROWS_H, WEB } from './layout'
import { FileTile, RollText, StatusPill } from './parts'
import { QueueList, type FileUploadProps } from './FileUpload'
import { useUploadFlow, type UploadFlow } from './useUploadFlow'
import type { UploadItem } from './useUploadQueue'
import { FanLayer, Well } from './Well'

export type { FileUploadHandle as FileUploadWebHandle } from './useUploadFlow'
export type FileUploadWebProps = FileUploadProps

const STEP = WEB.CARD_W + WEB.CARD_GAP
const STAGGER = 0.26
const RIGHT_X = WEB.PAD + WEB.LEFT_W + 24
const STRIP_Y = WEB.MAIN_Y + WEB.WELL_H + 22
const PANEL_H = WEB.H - WEB.MAIN_Y - 30

/**
 * Desktop version: a file-sharing app's folder page. A wide drop well (the same cloud, drawn at
 * 1.2×) on the left with the folder's recent files under it, the upload panel on the right. While
 * files hover, the rest of the page steps back. After the check, each uploaded file pops out of the
 * cloud and lands at the front of the folder strip, and the team is notified.
 */
export function FileUploadWeb({ ref, theme = 'light', accent = '#2F7BFF', particles = true, onChange }: FileUploadWebProps) {
  const [folderNew, setFolderNew] = useState<FolderFile[]>([])
  const [flyers, setFlyers] = useState<UploadItem[]>([])
  const [notified, setNotified] = useState(false)
  const flowRef = useRef<UploadFlow | null>(null)

  const flow = useUploadFlow({
    ref,
    particles,
    scale: WEB.SCALE,
    onChange,
    onDone: () => {
      const f = flowRef.current
      if (!f) return
      const done = f.queue.itemsRef.current.filter((i) => i.status === 'done')
      if (f.reduce) {
        setFolderNew(done.map(toFolderFile).reverse())
        setNotified(true)
        return
      }
      f.later(0.7, () => setFlyers(done))
    },
    onReset: () => {
      setFolderNew([])
      setFlyers([])
      setNotified(false)
    },
  })
  flowRef.current = flow

  // ---- uploaded files fly from the cloud into the folder ------------------------------------------
  useLayoutEffect(() => {
    const f = flowRef.current
    const root = f?.rootRef.current
    if (!f || !root || !flyers.length) return
    const o = f.innerOrigin()
    const s = WEB.SCALE
    const from = { x: o.x + LIFT.x * s, y: o.y + (CLOUD_Y + CLOUD_H / 2 + PROCESS_DY - 8) * s }
    const slot = root.querySelector('[data-part="folder-slot"]')!.getBoundingClientRect()
    const to = f.toLocal(slot.left + slot.width / 2, slot.top + slot.height / 2)
    flyers.forEach((it, i) => {
      const el = root.querySelector<HTMLElement>(`[data-flyer="${it.id}"]`)
      if (!el) return
      const tl = gsap.timeline({ delay: i * STAGGER })
      tl.call(() => void f.track(gulp(root)), [], 0)
      tl.add(
        flyToFolder({
          el,
          from,
          to,
          fromScale: s * 0.92,
          toScale: 0.78,
          onMakeRoom: () => setFolderNew((prev) => [{ ...toFolderFile(it), pending: true }, ...prev]),
          onLand: () => setFolderNew((prev) => prev.map((x) => (x.key === it.id ? { ...x, pending: false } : x))),
        }),
        0,
      )
      f.track(tl)
    })
    f.later((flyers.length - 1) * STAGGER + 1.15, () => {
      setNotified(true)
      setFlyers([])
    })
  }, [flyers])

  const folder = [...folderNew, ...FOLDER_FILES]
  const count = FOLDER_FILES.length + folderNew.filter((f) => !f.pending).length

  return (
    <div
      ref={flow.rootRef}
      className="sl-up sl-up-web"
      data-theme={theme}
      style={{ '--accent': accent } as CSSProperties}
      role="group"
      aria-label={`${PROJECT.folder} folder, upload files`}
    >
      {/* ---------- app header ---------- */}
      <header className="sl-up-web__header flex items-center" style={{ paddingInline: WEB.PAD }} data-dim>
        <div className="flex items-center gap-2.5">
          <span className="sl-up-web__logo">
            <CloudIcon size={17} strokeWidth={2.6} color="#fff" fill="rgba(255,255,255,0.35)" />
          </span>
          <span className="sl-up__display text-[18px] font-bold">{PROJECT.brand}</span>
        </div>
        <nav className="ml-10 flex items-center gap-1">
          {['Home', 'Projects', 'Shared', 'Activity'].map((n) => (
            <button key={n} type="button" className="sl-up-web__nav" data-active={n === 'Projects' ? '' : undefined}>
              {n}
            </button>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <div className="sl-up-web__search flex items-center gap-2">
            <SearchIcon size={15} strokeWidth={2.2} />
            <span className="flex-1">Search files</span>
            <span className="sl-up-web__kbd">⌘K</span>
          </div>
          <button type="button" className="sl-up-web__icon" aria-label="Notifications">
            <BellIcon size={18} strokeWidth={2} />
          </button>
          <span className="sl-up-web__avatar size-[34px] text-[13px]" style={{ background: 'linear-gradient(150deg, #ffcf8a, #ff8a5b)' }}>
            Y
          </span>
        </div>
      </header>

      {/* ---------- title block ---------- */}
      <div className="absolute" style={{ left: WEB.PAD, right: WEB.PAD, top: 86 }} data-dim>
        <div className="flex items-center gap-1.5 text-[13px]" style={{ color: 'var(--ink-3)' }}>
          Projects <ChevronRightIcon size={13} /> {PROJECT.project} <ChevronRightIcon size={13} />
          <span className="font-semibold" style={{ color: 'var(--ink-2)' }}>
            {PROJECT.folder}
          </span>
        </div>
        <div className="mt-1.5 flex items-center justify-between">
          <h1 className="sl-up__display text-[30px] leading-[36px] font-bold">{PROJECT.folder}</h1>
          <div className="flex items-center gap-3">
            <Team size={28} />
            <span className="text-[13px]" style={{ color: 'var(--ink-2)' }}>
              Shared with {PROJECT.team.length} people
            </span>
            <button type="button" className="sl-up-web__btn flex items-center gap-1.5">
              <UserPlusIcon size={15} strokeWidth={2.4} /> Share
            </button>
          </div>
        </div>
        <div className="mt-0.5 text-[13.5px]" style={{ color: 'var(--ink-2)' }}>
          {PROJECT.blurb}
        </div>
      </div>

      {/* ---------- the drop well ---------- */}
      <Well flow={flow} accent={accent} width={WEB.LEFT_W} height={WEB.WELL_H} radius={28} style={{ position: 'absolute', left: WEB.PAD, top: WEB.MAIN_Y }}>
        <span className="sl-up-web__corner sl-up__glass" style={{ left: 14, top: 14 }}>
          <FolderOpenIcon size={14} strokeWidth={2.3} style={{ color: accent }} />
          Uploading to {PROJECT.folder}
        </span>
        <span className="sl-up-web__corner" style={{ left: 12, bottom: 10, color: 'var(--ink-3)' }}>
          PNG · JPG · PDF · MP4
        </span>
        <span className="sl-up-web__corner" style={{ right: 12, bottom: 10, color: 'var(--ink-3)' }}>
          Up to 50 MB each
        </span>
      </Well>

      {/* ---------- folder strip ---------- */}
      <div className="absolute" style={{ left: WEB.PAD, top: STRIP_Y, width: WEB.LEFT_W }} data-dim>
        <div className="flex h-[22px] items-center justify-between">
          <div className="flex items-center gap-2 text-[14px] font-semibold">
            Recent in {PROJECT.folder}
            <span className="rounded-full px-2 py-[1px] text-[11.5px] font-semibold tabular-nums" style={{ background: 'color-mix(in srgb, var(--ink) 6%, transparent)', color: 'var(--ink-2)' }}>
              <RollText text={`${count} files`} className="h-[16px] leading-[16px]" />
            </span>
          </div>
          <button type="button" className="flex items-center gap-0.5 text-[13px] font-semibold" style={{ color: accent }}>
            View all <ChevronRightIcon size={14} strokeWidth={2.4} />
          </button>
        </div>
        <div className="relative mt-2" style={{ height: WEB.CARD_H, clipPath: 'inset(-30px 0px -30px -30px)' }}>
          <div data-part="folder-slot" aria-hidden className="pointer-events-none absolute" style={{ left: 6, top: 6, width: WEB.CARD_W - 12, height: WEB.THUMB_H }} />
          {folder.map((file, i) => (
            <FolderCard key={file.key} file={file} index={i} accent={accent} />
          ))}
        </div>
      </div>

      {/* ---------- upload panel ---------- */}
      <div className="sl-up-web__panel absolute" style={{ left: RIGHT_X, top: WEB.MAIN_Y, width: WEB.RIGHT_W, height: PANEL_H }}>
        <div className="flex h-[48px] items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <RollText text={flow.title} className="sl-up__display h-[27px] text-[21px] leading-[27px] font-[650]" />
            <RollText text={flow.subtitle} className="mt-[1px] h-[18px] text-[13px] leading-[18px]" style={{ color: 'var(--ink-2)' }} />
          </div>
          <div className="sl-up__glass mt-0.5 flex h-[28px] shrink-0 items-center gap-1 rounded-full px-2.5 text-[11.5px] font-semibold">
            <ShieldCheckIcon size={13} strokeWidth={2.4} style={{ color: accent }} />
            Encrypted
          </div>
        </div>

        <div className="relative mt-3.5" style={{ height: ROWS_H }}>
          <QueueList flow={flow} accent={accent} items={flow.items} />
        </div>

        <div data-dim>
          <div className="my-3.5 h-px" style={{ background: 'var(--line)' }} />
          <div className="flex h-[44px] items-center gap-3">
            <Team size={30} />
            <div className="min-w-0 flex-1 leading-tight">
              <RollText text={notified ? `${PROJECT.team.length} teammates notified` : `Notify ${PROJECT.team.length} teammates`} className="h-[19px] text-[14px] leading-[19px] font-semibold" />
              <RollText
                text={notified ? 'Sent with your message · just now' : 'Maya, Arjun, Leo and Sana'}
                className="mt-[2px] h-[16px] text-[12px] leading-[16px]"
                style={{ color: 'var(--ink-2)' }}
              />
            </div>
            <AnimatePresence mode="popLayout" initial={false}>
              {notified ? (
                <motion.span
                  key="sent"
                  className="grid size-[26px] place-items-center rounded-full"
                  style={{ background: 'radial-gradient(circle at 35% 30%, #6ee7a0, var(--ok-color) 60%, #15a34a)', boxShadow: '0 4px 10px -3px rgba(34,197,94,0.7)' }}
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={spring.bouncy}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
                    <motion.path d="M5 12.5l4.5 4.5L19 7.5" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.4, delay: 0.1 }} />
                  </svg>
                </motion.span>
              ) : (
                <motion.span key="switch" className="sl-up-web__switch" role="switch" aria-checked aria-label="Notify teammates" exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.15, delay: 0 } }} />
              )}
            </AnimatePresence>
          </div>
          <div className="mt-3">
            <div className="sl-up-web__label">Message</div>
            <div className="sl-up-web__field mt-1.5 px-3.5 py-3 text-[13.5px] leading-[19px]">{PROJECT.message}</div>
          </div>
        </div>

        <div className="absolute inset-x-6 bottom-[22px]">
          <StatusPill mode={flow.pillMode} label={flow.pillLabel} accent={accent} theme={theme} onClick={flow.onPill} />
        </div>
      </div>

      <input ref={flow.inputRef} type="file" multiple accept={ACCEPT} hidden onChange={flow.onInputChange} />
      <FanLayer flow={flow} accent={accent}>
        {flyers.map((it) => (
          <div key={it.id} data-flyer={it.id} className="absolute top-0 left-0" style={{ width: 64, height: 82, visibility: 'hidden' }}>
            <FileTile info={it.info} />
          </div>
        ))}
      </FanLayer>
      <div className="sl-up__sr" aria-live="polite">
        {flow.announce}
        {notified ? ` ${PROJECT.team.length} teammates notified.` : ''}
      </div>
    </div>
  )
}

function toFolderFile(it: UploadItem): FolderFile {
  return { key: it.id, name: it.info.name, size: it.info.size, kind: it.info.kind, thumb: it.info.thumb, art: it.info.art, when: 'Just now', isNew: true }
}

/** Overlapping avatar stack of the team. */
function Team({ size }: { size: number }) {
  return (
    <div className="flex shrink-0">
      {PROJECT.team.map((m, i) => (
        <span
          key={m.name}
          className="sl-up-web__avatar"
          style={{ width: size, height: size, fontSize: size * 0.42, marginLeft: i ? -size * 0.3 : 0, background: `linear-gradient(150deg, ${m.color[0]}, ${m.color[1]})`, zIndex: 4 - i }}
        >
          {m.initials}
        </span>
      ))}
    </div>
  )
}

/** One file in the folder strip. New ones arrive at the front with a pop; the rest slide along. */
function FolderCard({ file, index, accent }: { file: FolderFile; index: number; accent: string }) {
  const visible = index < WEB.SLOTS
  const arrived = file.isNew && !file.pending
  return (
    <motion.div
      className="sl-up-web__card"
      style={{ width: WEB.CARD_W }}
      initial={file.isNew ? { x: 0, opacity: 0, scale: 0.9 } : false}
      animate={{ x: index * STEP, opacity: visible && !file.pending ? 1 : 0, scale: file.pending ? 0.9 : 1 }}
      transition={{ x: spring.morph, scale: spring.bouncy, opacity: { duration: arrived && index === 0 ? 0.1 : 0.3 } }}
    >
      <motion.div
        className="sl-up-web__thumb"
        initial={file.isNew ? { boxShadow: `0 0 0 0px ${alpha(accent, 0.5)}` } : false}
        animate={arrived ? { boxShadow: [`0 0 0 0px ${alpha(accent, 0.55)}`, `0 0 0 8px ${alpha(accent, 0)}`] } : undefined}
        transition={{ duration: 0.7, ease: 'easeOut' }}
      >
        <div style={{ width: 64, height: 82, transform: 'scale(0.78)' }}>
          <FileTile info={file} />
        </div>
        {arrived && (
          <motion.span
            className="absolute top-[7px] left-[7px] rounded-full px-[7px] py-[2px] text-[10px] font-bold text-white"
            style={{ background: accent, boxShadow: `0 4px 10px -3px ${alpha(accent, 0.7)}` }}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ ...spring.bouncy, delay: 0.12 }}
          >
            New
          </motion.span>
        )}
      </motion.div>
      <div className="px-1.5 pt-2">
        <div className="truncate text-[12.5px] font-semibold" style={{ letterSpacing: '-0.01em' }}>
          {file.name}
        </div>
        <div className="mt-[2px] truncate text-[11.5px]" style={{ color: 'var(--ink-3)' }}>
          {formatSize(file.size)} · {file.when}
        </div>
      </div>
    </motion.div>
  )
}
