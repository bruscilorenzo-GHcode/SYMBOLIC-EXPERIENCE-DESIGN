import { SystemBar } from '../system/SystemBar'
import { useStudioStore } from '../state/store'
import './playground.css'

const PLAYGROUND_ORIGIN = 'https://context-workshop.vercel.app'

/**
 * Playground — the Context Workshop (CW-PHY) embedded as a SED playground.
 * The app itself runs locally in the browser: deterministic, no model call,
 * nothing sent anywhere. The language is passed in the query string so the
 * iframe follows the SED IT/EN toggle.
 */
export function PlaygroundView() {
  const lang = useStudioStore((s) => s.lang)
  const setAppView = useStudioStore((s) => s.setAppView)
  const t = (it: string, en: string): string => (lang === 'it' ? it : en)
  const src = `${PLAYGROUND_ORIGIN}/?lang=${lang}`

  return (
    <div className="pg-shell">
      <SystemBar place="playground" />
      <div className="pg-bar">
        <div className="pg-bar-copy">
          <span className="pg-eyebrow">{t('Playground · Symbolic Architecture', 'Playground · Symbolic Architecture')}</span>
          <h1>Context Workshop · CW-PHY</h1>
          <p>
            {t(
              'Il vestibolo di Grzegorz Wilk: quattro porte, tre file, Note come architettura simbolica. Tutto resta nel tuo browser.',
              'Grzegorz Wilk’s vestibule: four doors, three files, Notes as symbolic architecture. Everything stays in your browser.',
            )}
          </p>
        </div>
        <div className="pg-bar-actions">
          <button type="button" className="pg-btn" onClick={() => setAppView('site')}>
            {t('← Torna al sito SED', '← Back to SED site')}
          </button>
          <a className="pg-btn pg-btn--accent" href={src} target="_blank" rel="noreferrer">
            {t('Apri in una nuova scheda', 'Open in a new tab')} ↗
          </a>
        </div>
      </div>
      <iframe
        className="pg-frame"
        src={src}
        title="Context Workshop playground"
        allow="clipboard-write"
      />
    </div>
  )
}
