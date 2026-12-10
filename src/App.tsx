import './App.css'
import { triggerLightImpact } from './shared/telegram/haptics'
import logo from './assets/images/deylo-logo.png'

function App() {
  return (
    <main className="welcome-screen">
      <div className="welcome-screen__atmosphere" aria-hidden="true">
        <span className="atmosphere-orb atmosphere-orb--blue" />
        <span className="atmosphere-orb atmosphere-orb--violet" />
        <span className="atmosphere-orb atmosphere-orb--mist" />
      </div>

      <section className="welcome-hero" aria-labelledby="brand-title">
        <div className="welcome-hero__content">
          {/* Replace this visual slot with the Deylo logo asset when it is added. */}
          <div className="brand-mark-wrap" aria-hidden="true">
            <img
                className="brand-mark"
                src={logo}
                alt="Deylo"
            />
          </div>
          <h1 className="brand-title" id="brand-title">Deylo</h1>
          <p className="brand-tagline">
            <span>task <span className="tagline-star">✳</span> schedule <span className="tagline-star">✳</span> home work</span>
            <span>connected with your diary</span>
          </p>
        </div>
      </section>

      <section className="welcome-panel" aria-labelledby="welcome-title">
        <div className="welcome-panel__content">
          <h2 id="welcome-title">Welcome</h2>
          <p className="welcome-subtitle">your morning assistant</p>

          <div className="welcome-actions">
            <button
              className="welcome-button welcome-button--primary"
              type="button"
              onClick={triggerLightImpact}
            >
              continue with mail or email
            </button>
            <button
              className="welcome-button welcome-button--secondary"
              type="button"
              onClick={triggerLightImpact}
            >
              continue with Phone Number
            </button>
          </div>
        </div>
      </section>
    </main>
  )
}

export default App
