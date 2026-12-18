// Block lettering on a 9 × 12 grid. Reuse the silhouettes for the
// outline, extrusion, highlights, and faces so the steps always align.
const glyphs: Record<string, string> = {
  C: 'M2 0H8V1H9V4H6V3H3V9H6V8H9V11H8V12H2V11H1V10H0V2H1V1H2Z',
  O: 'M2 0H7V1H8V2H9V10H8V11H7V12H2V11H1V10H0V2H1V1H2ZM3 3V9H6V3Z',
  U: 'M0 0H3V9H6V0H9V10H8V11H7V12H2V11H1V10H0Z',
  S: 'M1 0H8V1H9V4H6V3H3V5H8V6H9V11H8V12H1V11H0V8H3V9H6V7H1V6H0V1H1Z',
  I: 'M0 0H5V2H4V10H5V12H0V10H1V2H0Z',
  M: 'M0 0H3V2H4V4H5V2H6V0H9V12H6V6H5V9H4V6H3V12H0Z',
  L: 'M0 0H3V9H8V12H0Z',
  A: 'M2 0H7V1H8V3H9V12H6V9H3V12H0V3H1V1H2ZM3 3V6H6V3Z',
  T: 'M0 0H9V3H6V12H3V3H0Z',
  R: 'M0 0H8V1H9V6H8V7H7V8H8V9H9V12H6V10H5V8H3V12H0ZM3 3V5H6V3Z',
}

function letters(word: string, spacing: number) {
  let x = 0
  return [...word].map((letter, i) => {
    const pos = x
    x += (letter === 'I' ? 5 : letter === 'L' ? 8 : 9) + spacing
    return <path key={i} transform={`translate(${pos})`} d={glyphs[letter]} />
  })
}

function Word({ title }: { title: boolean }) {
  const id = title ? 'couscous' : 'simulator'
  const line = title ? 2 : 2.6
  return (
    <>
      <defs>
        <g id={id}>{letters(id.toUpperCase(), title ? 1.4 : 2.5)}</g>
        <linearGradient id={id + 'Ink'} x2="0" y2="1">
          <stop offset="10%" stopColor={title ? '#fff594' : '#fffef2'} />
          <stop offset="10%" stopColor={title ? '#ffeb54' : '#fffef2'} />
          <stop offset="50%" stopColor={title ? '#ffeb54' : '#fffef2'} />
          <stop offset="50%" stopColor={title ? '#ffcf2a' : '#ffefc6'} />
        </linearGradient>
      </defs>
      <g stroke="#421d19" strokeWidth={line}>
        <use href={'#' + id} y="2" />
        <use href={'#' + id} y="1" />
        <use href={'#' + id} />
      </g>
      <use href={'#' + id} y="1.85" fill={title ? '#c4491c' : '#ba5531'} />
      <use href={'#' + id} y="0.9" fill={title ? '#ff8a12' : '#f7ac67'} />
      <use href={'#' + id} fill={`url(#${id}Ink)`} />
    </>
  )
}

export default function Logo() {
  return (
    <h1>
      <span className="sr-only">Couscous Simulator</span>
      <svg
        aria-hidden="true"
        viewBox="0 0 86 27"
        fillRule="evenodd"
        shapeRendering="crispEdges"
      >
        <g transform="translate(2 1.2)">
          <Word title />
        </g>
        <g transform="translate(14.2 17.1) scale(.6 .63)">
          <Word title={false} />
        </g>
        <path
          id="star"
          stroke="#481d17"
          strokeWidth=".85"
          fill="#ffde31"
          d="M6 17h2v2h1v1h2v2H9v1H8v2H6v-2H5v-1H3v-2h2v-1h1Z"
        />
        <use href="#star" x="72" />
      </svg>
    </h1>
  )
}
