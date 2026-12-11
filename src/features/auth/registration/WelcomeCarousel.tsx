import { useEffect, useRef, useState, type TouchEvent } from 'react'
import { getNextSlideIndex } from './carousel-model'
import { welcomeSlides } from './welcome-slides'
import './WelcomeCarousel.css'

const AUTOPLAY_DELAY = 3000

export function WelcomeCarousel() {
  const [activeIndex, setActiveIndex] = useState(0)
  const touchStartX = useRef<number | null>(null)
  const slide = welcomeSlides[activeIndex]

  useEffect(() => {
    if (welcomeSlides.length < 2) return

    const timeoutId = window.setTimeout(() => {
      setActiveIndex((current) => getNextSlideIndex(current, welcomeSlides.length))
    }, AUTOPLAY_DELAY)

    return () => window.clearTimeout(timeoutId)
  }, [activeIndex])

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const startX = touchStartX.current
    const endX = event.changedTouches[0]?.clientX
    touchStartX.current = null

    if (startX === null || endX === undefined || Math.abs(endX - startX) < 48) return

    setActiveIndex((current) => (
      endX < startX
        ? getNextSlideIndex(current, welcomeSlides.length)
        : (current - 1 + welcomeSlides.length) % welcomeSlides.length
    ))
  }

  if (welcomeSlides.length === 0) {
    return <section className="welcome-carousel" aria-label="Deylo"><h1 className="brand-title" id="brand-title">Deylo</h1></section>
  }

  return (
    <section className="welcome-carousel" aria-labelledby="brand-title" aria-roledescription="карусель">
      <div
        className="welcome-carousel__slide"
        key={slide.id}
        role="group"
        aria-roledescription="слайд"
        aria-label={`${activeIndex + 1} из ${welcomeSlides.length}`}
        aria-live="off"
        onTouchStart={(event) => {
          touchStartX.current = event.changedTouches[0]?.clientX ?? null
        }}
        onTouchEnd={handleTouchEnd}
      >
        <div className="welcome-carousel__image-wrap">
          <img
            className="welcome-carousel__image"
            src={slide.image}
            alt={slide.imageAlt}
            draggable={false}
          />
        </div>
        <h1 className="brand-title" id="brand-title">Deylo</h1>
        <p className="brand-tagline">{slide.text}</p>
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
