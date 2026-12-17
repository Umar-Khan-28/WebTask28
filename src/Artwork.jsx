import React from 'react'

// Three planes share the same isometric outline and animated circuit paths.
export default function Artwork() {
  const tracks = [
    'M306 244 140 153V97L46 46',
    'M292 251 112 153V125L7 67',
    'M252 242 151 187H78L12 151',
    'M254 259 142 259 58 305H5',
    'M280 282 118 372H54L14 394',
    'M295 294 163 367V400L86 443',
    'M314 307 198 371V423',
    'M235 254 131 312 68 312 19 339',
  ]
  return (
    <svg viewBox="0 0 660 470" className="art" aria-hidden="true" fill="none">
      <defs>
        <pattern id="grid" width="60" height="33" patternUnits="userSpaceOnUse">
          <path d="M0 0 60 33M0 33 60 0" stroke="#708bff" strokeOpacity=".14" strokeWidth=".75" />
        </pattern>
        <linearGradient id="edge" x2="1" y2=".1">
          <stop stopColor="#4bd4ff" />
          <stop offset=".32" stopColor="#2569ed" />
          <stop offset=".48" stopColor="#503bcd" />
          <stop offset=".50" stopColor="#b7bcff" />
          <stop offset=".53" stopColor="#3c37a9" />
          <stop offset=".94" stopColor="#643fea" />
          <stop offset="1" stopColor="#cdb4ff" />
        </linearGradient>
        <linearGradient id="face" x2=".95" y2=".38">
          <stop stopColor="#72ffe8" />
          <stop offset=".34" stopColor="#268bd7" />
          <stop offset=".7" stopColor="#3743bc" />
          <stop offset="1" stopColor="#946bff" />
        </linearGradient>
        <linearGradient id="rim">
          <stop stopColor="#57ffe9" />
          <stop offset=".35" stopColor="#a9f6ff" />
          <stop offset=".65" stopColor="#8eaaff" />
          <stop offset="1" stopColor="#e6affe" />
        </linearGradient>
        <linearGradient id="light" x1=".2" y1="0" x2=".7" y2="1">
          <stop stopColor="#d3ffff" stopOpacity=".7" />
          <stop offset=".53" stopColor="#4ae4ff" stopOpacity=".07" />
          <stop offset="1" stopColor="#1921a7" stopOpacity=".7" />
        </linearGradient>
        <filter id="glow" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        <path
          id="plane"
          d="M150 195 Q130 184 150 173 L310 85 Q330 74 350 85 L510 173 Q530 184 510 195 L350 283 Q330 294 310 283Z"
        />
        <g id="tile">
          <use href="#plane" y="19" stroke="url(#edge)" strokeWidth="12" filter="url(#glow)" />
          <path
            d="M140 184V203Q140 210 150 215L310 303Q330 314 350 303L510 215Q520 210 520 203V184"
            fill="url(#edge)"
            stroke="url(#rim)"
            strokeWidth="1.6"
          />
          <use href="#plane" fill="url(#face)" stroke="url(#rim)" strokeWidth="3" />
          <use href="#plane" fill="url(#light)" />
          <use href="#plane" transform="translate(33 18.4) scale(.9)" stroke="#b3faff" strokeOpacity=".6" />
          <path d="M160 206 305 286M355 286 500 206" stroke="url(#rim)" opacity=".5" />
        </g>
        <g id="cube">
          <path
            d="M0 0 24 -13 48 0 48 28 24 41 0 28Z"
            fill="url(#face)"
            stroke="url(#rim)"
            strokeWidth="1.6"
          />
          <path d="M0 0 24 13 48 0 24 -13Z" fill="#adffff" opacity=".7" />
          <path d="M24 13 48 0V28L24 41Z" fill="#21159b" opacity=".52" />
          <path d="M0 0 24 13 48 0M24 13V41" stroke="#b1fbff" />
        </g>
      </defs>
      <path fill="url(#grid)" d="M0 0H660V470H0Z" />
      {[0, 1].map((i) => (
        <g key={i} transform={i ? 'translate(660 0) scale(-1 1)' : ''} stroke={i ? '#aa82ff' : '#50e9fc'}>
          {tracks.map((d, j) => (
            <g key={d}>
              <path d={d} opacity=".42" strokeWidth="1.4" />
              <path
                d={d}
                pathLength="100"
                strokeWidth="2"
                className="flow"
                style={{ animationDelay: -(j + i) * 0.67 + 's' }}
              />
            </g>
          ))}
          {[
            [140, 97],
            [112, 153],
            [78, 187],
            [58, 305],
            [118, 372],
            [163, 400],
            [198, 420],
            [68, 312],
            [181, 60],
            [80, 228],
            [236, 100],
          ].map(([x, y]) => (
            <g key={x} fill={i ? '#beadff' : '#78fff3'}>
              <circle cx={x} cy={y} r="3" />
              <circle cx={x} cy={y} r="7" opacity=".23" />
            </g>
          ))}
        </g>
      ))}
      <use href="#tile" y="108" opacity=".75" />
      <use href="#tile" y="55" opacity=".9" />
      <g className="float">
        <use href="#tile" />
        <path
          d="M285 154 237 181 285 209M375 154 423 181 375 209M353 139 307 224"
          stroke="#1051ad"
          strokeWidth="21"
          strokeLinecap="round"
          strokeLinejoin="round"
          transform="translate(0 7)"
        />
        <path
          d="M285 154 237 181 285 209M375 154 423 181 375 209M353 139 307 224"
          stroke="#efffff"
          strokeWidth="19"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <g className="float slow">
        <use href="#cube" x="73" y="210" />
        <use href="#cube" transform="translate(481 73) scale(.94)" />
      </g>
      <g className="float">
        <use href="#cube" transform="translate(528 303) scale(1.18)" />
        <use href="#cube" transform="translate(211 92) scale(.52)" />
      </g>
    </svg>
  )
}
