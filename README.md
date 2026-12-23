# React File Upload Animation

Every file travels into a glossy cloud as its bytes go up. The cloud fills with colour, then turns green with a check.
If the connection drops, the cloud gives the file back and offers Retry. Comes as a full web page and a mobile card.

Built with React, TypeScript, GSAP and Motion, styled with Tailwind CSS v4.

## Run it

```bash
npm install
npm run dev
```

Drag in a few files, or click to choose them. To see the retry, upload a file with `offline` in its name.

## Use it in your project
Copy the `src/file-upload/` folder, install `gsap` and `motion` (and Tailwind CSS v4), then:

```tsx
import { FileUploadWeb, FileUpload } from './file-upload'

<FileUploadWeb />
<FileUpload />
```

The web page is 1200 × 742 px and the card is 380 px wide. `src/App.tsx` shows the page on wide screens and the card on narrow ones.

Nothing is uploaded until you connect your own storage: the included upload service is a mock.

## Connect your storage
Replace `uploadFile` and `finalizeUploads` in `src/file-upload/lib/upload.ts`, for example with a presigned PUT and
`XMLHttpRequest`. Call `onProgress` with 0 to 1 and the cloud follows it. The size limit is `MAX_BYTES` in the same file.

## Props
Both components take the same props.

| Prop | Default | What it does |
| --- | --- | --- |
| `theme` | `'light'` | `'light'` or `'dark'`. |
| `accent` | `#2F7BFF` | The main colour. Any CSS hex colour. |
| `particles` | `true` | Sparks at the big moments. |
| `onChange(items, phase)` | | Called whenever the upload queue changes. |

---

Made by [@starloom.in](https://instagram.com/starloom.in). Leave a ⭐ if you like it!
