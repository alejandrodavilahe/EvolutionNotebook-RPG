import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import es from './textos/es.json'
import en from './textos/en.json'
import { fit } from './scale'
import { attachNavigation, type InputMode } from './nav'

// PRUEBA DE HERRAMIENTA (corte 1). Lo que pasa al pulsar un boton es de utileria:
// las reglas reales del juego llegan en el corte 2, portadas de core/*.py con pruebas.

type Lang = 'es' | 'en'
// Los textos van por secciones (contrato del corte 2, seccion 9). Esta pantalla solo usa `ui`.
type TextKey = keyof typeof es.ui
const TEXTOS: Record<Lang, Record<TextKey, string>> = { es: es.ui, en: en.ui }
const ACHIEVEMENT = 'ACH_WIN_ONE_GAME' // logro de Spacewar (AppID 480, el de pruebas de Steam)

function Bar({ label, value, kind }: { label: string; value: number; kind: string }) {
  return (
    <div className="bar">
      <div className="bar-label">{label}: {value}/100</div>
      <div className="bar-track"><div className={`bar-fill ${kind}`} style={{ width: `${value}%` }} /></div>
    </div>
  )
}

export function App() {
  const stageRef = useRef<HTMLDivElement>(null)
  const [layout, setLayout] = useState(() => fit(window.innerWidth, window.innerHeight))
  const [lang, setLang] = useState<Lang>('es')
  const [mode, setMode] = useState<InputMode>('keyboard')
  const [msg, setMsg] = useState<TextKey>('msgInicio')
  const [day, setDay] = useState(1)
  const [stats, setStats] = useState({ vida: 100, hambre: 100, sed: 100, energia: 100 })
  const [fibra, setFibra] = useState(0)
  // se guarda la CLAVE del texto, no el texto: asi la linea cambia de idioma con el resto de la hoja
  const [steamLine, setSteamLine] = useState<{ keys: TextKey[]; name: string } | null>(null)

  const t = (key: TextKey, vars: Record<string, string | number> = {}) =>
    TEXTOS[lang][key].replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''))

  useLayoutEffect(() => {
    const onResize = () => setLayout(fit(window.innerWidth, window.innerHeight))
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    const stage = stageRef.current!
    stage.querySelector<HTMLElement>('[data-nav="buscar"]')?.focus()
    const detach = attachNavigation(stage, setMode)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'F11' && !e.repeat) {
        e.preventDefault()
        void window.shell.toggleFullscreen()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      detach()
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  const buscar = () => {
    setDay((d) => d + 1)
    setStats((s) => ({ ...s, hambre: Math.max(0, s.hambre - 5), sed: Math.max(0, s.sed - 5), energia: Math.max(0, s.energia - 25) }))
    setFibra((f) => f + 2)
    setMsg('msgBuscar')
  }
  const descansar = () => {
    setDay((d) => d + 1)
    setStats((s) => ({ ...s, hambre: Math.max(0, s.hambre - 8), sed: Math.max(0, s.sed - 8), energia: Math.min(100, s.energia + 30) }))
    setMsg('msgDescansar')
  }
  const pendiente = () => setMsg('msgPendiente')

  const probarLogro = async () => {
    const status = await window.steam.status()
    if (!status.available) {
      setSteamLine({ keys: ['steamNo'], name: '' })
      return
    }
    const res = await window.steam.unlock(ACHIEVEMENT)
    setSteamLine({ keys: ['steamSi', res.ok ? 'logroOk' : 'logroFallo'], name: status.name ?? '' })
  }

  return (
    <div
      id="stage"
      ref={stageRef}
      data-input={mode}
      style={{ left: layout.left, top: layout.top, transform: `scale(${layout.scale})` }}
    >
      <div className="spine" />
      <div className="paper">
        <header className="head">
          <div className="hour">{t('hora')}</div>
          <h1>{t('titulo')}</h1>
          <p>{t('generacion')}</p>
          <p>{t('zona')}</p>
          <p id="dias">{t('dias', { n: day })}</p>
        </header>

        <aside className="note">{t('nota')}</aside>

        <section className="side">
          <div className="portrait">{t('retrato')}</div>
          <Bar label={t('vida')} value={stats.vida} kind="hp" />
          <Bar label={t('hambre')} value={stats.hambre} kind="hunger" />
          <Bar label={t('sed')} value={stats.sed} kind="thirst" />
          <Bar label={t('energia')} value={stats.energia} kind="energy" />
          <div className="inventory">
            <h2>{t('inventario')}</h2>
            <p>{fibra > 0 ? `${t('fibra')} x${fibra}` : t('vacio')}</p>
          </div>
        </section>

        <section className="main">
          <p id="mensaje" key={`${msg}-${day}`} className="message">{t(msg)}</p>
          <div className="actions">
            <button data-nav="buscar" onClick={buscar}>{t('buscar')}</button>
            <button data-nav="descansar" onClick={descansar}>{t('descansar')}</button>
            <button data-nav="crafteo" onClick={pendiente}>{t('crafteo')}</button>
            <button data-nav="equipo" onClick={pendiente}>{t('equipo')}</button>
            <button data-nav="campamento" onClick={pendiente}>{t('campamento')}</button>
            <button data-nav="panteon" onClick={pendiente}>{t('panteon')}</button>
          </div>
          <div className="system">
            <button data-nav="idioma" onClick={() => setLang(lang === 'es' ? 'en' : 'es')}>{t('idioma')}</button>
            <button data-nav="pantalla" onClick={() => void window.shell.toggleFullscreen()}>{t('pantalla')}</button>
            <button data-nav="logro" onClick={() => void probarLogro()}>{t('logro')}</button>
          </div>
          <p id="steam-estado" className="status">{steamLine ? steamLine.keys.map((k) => t(k, { name: steamLine.name })).join('. ') : ''}</p>
        </section>

        <footer id="ayuda" className="help">{t(mode === 'gamepad' ? 'ayudaMando' : 'ayudaTeclado')}</footer>
      </div>
    </div>
  )
}
