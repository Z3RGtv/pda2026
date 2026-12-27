// The illustration is drawn in layers so it can crop at the edges on small screens.
const tau = Math.PI * 2
function Burst({
  x,
  y,
  r,
  color,
  second,
}: {
  x: number
  y: number
  r: number
  color: string
  second: string
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${r / 100})`}>
      {Array.from({ length: 34 }, (_, i) => {
        const angle = (360 * i) / 34
        const len = 58 + 26 * Math.sin(i * 12.23) + (i % 6) * 4
        const bend = 4 * Math.sin((angle * Math.PI) / 180)
        const c = i % 3 ? color : second
        return (
          <g key={i} transform={'rotate(' + angle + ')'} fill={c}>
            <path
              d={`M0 ${-12 - (i % 4) * 4} Q ${bend - 3} ${-len * 0.74} ${bend * 3} ${-len} Q ${bend + 3} ${-len * 0.76} 0 ${-12 - (i % 4) * 4}`}
            />
            <circle cx={bend * 3.4} cy={-len - 8} r={(i % 3) + 0.9} />
            {i % 2 === 0 && <circle cx={bend * 4} cy={-len - 20} r={1.6} />}
            <path d="M0 -4 -1 -12 0 -18 1 -12Z" fill="#fff5c3" />
          </g>
        )
      })}
      <circle r="4" fill="#fff9cd" />
    </g>
  )
}
function Flute({ x, angle, flip }: { x: number; angle: number; flip: number }) {
  return (
    <g
      transform={`translate(${x} 51) rotate(${angle}) scale(${flip} 1)`}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        d="M-2 86 Q0 125 -3 142 Q-5 149 -23 152 Q-29 155 -22 157 Q0 162 22 157 Q28 155 23 152 Q4 149 3 142 Q0 122 2 86Z"
        fill="url(#stem)"
        stroke="#eeeaff"
        strokeWidth="2"
      />
      <path d="M-23 154Q-4 158 15 155" fill="none" stroke="#fff" strokeWidth="2" />
      <path
        d="M-25 0Q-25 47 -18 73C-11 98 11 98 18 73Q25 47 25 0Z"
        fill="url(#glass)"
        stroke="#fefbff"
        strokeWidth="2.5"
      />
      <path d="M-21 27Q-20 56 -15 73C-9 93 9 93 15 73Q19 58 22 16Q12 11 0 20T-21 27" fill="url(#fizz)" />
      <path d="M-21 27Q-11 27 0 20Q13 11 22 16Q14 24 2 27T-21 27" fill="#fff0a7" />
      <path d="M-19 10Q-18 50 -11 70" fill="none" stroke="#fff" strokeWidth="4.6" opacity=".82" />
      <path d="M17 7Q16 35 13 45" fill="none" stroke="#fff" strokeWidth="2.5" opacity=".63" />
      <ellipse rx="25" ry="5.6" fill="#fffbff" fillOpacity=".22" stroke="#fff" strokeWidth="2.7" />
      {Array.from({ length: 19 }, (_, i) => (
        <circle
          key={i}
          cx={Math.sin(i * 21.6) * (12 - i / 4)}
          cy={12 + i * 3.6}
          r={(i % 4) * 0.49 + 0.8}
          fill="#fffcd1"
        />
      ))}
    </g>
  )
}
export function Celebration() {
  return (
    <svg className="art" viewBox="0 0 610 230" aria-hidden="true">
      <defs>
        <linearGradient id="glass">
          <stop stopColor="#ffffff" stopOpacity=".72" />
          <stop offset=".45" stopColor="#c6a9ff" stopOpacity=".25" />
          <stop offset="1" stopColor="#fbe8ff" stopOpacity=".57" />
        </linearGradient>
        <linearGradient id="stem">
          <stop stopColor="#a697fa" />
          <stop offset=".44" stopColor="#fff" />
          <stop offset="1" stopColor="#ada8fc" />
        </linearGradient>
        <linearGradient id="fizz" x2=".28" y2="1">
          <stop stopColor="#ffe763" />
          <stop offset=".58" stopColor="#ffba25" />
          <stop offset="1" stopColor="#ff8727" />
        </linearGradient>
        <path id="shine" d="M0 -10Q1 -1 8 0Q1 1 0 10Q-1 1 -8 0Q-1 -1 0 -10" />
      </defs>
      <Burst x={496} y={79} r={93} color="#ffae61" second="#ffe372" />
      <Burst x={160} y={104} r={76} color="#bb8cff" second="#fc9ddd" />
      <Burst x={590} y={194} r={49} color="#c17dff" second="#ff87bc" />
      <Burst x={54} y={230} r={42} color="#8871ff" second="#ffbd98" />
      {Array.from({ length: 90 }, (_, i) => {
        const x = 300 + 299 * Math.sin(i * 8.46),
          y = 112 + 111 * Math.cos(39.1 * i)
        return (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={(i % 5) * 0.31 + 0.55}
            fill={['#fff', '#e8c1ff', '#fff3b7'][i % 3]}
            opacity={0.35 + (i % 4) * 0.2}
          />
        )
      })}
      {[
        [51, 50, 1],
        [224, 26, 0.76],
        [72, 151, 0.62],
        [110, 188, 0.95],
        [386, 110, 1],
        [510, 183, 1.3],
        [407, 33, 0.7],
        [572, 115, 0.56],
        [279, 179, 0.75],
        [210, 152, 0.56],
        [193, 202, 0.94],
        [433, 164, 0.67],
        [356, 16, 0.48],
        [22, 104, 0.5],
        [122, 24, 0.55],
      ].map(([x, y, s], i) => (
        <use
          key={i}
          href="#shine"
          transform={`translate(${x} ${y}) scale(${s})`}
          fill={i % 2 ? '#fff5b0' : '#ffce57'}
        />
      ))}
      <g fill="none" strokeLinecap="round">
        <path d="M248 -10C234 18 280 27 271 8S226 35 250 65" stroke="#ff8f7b" strokeWidth="5" />
        <path d="M452 238C412 211 455 179 466 193S424 208 427 158" stroke="#ad82ff" strokeWidth="5" />
        <path d="M608 15C573 2 563 43 586 34S578 4 557 -9" stroke="#ff77a5" strokeWidth="6" />
        <path d="M71 213C112 196 146 245 165 186" stroke="#ff739e" strokeWidth="4" />
      </g>
      {Array.from({ length: 26 }, (_, i) => {
        const x = 305 + Math.cos(i * 2.35) * (133 + Math.sin(i * 3.89) * 115),
          y = (i * 101) % 237
        return (
          <path
            key={i}
            transform={`translate(${x} ${y}) rotate(${i * 113})`}
            fill={['#ffa546', '#ff80aa', '#a590ff', '#ffdc5a'][i % 4]}
            d="M0 0Q4 1 10 -3L11 2Q5 6 0 5Z"
          />
        )
      })}
      <g transform="translate(312 41)" stroke="#ffe479" strokeLinecap="round" strokeWidth="4">
        <path d="M-11 -7 -19 -15M0 -13V-28M11 -7 18 -15" />
      </g>
      <Flute x={286} angle={21} flip={1} />
      <Flute x={338} angle={-21} flip={-1} />
      <use href="#shine" transform="translate(312 54) scale(1.05)" fill="white" />
      <path fill="#fff" d="M368 128q1 12 10 13-9 1-10 13-1-12-10-13 9-1 10-13" />
      <g fill="#feda67">
        {Array.from({ length: 11 }, (_, i) => (
          <circle
            key={i}
            cx={310 + Math.sin(i * 2.7) * 44}
            cy={18 + Math.cos(i * 2) * 22}
            r={1.1 + (i % 3) * 0.7}
          />
        ))}
      </g>
    </svg>
  )
}
