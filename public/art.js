import {animals} from './animals.js'

const skull='<path fill="#fffcef" stroke-width="1.7" d="M-9 1Q-10-7 0-7T9 1Q8 5 5 5L5 8H-5V5Q-8 5-9 1Z"/><g fill="#251d38" stroke="none"><circle cx="-3.8" r="2" /><circle cx="3.8" r="2"/><path d="M-2 4L0 2L2 4Z"/></g>'
const hat=(i,c,d)=>{
  if(animals[i].hat==='sailor') return `<path fill="${c}" d="M47 41 21 15 23 29 11 27Q24 45 48 48"/><path fill="#fffdf1" d="M32 30Q26 7 71 7T107 31L103 45Q73 35 32 45Z"/><path fill="${c}" d="M32 35Q58 23 106 32L103 45Q76 36 32 45Z"/><path fill="none" stroke="#204e94" stroke-width="2.4" d="M69 14v12m-7-5q7 11 14 0m-10-3h6"/>`
  if(animals[i].hat==='captain') return `<path fill="#39334e" d="M16 23Q30 36 43 20Q66 -9 89 15Q106 35 122 20L112 53Q72 36 27 54Z"/><path fill="none" stroke="#ffcd52" stroke-width="4" d="M23 32Q36 39 51 20Q68 2 86 21Q102 37 116 30"/><g transform="translate(70 28)">${skull}</g>`
  return `<path fill="${d}" d="M113 47Q133 34 139 47L131 49L139 57Q122 59 113 47"/><path fill="${c}" d="M111 46Q127 17 139 25L134 31 139 34Q131 43 111 46Z"/><path fill="${c}" d="M17 56Q18 37 32 33Q67 19 107 32Q119 34 121 54Q70 40 17 56Z"/><path d="M27 43Q42 32 71 31" stroke="#ffefcf" stroke-width="3" opacity=".6" fill="none"/><g transform="translate(78 36) scale(.89)">${skull}</g>`
}
// Keep the same silhouettes, markings and hats on portraits and spirits.
const both=s=>s+'<g transform="translate(140 0) scale(-1 1)">'+s+'</g>'
function ears(kind,fur,stripe,milk) {
  switch(kind) {
    case 'rabbit':return both(`<ellipse cx="23" cy="34" rx="13" ry="33" transform="rotate(-21 23 34)"/><ellipse cx="23" cy="33" rx="6" ry="24" fill="${stripe}" stroke="none" transform="rotate(-21 23 33)"/>`)
    case 'fox':return both(`<path fill="${stripe}" d="M13 67Q3 36 9 8Q23 10 50 38Z"/><path stroke="none" fill="${milk}" d="M18 52L15 22 38 42Z"/>`)
    case 'pig':return both(`<path d="M15 51Q-4 21 24 21L49 35Z"/><path fill="${stripe}" d="M12 48Q16 22 29 25L44 41Z"/>`)
    case 'dog':return both(`<path fill="${stripe}" d="M39 43Q20 14 9 42Q-7 90 18 89Q35 87 39 43Z"/>`)
    case 'elephant':return both(`<ellipse cx="24" cy="59" rx="22" ry="34"/><ellipse cx="23" cy="59" rx="14" ry="24" fill="#ffa7be" stroke="none"/>`)
    case 'koala':return both(`<circle cx="24" cy="43" r="22"/><circle cx="23" cy="43" r="14" stroke="none" fill="${milk}"/>`)
    case 'monkey':return both(`<circle cx="20" cy="67" r="17"/><circle cx="20" cy="67" r="10" stroke="none" fill="${milk}"/>`)
    case 'panda':case 'bear':return both(`<circle cx="26" cy="30" r="19" fill="${kind==='panda'?stripe:fur}"/><circle cx="26" cy="30" r="11" fill="${stripe}" stroke="none"/>`)
    default:return ''
  }
}
function markings(kind,stripe,milk) {
  switch(kind) {
    case 'panda':return both(`<ellipse cx="44" cy="67" rx="15" ry="17" transform="rotate(32 44 67)" fill="${stripe}"/>`)
    case 'dog':return `<ellipse cx="45" cy="62" rx="19" ry="21" fill="${stripe}"/><ellipse cx="70" cy="87" rx="23" ry="13" fill="${milk}"/>`
    case 'fox':return `<path fill="${milk}" d="M17 61Q47 65 70 82Q95 64 123 61Q120 101 70 101Q22 101 17 61Z"/>`
    case 'penguin':case 'monkey':return `<path fill="${milk}" d="M70 58C27 23 1 98 70 100C139 98 113 23 70 58Z"/>`
    case 'bear':case 'rabbit':case 'koala':return `<ellipse cx="70" cy="84" rx="21" ry="15" fill="${milk}"/>`
    default:return ''
  }
}
function muzzle(kind,fur,stripe) {
  switch(kind){
    case 'pig':return `<ellipse cx="70" cy="83" rx="16" ry="11" fill="#ff80a4" stroke="${stripe}"/><path stroke-width="5" d="M64 81v4M76 81v4"/>`
    case 'penguin':return '<path d="M57 78Q70 70 83 78L70 91Z" fill="#ffae20"/>'
    case 'duck':return '<path d="M52 79Q70 70 88 79Q98 84 88 89Q70 100 52 89Q42 84 52 79Z" fill="#ff9224"/><path d="M53 85Q70 90 87 85" stroke="#a74212"/>'
    case 'elephant':return `<path fill="ivory" d="M50 81Q47 96 60 92L68 79H73L82 94Q94 91 90 81"/><path fill="${fur}" d="M59 75Q64 66 79 75Q76 96 89 91L94 101Q56 117 59 75"/><path d="M62 82H71M63 88H72" stroke="${stripe}"/>`
    case 'koala':return '<ellipse fill="#32293e" cx="70" cy="77" rx="10" ry="13"/><ellipse cx="67" cy="71" rx="3" ry="2" fill="white" stroke="none"/>'
    case 'monkey':return '<path d="M65 75l1 2m9-2-1 2M55 84Q70 102 85 84" fill="none"/>'
    default:return `<path d="M59 85Q70 95 81 85" fill="none"/><path d="M62 76Q70 70 78 76Q76 80 70 82Q64 80 62 76Z" fill="${kind==='rabbit'?'#ff839a':'#2d223d'}"/>`
  }
}
function tail(kind,fur,stripe,milk){
  if(kind==='cat')return `<path d="M91 117Q115 117 115 100C114 84 134 88 133 103Q130 131 93 130Z"/>
    <path stroke="${stripe}" stroke-width="6" d="M117 106l12 2m-17 7 9 6"/>`
  if(kind==='fox')return `<path d="M93 128Q102 87 138 90Q135 135 93 128Z"/><path fill="${milk}" d="M116 95L123 101 119 107 132 110 138 90Z"/>`
  if(kind==='monkey'||kind==='pig')return `<path d="M97 126Q134 137 131 111C131 95 109 99 117 114" fill="none" stroke="${stripe}" stroke-width="9"/>`
  if(kind==='rabbit')return '<circle cx="108" cy="117" r="12" fill="#fff"/>'
  if(kind==='dog')return `<path fill="${fur}" d="M95 129Q136 122 126 96Q114 110 94 111Z"/>`
  return ''
}
export function animal(i=0,cut=false) {
  const {kind,colors:[fur,stripe,milk,scarf,shade]}=animals[i]
  const feet=kind==='panda'?stripe:['duck','penguin'].includes(kind)?'#ff9420':milk
  const eye=i===2?'#ffde5b':'#332137'
  return `<svg aria-hidden="true" viewBox="0 0 142 144" ${cut?'width="142" height="144"':''} class="animal" fill="${fur}" stroke="#251d38" stroke-width="3.7" stroke-linejoin="round" stroke-linecap="round">
    <g class="animal-body">
    ${tail(kind,fur,stripe,milk)}
    <path d="M48 87Q23 118 44 132H94Q112 110 89 88Z"/>
    <path fill="${milk}" stroke="none" d="M50 130Q50 91 83 108L91 130Z"/>
    <path fill="${scarf}" d="M51 91Q21 99 13 123L29 117 32 125Q38 108 63 103"/>
    <path fill="${scarf}" d="M38 91Q62 103 98 91Q96 110 68 112Q39 111 38 91Z"/>
    <g fill="${feet}"><path d="M48 124Q63 124 63 137Q60 142 36 138Q32 125 48 124Z"/><path d="M89 124Q105 125 103 138Q77 143 74 137Q74 124 89 124Z"/></g>
    <path fill="${kind==='panda'?stripe:fur}" d="M42 99Q27 116 38 122Q49 128 53 110M95 99Q112 115 101 122Q91 127 84 110"/>
    ${cut?'<path class="wound" fill="#9c0927" d="M38 93Q56 74 96 91Q100 101 84 100V114Q80 123 77 113V101L66 104Q65 119 59 112V102Q39 105 38 93Z"/>':''}
    </g><g class="animal-head">
    ${kind==='cat'?`<path fill="${fur}" d="M20 51Q16 23 22 15Q26 11 48 29Q70 22 91 28Q112 10 116 15Q121 24 118 52C133 79 117 101 70 103C19 105 4 78 20 51Z"/>
    <path fill="#ff9391" stroke-width="2" d="M26 43L25 23L43 36M97 35L112 23L112 43"/>
    <path fill="${stripe}" stroke="none" d="M17 62L34 63 16 70M19 78L31 75 23 84M119 60L104 64 121 69M118 77L106 74 115 83M51 43Q61 69 59 43M64 42Q69 72 75 42M81 42Q79 66 91 42"/>
    <path fill="${milk}" stroke="none" d="M27 89Q27 78 50 78C62 78 57 66 70 66S78 78 90 78Q111 76 110 89C99 104 43 105 27 89"/>`:
    `${ears(kind,fur,stripe,milk)}<path d="M21 49Q31 25 70 25Q109 25 119 49C137 84 109 103 70 103S3 84 21 49Z"/><g stroke="none">${markings(kind,stripe,milk)}</g>`}
    <g class="eyes"><g fill="${eye}" stroke-width="2"><ellipse cx="46" cy="68" rx="7" ry="9"/><ellipse cx="93" cy="68" rx="7" ry="9"/></g>
    <g fill="white" stroke="none"><circle cx="43.5" cy="64.5" r="2.5"/><circle cx="90.5" cy="64.5" r="2.5"/></g></g>
    ${cut?'<path class="wound" stroke-width="6" d="M38 60l16 16m-16 0 16-16m31 0 16 16m-16 0 16-16"/>':''}
    <g fill="#fc8784" stroke="none"><ellipse cx="36" cy="80" rx="8" ry="4"/><ellipse cx="103" cy="80" rx="8" ry="4"/></g>
    ${kind==='cat'?`<path fill="none" stroke-width="2.6" d="M9 71L25 74M10 85L25 82M115 74L131 71M116 81L130 84"/>
    <path stroke-width="2" fill="#ec6664" d="M65 75Q70 72 74 75L70 79Z"/>
    ${cut?'<ellipse cx="70" cy="86" rx="6" ry="7" fill="#671f3c"/>':'<path fill="#fa727c" stroke-width="2.6" d="M63 83Q70 102 77 83Z"/><path d="M58 81Q64 88 70 78Q76 88 82 81" stroke-width="2.7" fill="'+milk+'"/>'}
    <path stroke="#754426" stroke-width="2.2" fill="#ffce3e" d="M114 82a6 7 0 1 0 5-2l-2 3a3 3 0 1 1-2 2Z"/>`:
    `<g stroke-width="2.7">${muzzle(kind,fur,stripe)}</g>`}
    ${hat(i,scarf,shade)}
    </g>
  </svg>`
}

