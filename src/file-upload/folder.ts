import type { FileInfo } from './files'

const MB = 1024 * 1024

/** A file that already lives in the folder (web page's "Recent" strip). */
export interface FolderFile extends Pick<FileInfo, 'name' | 'size' | 'kind' | 'thumb' | 'art'> {
  key: string
  when: string
  isNew?: boolean
  /** Its slot is open but the file is still in the air. */
  pending?: boolean
}

/** What the Deliverables folder holds before this upload. */
export const FOLDER_FILES: FolderFile[] = [
  { key: 'moodboard', name: 'moodboard-v3.jpg', size: 6.8 * MB, kind: 'image', art: 'swatches', when: 'Tue' },
  { key: 'logo', name: 'logo-pack.zip', size: 12.4 * MB, kind: 'other', when: 'Mon' },
  { key: 'script', name: 'script-v2.pdf', size: 0.8 * MB, kind: 'pdf', when: 'Mon' },
  { key: 'colours', name: 'brand-colours.ase', size: 0.09 * MB, kind: 'other', art: 'palette', when: 'Fri' },
  { key: 'notes', name: 'location-notes.pdf', size: 2.3 * MB, kind: 'pdf', when: 'Thu' },
]

export const PROJECT = {
  brand: 'Cumulo',
  project: 'Aurora campaign',
  folder: 'Deliverables',
  blurb: 'Final assets for the Aurora launch · due Fri, 18 Dec',
  message: 'Final hero, brief and teaser for review 🙌',
  team: [
    { name: 'Maya', initials: 'M', color: ['#ffb38a', '#ff7a8a'] },
    { name: 'Arjun', initials: 'A', color: ['#8ab4ff', '#5b6cff'] },
    { name: 'Leo', initials: 'L', color: ['#7fe0b4', '#2fb889'] },
    { name: 'Sana', initials: 'S', color: ['#d6a8ff', '#9a6bff'] },
  ],
} as const
