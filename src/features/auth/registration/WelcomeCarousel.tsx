import { useEffect, useRef, useState, type TouchEvent } from 'react'
import { getNextSlideIndex, getPreviousSlideIndex } from './carousel-model'
import { welcomeSlides } from './welcome-slides'
import './WelcomeCarousel.css'

const AUTOPLAY_DELAY = 3600
const SWIPE_THRESHOLD = 48

export function WelcomeCarousel() {
  const [activeIndex, setActiveIndex] = useState(0)
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const touchStartX = useRef<number | null>(null)
  const slide = welcomeSlides[activeIndex]

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updatePreference = () => setReducedMotion(mediaQuery.matches)

    updatePreference()
    mediaQuery.addEventListener('change', updatePreference)

    return () => mediaQuery.removeEventListener('change', updatePreference)
  }, [])

  useEffect(() => {
    if (reducedMotion || welcomeSlides.length < 2) return

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setActiveIndex((current) => getNextSlideIndex(current, welcomeSlides.length))
      }
    }, AUTOPLAY_DELAY)

    return () => window.clearInterval(intervalId)
  }, [reducedMotion])

  const handleTouchEnd = (event: TouchEvent<HTMLElement>) => {
    const startX = touchStartX.current
    const endX = event.changedTouches[0]?.clientX
    touchStartX.current = null

    if (startX === null || endX === undefined || Math.abs(endX - startX) < SWIPE_THRESHOLD) return

    setActiveIndex((current) => (
      endX < startX
        ? getNextSlideIndex(current, welcomeSlides.length)
        : getPreviousSlideIndex(current, welcomeSlides.length)
    ))
  }

  if (!slide) {
    return (
      <section className="welcome-carousel" aria-label="Deylo">
        <h1 className="brand-title brand-title__lockup" id="brand-title"><span>Deylo</span><span className="beta-badge beta-badge--hero">BETA</span></h1>
      </section>
    )
  }

  const textParts = slide.text.split(/(\s+)/)
  return (
    <section
      className="welcome-carousel"
      aria-labelledby="brand-title"
      aria-roledescription="карусель"
      onTouchStart={(event) => {
        touchStartX.current = event.changedTouches[0]?.clientX ?? null
      }}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={() => {
        touchStartX.current = null
      }}
    >
      <div
        className="welcome-carousel__slide"
        key={slide.id}
        role="group"
        aria-roledescription="слайд"
        aria-label={`${activeIndex + 1} из ${welcomeSlides.length}`}
      >
        <div className="welcome-carousel__image-wrap">
          <img
            className="welcome-carousel__image"
            src={slide.image}
            alt={slide.imageAlt}
            draggable={false}
            decoding="async"
          />
        </div>

        <h1 className="brand-title brand-title__lockup" id="brand-title"><span>Deylo</span><span className="beta-badge beta-badge--hero">BETA</span></h1>

        <p className="brand-tagline" aria-label={slide.text}>
          <span className="brand-tagline__words" aria-hidden="true">
            {textParts.map((part, index) => {
              if (/^\s+$/.test(part)) {
                return part
              }

              const delay = 120 + index * 35

              return (
                <span
                  className="brand-tagline__word"
                  key={index}
                  style={{ animationDelay: `${delay}ms` }}
                >
                  {part}
                </span>
              )
            })}
          </span>
        </p>
      </div>

      <div className="welcome-carousel__pagination" aria-hidden="true">
        {welcomeSlides.map((item, index) => (
          <span
            className={`welcome-carousel__indicator${index === activeIndex ? ' is-active' : ''}`}
            key={item.id}
          />
        ))}
      </div>
    </section>
  )
}
