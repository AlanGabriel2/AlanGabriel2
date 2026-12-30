// Dibuja las ventanas del perfil. Ejecuta: node arte/generar.cjs
// Sin dependencias ni servicios externos.
const fs = require('node:fs')
const path = require('node:path')
const plan = require('./malla.json') // requisitos de PFAlgoritmos/data.py

const C = { fondo: '#0b110f', barra: '#15201c', borde: '#2b3b35', texto: '#d5ebe1', tenue: '#7f9a8f', verde: '#3ddc97', ambar: '#ffd166', coral: '#ff7a59', cielo: '#6cc7ff', oscuro: '#14342a' }
const MONO = "ui-monospace,'Cascadia Mono',Consolas,Menlo,'DejaVu Sans Mono',monospace"
const CW = .6 // ancho de carácter respecto al tamaño de letra
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const rect = (x, y, w, h, c, p = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" ${p}/>`
// textLength fija el ancho: la alineación no depende de la fuente instalada
const texto = (s, x, y, fs, c, p = '') => `<text x="${+x.toFixed(1)}" y="${y}" font-size="${fs}" fill="${c}" textLength="${+(s.length * fs * CW).toFixed(1)}" lengthAdjust="spacingAndGlyphs" xml:space="preserve" ${p}>${esc(s)}</text>`

class Ventana {
  constructor(w, h, titulo, desc, ruta) {
    Object.assign(this, { w, h, titulo, desc, ruta, out: [], css: '', mov: '', n: 0 })
  }
  add(...s) { this.out.push(...s) }
  linea(partes, x, y, fs = 21) {
    let r = ''
    for (const [s, c, p] of partes) { r += texto(s, x, y, fs, c, p); x += s.length * fs * CW }
    if (x > this.w - 24) throw Error(`No cabe (${Math.round(x)}/${this.w}): ${partes.map(p => p[0]).join('')}`)
    return r
  }
  // Aparece una vez a los t segundos y se queda
  sale(t, s) {
    this.mov += this.mov.includes('.s{') ? '' : '.s{animation:s .01s linear both}'
    this.css += this.css.includes('@keyframes s{') ? '' : '@keyframes s{from{opacity:0}to{opacity:1}}'
    this.add(`<g class="s" style="animation-delay:${t}s">${s}</g>`)
  }
  // Orden que se escribe sola: una tapa se retira carácter a carácter
  teclea(t, s, x, y, fs = 21) {
    const w = fs * CW, id = 'k' + this.n++, d = (s.length * .075).toFixed(2)
    this.sale(t - .25, this.linea([['$ ', C.verde]], x, y, fs))
    this.add(this.linea([[s, C.texto]], x + 2 * w, y, fs), `<rect class="${id}" x="${x + 2 * w}" y="${y - fs}" width="${s.length * w + 2}" height="${fs * 1.35}" fill="${C.fondo}"/>`)
    this.css += `.${id}{transform-box:fill-box;transform-origin:100% 50%;transform:scaleX(0)}@keyframes ${id}{from{transform:scaleX(1)}to{transform:scaleX(0)}}`
    this.mov += `.${id}{animation:${id} ${d}s steps(${s.length}) ${t}s both}`
    return t + +d
  }
  cursor(t, x, y, fs = 21) {
    this.css += '@keyframes cu{50%{opacity:0}}'
    this.mov += '.cu{animation:cu 1.1s steps(1) infinite}'
    this.sale(t, `<rect class="cu" x="${x}" y="${y - fs * .85}" width="${fs * CW}" height="${fs * 1.1}" fill="${C.verde}"/>`)
  }
  // Elemento de un ciclo de T segundos: visible entre a % y b %
  ciclo(T, a, b, s, extra = '') {
    const id = 'c' + this.n++
    this.css += `@keyframes ${id}{0%,${a}%{opacity:0}${a + .6}%,${b}%{opacity:1}${b + .6 > 100 ? 100 : b + .6}%,100%{opacity:0}}`
    this.mov += `.${id}{animation:${id} ${T}s linear infinite}`
    this.add(`<g class="${id} ${extra}">${s}</g>`)
  }
  svg() {
    const { w, h } = this
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="t d" font-family="${MONO}">
<title id="t">${esc(this.titulo)}</title><desc id="d">${esc(this.desc)}</desc>
<style>text{white-space:pre}${this.css}@keyframes haz{from{transform:translateY(-120px)}to{transform:translateY(${h + 120}px)}}.haz{opacity:0}@media (prefers-reduced-motion:no-preference){${this.mov}.haz{opacity:1;animation:haz 8s linear infinite}}</style>
<defs><clipPath id="v"><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="14"/></clipPath>
<pattern id="l" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1" fill="#000" opacity=".11"/></pattern>
<linearGradient id="b" x2="0" y2="1"><stop stop-color="#3ddc97" stop-opacity="0"/><stop offset=".5" stop-color="#3ddc97" stop-opacity=".06"/><stop offset="1" stop-color="#3ddc97" stop-opacity="0"/></linearGradient></defs>
<g clip-path="url(#v)">${rect(0, 0, w, h, C.fondo)}${this.out.join('\n')}
<rect class="haz" width="${w}" height="120" fill="url(#b)"/>${rect(0, 44, w, h - 44, 'url(#l)')}
${rect(0, 0, w, 44, C.barra)}<circle cx="26" cy="22" r="7" fill="${C.coral}"/><circle cx="50" cy="22" r="7" fill="${C.ambar}"/><circle cx="74" cy="22" r="7" fill="${C.verde}"/>
${texto(this.ruta, w / 2 - this.ruta.length * 17 * CW / 2, 28, 17, C.tenue)}</g>
<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="14" fill="none" stroke="${C.borde}" stroke-width="2"/></svg>
`
  }
}

/* ---------- Iniciales en 3D ---------- */
const LETRAS = [
  '..XXXX......XXXXX.', '.XXXXXX....XXXXXXX', '.XX..XX....XX...XX', 'XX....XX...XX.....', 'XX....XX...XX.....',
  'XXXXXXXX...XX.XXXX', 'XXXXXXXX...XX.XXXX', 'XX....XX...XX...XX', 'XX....XX...XX...XX', 'XX....XX...XXXXXXX', 'XX....XX....XXXXX.',
]
const COLS = 76, FILAS = 31, CUADROS = 26
function cuadro(ang) {
  const z = Array.from({ length: FILAS }, () => Array(COLS).fill(-1e9))
  const g = z.map(r => r.map(() => ' ')), cara = z.map(r => r.map(() => 0))
  const inc = -.16, ca = Math.cos(ang), sa = Math.sin(ang), ci = Math.cos(inc), si = Math.sin(inc)
  const LW = LETRAS[0].length, LH = LETRAS.length, D = 1.1, luz = [-.35, .45, .82]
  const punto = (x, y, zz, nx, ny, nz, lado) => {
    let X = x * ca + zz * sa, Z = -x * sa + zz * ca, NX = nx * ca + nz * sa, NZ = -nx * sa + nz * ca
    const Y = y * ci - Z * si, Z2 = y * si + Z * ci, NY = ny * ci - NZ * si, NZ2 = ny * si + NZ * ci
    if (NZ2 <= 0) return
    const p = 40 / (40 - Z2), c = Math.round(COLS / 2 + X * p * 3.75), f = Math.round(FILAS / 2 - Y * p * 2.02 - .5)
    if (c < 0 || c >= COLS || f < 0 || f >= FILAS || Z2 <= z[f][c]) return
    z[f][c] = Z2
    const l = Math.max(0, NX * luz[0] + NY * luz[1] + NZ2 * luz[2])
    g[f][c] = lado ? '.:-=+'[Math.min(4, Math.floor(l * 6))] : '=+*#%@'[Math.min(5, Math.floor(l * 6.4))]
    cara[f][c] = lado
  }
  const lleno = (i, j) => LETRAS[j]?.[i] === 'X'
  for (let j = 0; j < LH; j++) for (let i = 0; i < LW; i++) {
    if (!lleno(i, j)) continue
    for (let a = 0; a < 1; a += .125) for (let b = 0; b < 1; b += .125) {
      const x = i + a - LW / 2, y = LH / 2 - j - b
      punto(x, y, D, 0, 0, 1, 0); punto(x, y, -D, 0, 0, -1, 0)
      const zz = -D + a * 2 * D
      if (!lleno(i - 1, j)) punto(i - LW / 2, y, zz, -1, 0, 0, 1)
      if (!lleno(i + 1, j)) punto(i + 1 - LW / 2, y, zz, 1, 0, 0, 1)
      if (!lleno(i, j - 1)) punto(i + b - LW / 2, LH / 2 - j, zz, 0, 1, 0, 1)
      if (!lleno(i, j + 1)) punto(i + b - LW / 2, LH / 2 - j - 1, zz, 0, -1, 0, 1)
    }
  }
  return { g, cara }
}
function logo(v, x, y, t) {
  const fs = 10, w = fs * CW, lh = 11.4, alto = FILAS * lh
  let tira = ''
  for (let k = 0; k < CUADROS; k++) {
    const { g, cara } = cuadro(-Math.cos(Math.PI * k / (CUADROS - 1)) * .68)
    for (let f = 0; f < FILAS; f++) for (const lado of [0, 1]) {
      const s = g[f].map((ch, c) => cara[f][c] === lado ? ch : ' ').join('').trimEnd()
      const ini = s.length - s.trimStart().length
      if (s.trim()) tira += texto(s.slice(ini), ini * w, +(k * alto + f * lh + 9).toFixed(1), fs, lado ? C.ambar : C.verde)
    }
  }
  const mitad = Math.floor(CUADROS / 2) * alto
  v.css += `.tira{transform:translateY(-${mitad}px)}@keyframes tira{from{transform:translateY(0)}to{transform:translateY(-${CUADROS * alto}px)}}.telon{transform-box:fill-box;transform-origin:50% 100%;transform:scaleY(0)}@keyframes telon{from{transform:scaleY(1)}to{transform:scaleY(0)}}`
  v.mov += `.tira{animation:tira 2.6s steps(${CUADROS}) infinite alternate}.telon{animation:telon .9s steps(${FILAS}) ${t}s both}`
  v.add(`<clipPath id="lg"><rect width="${COLS * w}" height="${alto}"/></clipPath><g transform="translate(${x} ${y})"><g clip-path="url(#lg)"><g class="tira">${tira}</g></g><rect class="telon" x="-2" y="-2" width="${COLS * w + 4}" height="${alto + 4}" fill="${C.fondo}"/></g>`)
  return { w: COLS * w, h: alto }
}

/* ---------- Portada ---------- */
function portada(m) {
  const v = new Ventana(m ? 600 : 1200, m ? 1030 : 640, 'Alan Gabriel', 'Una terminal responde a whoami: Alan Gabriel, de Ecuador. Programo lo que me gustaría que existiera. Web con TypeScript, Next.js y React. Datos con PostgreSQL. Python con Pygame y OpenCV. Sus iniciales giran en tres dimensiones hechas con caracteres.', 'alan@github: ~')
  const x0 = m ? 30 : 40
  let t = v.teclea(.5, 'whoami', x0, 90)
  logo(v, m ? 75 : 30, 118, t + .3)
  const x = m ? 30 : 512
  let y = m ? 536 : 168
  t += .5
  v.sale(t, texto('Alan Gabriel', x, y, m ? 44 : 50, C.texto, 'font-weight="700"')); t += .15
  const lema = m ? ['Programo lo que me gustaría', 'que existiera.'] : ['Programo lo que me gustaría que existiera.']
  y += 42
  for (const l of lema) { v.sale(t, v.linea([[l, C.ambar]], x, y)); y += 32; t += .12 }
  y += 14
  for (const [a, b] of [['país', 'Ecuador'], ['estudio', m ? 'Univ. Central del Ecuador' : 'Universidad Central del Ecuador'], ['web', 'TypeScript, Next.js, React'], ['datos', 'PostgreSQL, Drizzle, Zod'], ['python', 'Pygame, OpenCV'], ['consola', 'PowerShell']]) {
    v.sale(+t.toFixed(2), v.linea([[a.padEnd(10), C.verde], [b, C.texto]], x, y)); y += 34; t += .12
  }
  v.sale(+t.toFixed(2), [C.verde, C.ambar, C.coral, C.cielo, C.texto, C.tenue].map((c, i) => rect(x + i * 38, y - 12, 38, 18, c)).join(''))
  y = m ? 914 : 540
  t = v.teclea(+(t + .7).toFixed(2), 'ls proyectos', x0, y)
  y += 36
  v.sale(+(t + .2).toFixed(2), v.linea([['malla', C.verde], ['   ', C.texto], ['mega-calabozo', C.ambar], ['   ', C.texto], ['rostro', C.cielo]], x0, y))
  y += 38
  v.sale(+(t + .5).toFixed(2), v.linea([['$ ', C.verde]], x0, y))
  v.cursor(+(t + .5).toFixed(2), x0 + 2 * 21 * CW, y)
  return v.svg()
}

/* ---------- Ventanas de proyecto ---------- */
function tarjeta(m, { ruta, nombre, resumen, color, orden, T, registro, desc, dibujo }) {
  const v = new Ventana(m ? 600 : 1200, m ? 640 : 370, nombre, desc, ruta)
  const x = m ? 30 : 40
  v.add(texto(nombre, x, 104, m ? 36 : 42, color, 'font-weight="700"'), v.linea([[resumen, C.tenue]], x, 142, 20))
  v.add(v.linea([['$ ', C.verde], [orden, C.texto]], x, 194))
  registro.forEach(([a, partes], i) => v.ciclo(T, a, 96, v.linea(partes, x, 232 + i * 34, 20)))
  v.add(`<g transform="translate(${m ? 70 : 700} ${m ? 372 : 78})">`)
  dibujo(v, T)
  v.add('</g>')
  return v.svg()
}

const malla = m => tarjeta(m, {
  ruta: 'alan@github: ~/proyectos/malla', nombre: 'Malla', resumen: 'Planificador de horarios universitarios', color: C.verde, orden: 'abrir malla', T: 9,
  desc: 'Dos clases coinciden el lunes de 11:00 a 13:00. Malla encuentra otra combinación con cinco materias, 22 horas y ningún cruce.',
  registro: [
    [6, [['cruce   ', C.coral], ['lunes, 11:00 a 13:00', C.texto]]],
    [24, [['busca   ', C.ambar], ['otra combinación', C.texto]]],
    [52, [['listo   ', C.verde], ['5 materias, 22 horas', C.texto]]],
    [58, [['        ', C.texto], ['0 cruces', C.verde]]],
  ],
  dibujo(v, T) {
    const w = 88, h = 42
    ;['L', 'M', 'X', 'J', 'V'].forEach((d, i) => v.add(texto(d, i * w + w / 2 - 6, 14, 19, C.tenue)))
    for (let i = 0; i <= 5; i++) v.add(rect(i * w, 26, 1, h * 5, C.borde), rect(0, 26 + i * h, w * 5, 1, C.borde))
    const b = (c, f, n, color, p = '') => rect(c * w + 5, 26 + f * h + 4, w - 9, n * h - 7, color, `rx="5" ${p}`)
    for (const [c, f, n, k] of [[0, 0, 1, C.cielo], [1, 0, 2, C.verde], [2, 1, 1, C.cielo], [3, 3, 1, '#b69cff'], [4, 0, 1, C.verde], [4, 2, 2, C.ambar], [1, 3, 1, C.ambar]]) v.add(b(c, f, n, k, 'opacity=".55"'))
    v.add(b(0, 2, 2, '#b69cff', 'opacity=".85"'))
    // La clase en conflicto prueba dos huecos ocupados y acaba en uno libre
    v.css += `.mv{transform:translate(${3 * w - 9}px,${-2 * h - 8}px)}@keyframes mv{0%,24%{transform:translate(0,0)}29%,34%{transform:translate(${w}px,${-h * .5}px)}39%,44%{transform:translate(${2 * w}px,${-h}px)}50%,97%{transform:translate(${3 * w - 9}px,${-2 * h - 8}px)}100%{transform:translate(0,0)}}.mc{fill:${C.verde}}@keyframes mc{0%,5%{fill:#ffd166}7%,45%{fill:#ff7a59}50%,97%{fill:#3ddc97}100%{fill:#ffd166}}`
    v.mov += `.mv{animation:mv ${T}s cubic-bezier(.6,0,.2,1) infinite}.mc{animation:mc ${T}s linear infinite}`
    v.add(`<g class="mv"><rect class="mc" x="14" y="${26 + 2 * h + 12}" width="${w - 9}" height="${2 * h - 7}" rx="5" stroke="${C.fondo}" stroke-width="3"/>`)
    v.ciclo(T, 6, 45, texto('!', 46, 26 + 3 * h + 20, 34, C.fondo, 'font-weight="700"'))
    v.add('</g>')
    v.ciclo(T, 51, 96, `<path d="M${3 * w + 30} ${26 + h}l11 12 22-26" stroke="${C.fondo}" stroke-width="7" fill="none"/>`)
  },
})

const ORDEN = [['06', '01', '02', '03', '04', '05'], ['05', '04', '02', '01', '03', '06'], ['02', '05', '06', '01', '04', '03'], ['02', '03', '04', '01', '05'], ['02', '03', '04', '01', '05'], ['05', '03', '02', '01', '04', 'S1'], ['05', '04', '02', '01', '03', '06', 'S1', 'P3'], ['04', '03', '05', '02', '01', 'P1', 'P2'], ['03', '01', 'T1', '02', '04'], ['04', '02', 'T1', '01', '03']]
const RUTA = ['TIP01BFT03', 'TIP02BFT01', 'TIP03BFT01', 'TIP04BFT01', 'TIP05BFT01', 'TIP06BFT01', 'TIP07BFT01', 'TIP08BFT02', 'TIP09BFT02', 'TIP10BFT01']
const memo = {}
const largo = id => memo[id] ??= 1 + Math.max(0, ...plan[id].map(largo))
const maximo = Math.max(...Object.keys(plan).map(largo))
if (maximo !== RUTA.length || Object.keys(plan).length !== 59) throw Error('Los datos del grafo han cambiado')
RUTA.slice(1).forEach((id, i) => { if (!plan[id].includes(RUTA[i])) throw Error('Ruta no válida') })

const calabozo = m => tarjeta(m, {
  ruta: 'alan@github: ~/proyectos/mega-calabozo', nombre: 'Mega-Calabozo DAG', resumen: 'Una carrera convertida en grafo y en RPG', color: C.ambar, orden: 'abrir mega-calabozo', T: 10,
  desc: 'Las 59 materias de la carrera se encienden semestre a semestre y después se dibuja la ruta más larga, de diez semestres. Proyecto en equipo con Python y Pygame.',
  registro: [
    [4, [['carga   ', C.cielo], ['59 materias', C.texto]]],
    [36, [['ordena  ', C.ambar], ['por prerrequisitos', C.texto]]],
    [66, [['listo   ', C.verde], ['ruta más larga: 10', C.texto]]],
    [72, [['equipo  ', C.tenue], ['Python y Pygame', C.texto]]],
  ],
  dibujo(v, T) {
    const P = {}
    ORDEN.forEach((col, i) => {
      const ids = Object.keys(plan).filter(id => Number(id.slice(3, 5)) === i + 1)
      col.forEach((k, j) => { P[ids.find(s => s.endsWith(k))] = [10 + i * 48, 126 + (j - (col.length - 1) / 2) * 31] })
    })
    if (Object.keys(P).length !== 59) throw Error('Faltan materias')
    const arco = (a, b) => { const [x, y] = P[a], [u, w] = P[b], c = (x + u) / 2; return `C${c} ${y} ${c} ${w} ${u} ${w}` }
    let d = ''
    for (const [id, req] of Object.entries(plan)) for (const r of req) d += `M${P[r].join(' ')}${arco(r, id)}`
    v.add(`<path d="${d}" stroke="${C.tenue}" stroke-opacity=".45" stroke-width="1.5" fill="none"/>`)
    for (const [x, y] of Object.values(P)) v.add(`<circle cx="${x}" cy="${y}" r="6" fill="${C.oscuro}" stroke="${C.tenue}" stroke-width="1.5"/>`)
    for (let s = 1; s <= 10; s++) v.ciclo(T, 4 + s * 3, 96, Object.entries(P).filter(([id]) => Number(id.slice(3, 5)) === s).map(([, [x, y]]) => `<circle cx="${x}" cy="${y}" r="6" fill="${C.verde}"/>`).join(''))
    let r = `M${P[RUTA[0]].join(' ')}`
    RUTA.slice(1).forEach((id, i) => { r += arco(RUTA[i], id) })
    v.css += `.rt{stroke-dasharray:100}@keyframes rt{0%,40%{stroke-dashoffset:100;opacity:1}64%,96%{stroke-dashoffset:0;opacity:1}98%{stroke-dashoffset:0;opacity:0}100%{stroke-dashoffset:100;opacity:0}}`
    v.mov += `.rt{animation:rt ${T}s linear infinite}`
    v.add(`<path class="rt" pathLength="100" d="${r}" stroke="${C.ambar}" stroke-width="5" fill="none"/>`)
    RUTA.forEach((id, i) => v.ciclo(T, +(40 + i * 2.6).toFixed(1), 96, `<circle cx="${P[id][0]}" cy="${P[id][1]}" r="9" fill="${C.ambar}" stroke="${C.fondo}" stroke-width="2"/>`))
  },
})

const rostro = m => tarjeta(m, {
  ruta: 'alan@github: ~/proyectos/rostro', nombre: 'Reconocimiento facial', resumen: 'Visión por computadora desde PowerShell', color: C.cielo, orden: 'abrir rostro', T: 9,
  desc: 'Un barrido recorre un rostro dibujado con puntos, marca cinco puntos de referencia y lo encuadra. Prototipo con PowerShell, Python y OpenCV.',
  registro: [
    [4, [['cámara  ', C.cielo], ['lista', C.texto]]],
    [36, [['YuNet   ', C.ambar], ['rostro localizado', C.texto]]],
    [56, [['SFace   ', C.ambar], ['compara en local', C.texto]]],
    [74, [['listo   ', C.verde], ['rostro reconocido', C.texto]]],
  ],
  dibujo(v, T) {
    const paso = 7, cx = 225, cy = 130
    const tono = (x, y) => {
      const u = (x - cx) / 78, w = (y - cy) / 108
      const cara = u * u + w * w * (w > 0 ? 1.05 : 1.2)
      const pelo = ((x - cx) / 92) ** 2 + ((y - cy + 26) / 100) ** 2
      const cuello = Math.abs(x - cx) < 36 && y > cy + 78, hombro = y > cy + 104 && Math.abs(x - cx) < 60 + (y - cy - 104) * 6
      const el = (a, b, rx, ry) => ((x - cx - a) / rx) ** 2 + ((y - cy - b) / ry) ** 2 < 1
      if (cara < 1) {
        if (w < -.52 + .16 * Math.sin(u * 3 + 1)) return .95
        if (el(-31, -10, 14, 8) || el(31, -10, 14, 8)) return Math.abs(Math.abs(x - cx) - 31) < 5 && Math.abs(y - cy + 10) < 5 ? .95 : 0
        if (el(-31, -30, 19, 6) || el(31, -30, 19, 6)) return .9
        if (el(0, 48, 27, 6)) return 0
        if (el(4, 20, 9, 7)) return .3
        return .62 - .25 * u - .12 * Math.abs(w)
      }
      if (pelo < 1 && y < cy + 8) return .95
      return cuello ? .34 : hombro ? .5 : 0
    }
    const oscuros = { a: '', b: '' }
    for (let y = 8; y < 262; y += paso) for (let x = 45; x < 410; x += paso) {
      const k = tono(x, y)
      if (k <= .02) continue
      const r = +(.8 + k * 2.6).toFixed(1)
      oscuros[k > .85 ? 'b' : 'a'] += `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`
    }
    v.add(`<path d="${oscuros.a}" fill="${C.cielo}"/><path d="${oscuros.b}" fill="#2f7fb0"/>`)
    v.css += `.br{opacity:0}@keyframes br{0%,4%{transform:translateY(0);opacity:0}5%{opacity:1}20%{transform:translateY(244px)}35%{transform:translateY(0);opacity:1}36%,100%{transform:translateY(0);opacity:0}}.mk{transform-box:fill-box;transform-origin:center}@keyframes mk{0%,35%{transform:scale(1.35)}41%,100%{transform:scale(1)}}`
    v.mov += `.br{animation:br ${T}s linear infinite}.mk{animation:mk ${T}s ease-out infinite}`
    v.add(`<g class="br">${rect(60, 4, 330, 3, C.verde)}${rect(60, 7, 330, 22, C.verde, 'opacity=".12"')}</g>`)
    const X = 118, Y = 8, W = 214, H = 240, q = 34
    v.ciclo(T, 35, 96, `<path class="mk" d="M${X} ${Y + q}V${Y}h${q}M${X + W - q} ${Y}h${q}v${q}M${X + W} ${Y + H - q}v${q}h-${q}M${X + q} ${Y + H}h-${q}v-${q}" stroke="${C.verde}" stroke-width="5" fill="none"/>`)
    ;[[-31, -10], [31, -10], [2, 20], [-25, 48], [25, 48]].forEach(([a, b], i) => v.ciclo(T, 42 + i * 2.5, 96, `<path d="M${cx + a - 9} ${cy + b}h18M${cx + a} ${cy + b - 9}v18" stroke="${C.ambar}" stroke-width="3.5"/>`))
  },
})

const raiz = path.join(__dirname, '..')
fs.mkdirSync(path.join(raiz, 'movil'), { recursive: true })
for (const [n, f] of Object.entries({ portada, malla, calabozo, rostro })) {
  fs.writeFileSync(path.join(raiz, n + '.svg'), f(false))
  fs.writeFileSync(path.join(raiz, 'movil', n + '.svg'), f(true))
}
