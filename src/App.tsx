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
            <span>задачи <span className="tagline-star">✳</span> расписание <span className="tagline-star">✳</span> домашние задание</span>
            <span>connected with your diary</span>
          </p>
        </div>
      </section>

      <section className="welcome-panel" aria-labelledby="welcome-title">
        <div className="welcome-panel__content">
          <h2 id="welcome-title">Добро пожаловать</h2>
          <p className="welcome-subtitle">твой утренний помощник</p>

          <div className="welcome-actions">
            <button
              className="welcome-button welcome-button--primary"
              type="button"
              onClick={triggerLightImpact}
            >
              Войти с помощью почты
            </button>
            <button
              className="welcome-button welcome-button--secondary"
              type="button"
              onClick={triggerLightImpact}
            >
              Войти с помощью телефона
            </button>
          </div>
        </div>
      </section>
    </main>
  )
}

export default App
