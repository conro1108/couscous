import { Pixel } from '../Pixel'
import type { Tool } from './sand'

const sprites = {
  Water: (
    <>
      <path fill="#3982ee" d="M8 1h2v3h2v3h2v2h2v6h-2v2H4v-2H2V9h2V7h2V4h2Z" />
      <path fill="#78eaff" stroke="none" d="M8 4h2v4h2v2h2v2h-3v2H4V9h2V7h2Z" />
      <path fill="#fff" stroke="none" d="M6 9h2v3H6z" />
    </>
  ),
  Peas: (
    <>
      <path fill="#80cc3e" d="M6 2h6v2h2v5h-2v2H6V9H4V4h2Z" />
      <path fill="#3e9d35" d="M10 9h6v2h1v4h-2v2h-5v-2H8v-4h2Z" />
      <path fill="#94de4b" d="M3 7h5v2h2v6H8v2H3v-2H1V9h2Z" />
      <path
        fill="#fff9a4"
        stroke="none"
        d="M7 4h3v2H7zM3 10h3v2H3zM11 11h3v2h-3z"
      />
    </>
  ),
  Stir: (
    <>
      <path
        fill="#ed8e41"
        d="M12 1h4v4h-2v2h-2v2h-2v5H8v2H3v-2H1v-4h2V8h2V7h3V5h2V3h2Z"
      />
      <path
        fill="#ffe38d"
        stroke="none"
        d="M3 10h2V9h3v2H6v2H3zm6-4h2V4h2V2h2v2h-2v2h-2v2H9Z"
      />
      <path fill="#ab572d" stroke="none" d="M5 13h2v-2h2v2H7v2H5Z" />
    </>
  ),
  Blast: (
    <>
      <path
        fill="#ff5c24"
        d="M3 2h3v2h2V2h2V1h2v5h3V5h2v2h-2v3h2v3h-5v4h-2v-2H7v-2H5v2H2v-3h2V9H1V6h4V4H3Z"
      />
      <path
        fill="#ffe241"
        stroke="none"
        d="M6 6h2v2h2V5h1v4h3v2h-4v3H9v-3H5V9h2Z"
      />
      <path fill="#fff" stroke="none" d="M8 8h2v2H8z" />
    </>
  ),
  Wall: (
    <>
      <path fill="#90b4d8" d="M1 3h16v12H1z" />
      <path fill="#e1faff" stroke="none" d="M2 4h14v2H2zm0 6h14v2H2z" />
      <path
        fill="#482130"
        stroke="none"
        d="M2 8h14v2H2zm6-4h2v5H8zm-4 6h2v4H4zm8 0h2v4h-2z"
      />
    </>
  ),
  Bounce: (
    <>
      <path fill="#ee4485" d="M1 9h16v4H1zM2 13h3v3H2zm11 0h3v3h-3z" />
      <path fill="#ffb6c3" stroke="none" d="M2 10h14v1H2Z" />
      <path fill="#522335" stroke="none" d="M7 1h4v2h2v2h-3v2H8V5H5V3h2Z" />
    </>
  ),
  Spout: (
    <>
      <path fill="#abc6df" d="M4 1h8v2H9v2h5v2h2v5h-5V9H4v2H1V4h3v1h3V3H4Z" />
      <path fill="#fff" stroke="none" d="M5 6h8v1H5z" />
      <path fill="#ffd034" d="M12 13h3v3h-3Z" />
    </>
  ),
  Drain: (
    <>
      <path
        fill="#89809d"
        d="M4 1h10v2h2v2h1v8h-2v2h-2v2H5v-2H3v-2H1V5h1V3h2Z"
      />
      <path fill="#dedaff" stroke="none" d="M5 2h8v1H5zM2 6h1v5H2Z" />
      <path
        fill="#382339"
        stroke="none"
        d="M5 5h2v8H5zm3-2h2v12H8zm3 2h2v8h-2z"
      />
    </>
  ),
  Erase: (
    <>
      <path
        fill="#f27b92"
        d="M10 2h3v2h2v2h2v3h-2v2h-2v2h-2v2H9v1H5v-1H3v-2H1v-3h2V8h2V6h2V4h3Z"
      />
      <path
        fill="#fff7db"
        stroke="#401f1b"
        d="M5 7h2v2h2v2h2v2h2l-3 3H5v-1H3v-2H1v-3h2V8h2Z"
      />
      <path fill="#ffdccb" stroke="none" d="M9 5h2V3h2v2h-2v2H9Z" />
    </>
  ),
}

export function SandIcon({ tool }: { tool: Tool }) {
  if (tool === 'Pour') return <Pixel name="bucket" />
  return (
    <svg
      className="pixel"
      viewBox="0 0 18 18"
      aria-hidden="true"
      shapeRendering="crispEdges"
    >
      <g stroke="#401f1b" strokeWidth="2" paintOrder="stroke fill">
        {sprites[tool]}
      </g>
    </svg>
  )
}

const symbols = {
  tilt: 'M4 1h8v1h2v3h1v4h1v5h-4v1H5v-3H4V8H3V5H2V2h2Zm1 3v3h1v4h1v2h4v-1h2v-2h-1V6h-1V3H8v1Z',
  flip: 'M6 1h4v8h4v2h-2v2h-2v2H6v-2H4v-2H2V9h4Z',
  reset:
    'M2 2h2v2h2V2h6v2h2v2h2v6h-2v2h-2v2H5v-2H3v-2h3v1h5v-2h2V7h-2V5H7v1h2v3H1V2Z',
  pause: 'M2 1h5v14H2zm7 0h5v14H9Z',
  play: 'M3 1h2v1h2v1h2v2h2v1h2v1h2v2h-2v1h-2v1H9v2H7v1H5v1H3Z',
  undo: 'M5 1h2v4h6v2h2v7h-3V9h-1V8H7v4H5v-2H3V8H1V5h2V3h2Z',
  shake:
    'M0 3h2v3H0zm4 0h8v10H4zm2 2v6h4V5zm8 5h2v3h-2zM0 8h2v3H0zm14-4h2v3h-2z',
  clear: 'M5 0h6v2h4v2H1V2h4zM3 5h10v10H3zm2 2v6h2V7zm4 0v6h2V7Z',
}

export function SymbolIcon({ name }: { name: keyof typeof symbols }) {
  return (
    <svg
      className="symbol"
      aria-hidden="true"
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
    >
      <path fill="currentColor" fillRule="evenodd" d={symbols[name]} />
    </svg>
  )
}