// The same spirit rises in the cut-in and floats on the 2D deck.
export function ghostAnimal(i=0){
  const {kind,colors:[fur,stripe,milk,scarf,shade]}=animals[i]
  return `<svg class="spirit" aria-hidden="true" viewBox="-16 -30 176 202" width="176" height="202" stroke-linejoin="round" stroke-linecap="round">
    <ellipse cx="70" cy="-13" rx="29" ry="8" fill="none" stroke="#fff3a9" stroke-width="6"/>
    ${kind==='cat'?'':`<g fill="#bdfaff" stroke="#8eb1ed" stroke-width="3">${ears(kind,'#bdfaff',stripe,milk)}</g>`}
    <path fill="#81eaff" fill-opacity=".81" stroke="#e5ffff" stroke-width="5" d="M17 52${kind==='cat'?'Q10 31 18 10L46 29Q70 21 94 29L119 10Q127 31 121 52':'Q70 -2 121 52'}Q137 79 111 98C103 109 97 126 127 134Q119 145 101 143Q104 153 117 156C82 172 35 146 34 112Q33 101 24 95Q3 79 17 52Z"/>
    <path fill="#8883fd" opacity=".65" d="M37 111Q54 141 92 126Q98 140 112 137L94 139Q91 148 108 155Q61 163 37 111Z"/>
    <path fill="#f7fcff" opacity=".73" d="M19 56Q63 14 116 49Q138 85 94 97Q68 105 36 94Q10 83 19 56Z"/>
    ${kind==='cat'?`<path fill="${fur}" opacity=".85" d="M17 60L37 65L16 70M123 60L102 65L124 70M52 40Q58 71 63 40M75 40Q80 71 86 40"/>`:`<g opacity=".66">${markings(kind,stripe,milk)}</g>`}
    <g stroke="#5168b2" stroke-width="3.4">${hat(i,scarf,shade)}</g>
    <g fill="#202058"><ellipse cx="46" cy="70" rx="11" ry="14"/><ellipse cx="95" cy="70" rx="11" ry="14"/><ellipse cx="70" cy="84" rx="5.5" ry="7"/></g>
    <g fill="#83fffc"><circle cx="44" cy="67" r="4"/><circle cx="93" cy="67" r="4"/></g>
    ${kind==='cat'?`<path stroke="#e2ffff" stroke-width="4" d="M22 76L2 71M23 82L3 87M118 76L138 71M117 82L137 87"/>`:`<g opacity=".88" stroke="#353867" stroke-width="2.6">${muzzle(kind,'#9cffff',stripe)}</g>`}
    <path fill="#d5ffff" stroke="#84baff" stroke-width="3" d="M38 99C9 98 13 128 26 122Q34 118 38 99M101 99C130 98 126 128 113 122Q105 118 101 99Z"/>
    <path fill="#e4ffff" d="M4 13l3 10 8 3-8 3-3 9-3-9-8-3 8-3ZM139 91l4 14 11 4-11 3-4 14-4-14-11-3 11-4ZM48 138l3 8 7 3-7 2-3 9-3-9-7-2 7-3Z"/>
  </svg>`
}

const shapes={
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/>',
  lock:'<rect x="4" y="10" width="16" height="12" rx="3"/><path d="M7 10V7a5 5 0 0 1 10 0v3m-5 5v2"/>',
  lantern:'<path d="M9 5V4a3 3 0 0 1 6 0v1M8 5h8l3 4H5ZM6 19h12l1 3H5ZM7 9v10m10-10v10"/><path fill="currentColor" stroke="none" d="M12 10q6 7 0 8-6-1 0-8"/>',
  ghost:'<path d="M3 21V10a9 9 0 0 1 18 0v11l-5-3-4 3-4-3Z"/><path d="M9 9v2m6-2v2" stroke-width="3"/>',
  music:'<path d="M9 17V5l11-2v12M9 9l11-2"/><ellipse cx="6" cy="17" rx="3" ry="2.4" fill="currentColor"/><ellipse cx="17" cy="15" rx="3" ry="2.4" fill="currentColor"/>',
  bolt:'<path fill="currentColor" d="M14 2 4 14h7l-1 8L20 9h-7z"/>',
  plus:'<path d="M12 4v16M4 12h16" stroke-width="3.5"/>',
  right:'<path d="m9 5 7 7-7 7" stroke-width="4"/>',
  left:'<path d="m15 5-7 7 7 7" stroke-width="4"/>',
  enter:'<path d="M13 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6M3 12h12m-5-5 5 5-5 5" stroke-width="2.8"/>',
  exit:'<path d="M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5M9 12h12m-5-5 5 5-5 5"/>',
  dice:'<g transform="rotate(14 12 12)"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 8h.1M16 16h.1M12 12h.1M16 8h.1M8 16h.1" stroke-width="3"/></g>',
  help:'<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 4.5 2.6Q12 12 12 13.6m0 3.1v.2"/>',
  settings:'<path d="M9.4 2h5.2l.5 2.9 2.1 1.2 2.8-1 2.5 4.4-2.3 2v2l2 1.8-2.6 4.2-2.7-.9-2 1.1-.5 2.3h-5l-.6-2.5-2-1.1-2.7.9-2.5-4.2 2.1-1.9v-2.3L1.6 9l2.5-4.1 2.7.9 2-1.1Z"/><circle cx="12" cy="12" r="3.6"/>',
  screen:'<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M12 17v4m-5 0h10M6 12l3-3 3 3 4-5"/>',
  sound:'<path d="M3 9h4l5-5v16l-5-5H3Z" fill="currentColor"/><path d="M16 8q4 4 0 8m3-11q6 7 0 14"/>',
  mute:'<path d="M3 9h4l5-5v16l-5-5H3Z" fill="currentColor"/><path d="m16 9 6 6m-6 0 6-6"/>',
  expand:'<path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/>',
  shrink:'<path d="M9 3v6H3m18 0h-6V3M9 21v-6H3m18 0h-6v6"/>',
  close:'<path d="m5 5 14 14M5 19 19 5" stroke-width="3"/>',
  bot:'<rect x="4" y="7" width="16" height="13" rx="4"/><path d="M12 7V3m-1 0h2m-4 9v2m6-2v2M2 12v3m20-3v3"/>',
  check:'<path d="m4 12 5 5L20 6" stroke-width="3"/>',
  team:'<circle cx="9" cy="8" r="4"/><path d="M2 20v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2M16 4a4 4 0 0 1 0 8m2 3q4 0 4 5"/>',
  copy:'<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M15 5V3H4v12h1"/>',
  arrow:'<path d="m12 4 8 8-8 8m7-8H3"/>',
  crown:'<path d="M5 18 2 6l6 4 4-7 4 7 6-4-3 12ZM6 21h12"/>',
  send:'<path d="M21 3 2 10l8 4 4 8ZM10 14 21 3"/>',
  anchor:'<circle cx="12" cy="5" r="3"/><path d="M12 8v13M8 11h8M2 15l1-2 3 2m-3-1q1 7 9 7t9-7m-3 1 3-2 1 2"/>',
  planet:'<g transform="rotate(-30 12 12)" stroke-width="2"><circle cx="12" cy="12" r="7.5"/><path d="M5 10Q1 11 1 12c0 4 22 4 22 0q0-1-4-2"/></g>',
  valve:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v6m0 6v6M3 12h6m6 0h6"/>',
  snow:'<path stroke-width="2" d="M12 2v20M9 4l3 3 3-3M9 20l3-3 3 3M3.34 7l17.32 10M3.6 10.6l4.1-1.1-1.1-4.1m10.8 13.2-1.1-4.1 4.1-1.1M3.34 17 20.66 7M3.6 13.4l4.1 1.1-1.1 4.1M17.4 5.4l-1.1 4.1 4.1 1.1"/>',
  volcano:'<path stroke-width="2.1" d="M2 21q5-6 7-12h6q2 6 7 12ZM7 14l3 1 2-3 2 3 3-1M12 5V2M7 6 4 4m13 2 3-2"/>',
  map:'<path d="m2 5 7-2 6 2 7-2v16l-7 2-6-2-7 2zM9 3v16m6-14v16"/>',
  target:'<circle cx="12" cy="12" r="8"/><path d="M12 1v6m11 5h-6M7 12H1m11 5v6"/><circle cx="12" cy="12" r="1"/>',
  box:'<path d="m3 7 9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10M8 5l9 4"/>',
  coin:'<circle cx="12" cy="12" r="9.5"/><path d="m12 6 4 6-4 6-4-6Z"/>',
  fish:'<path d="M7 12Q15 1 22 12Q15 23 7 12L2 7v10ZM16 11h.1"/>',
  bell:'<path d="M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20q2 3 4 0M12 3V1"/>',
  fog:'<path d="M3 13a4 4 0 0 1 3-7 6 6 0 0 1 11 1q6 0 4 6M2 17h13m4 0h2M7 21h12"/>',
  sword:'<path d="m7 14 10-11 5-1-1 5-11 10M4 11l9 9m-5-4-5 5m-1-2 3 3"/>',
  flag:'<path d="M4 22V4q4-3 8 0t8 0v10q-4 3-8 0t-8 0"/>',
  play:'<path fill="currentColor" d="M6 4v16l14-8Z"/>',
  paw:'<g fill="currentColor" stroke="none"><ellipse rx="2.65" ry="3.6" cx="8.5" cy="5.5"/><ellipse rx="2.65" ry="3.6" cx="15.5" cy="5.5"/><ellipse rx="2.6" ry="3.4" cx="3.5" cy="11"/><ellipse rx="2.6" ry="3.4" cx="20.5" cy="11"/><path d="M12 10C7 10 1 19 6 21Q8 22 12 21Q16 22 18 21C23 19 17 10 12 10Z"/></g>'
}
export function icon(s,size=22) {
  return `<svg width="${size}" height="${size}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round">${shapes[s]||''}</svg>`
}
