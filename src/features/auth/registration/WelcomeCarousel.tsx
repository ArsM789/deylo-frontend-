import { useEffect, useRef, useState } from 'react'
import { getNextSlideIndex, getPreviousSlideIndex } from './carousel-model'
import { welcomeSlides } from './welcome-slides'
import './WelcomeCarousel.css'

const AUTOPLAY_DELAY = 6500

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function WelcomeCarousel() {
  const [activeIndex, setActiveIndex] = useState(0)
  const touchStartX = useRef<number | null>(null)
  const [isPlaying, setIsPlaying] = useState(() => !prefersReducedMotion())
  const [isHovered, setIsHovered] = useState(false)
  const [isFocused, setIsFocused] = useState(false)
  const [isPageVisible, setIsPageVisible] = useState(() => document.visibilityState === 'visible')
  const slide = welcomeSlides[activeIndex]
  const canRotate = isPlaying && !isHovered && !isFocused && isPageVisible

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handleMotionPreference = (event: MediaQueryListEvent) => {
      if (event.matches) setIsPlaying(false)
    }
    mediaQuery.addEventListener('change', handleMotionPreference)
    return () => mediaQuery.removeEventListener('change', handleMotionPreference)
  }, [])

  useEffect(() => {
    const handleVisibilityChange = () => setIsPageVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [])

  useEffect(() => {
    if (!canRotate || welcomeSlides.length < 2) return
    const timeoutId = window.setTimeout(() => {
      setActiveIndex((current) => getNextSlideIndex(current, welcomeSlides.length))
    }, AUTOPLAY_DELAY)
    return () => window.clearTimeout(timeoutId)
  }, [activeIndex, canRotate])

  const showPrevious = () => {
    setIsPlaying(false)
    setActiveIndex((current) => getPreviousSlideIndex(current, welcomeSlides.length))
  }

  const showNext = () => {
    setIsPlaying(false)
    setActiveIndex((current) => getNextSlideIndex(current, welcomeSlides.length))
  }

  const selectSlide = (index: number) => {
    setIsPlaying(false)
    setActiveIndex(index)
  }

  return (
    <section
      className="welcome-carousel"
      aria-labelledby="brand-title"
      aria-roledescription="карусель"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocusCapture={(event) => {
        if (!(event.target as HTMLElement).hasAttribute('data-carousel-toggle')) setIsFocused(true)
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsFocused(false)
      }}
    >
      <div
        className="welcome-carousel__slide"
        key={slide.id}
        role="group"
        aria-roledescription="слайд"
        aria-label={`${activeIndex + 1} из ${welcomeSlides.length}`}
        aria-live={canRotate ? 'off' : 'polite'}
        onTouchStart={(event) => { touchStartX.current = event.changedTouches[0]?.clientX ?? null }}
        onTouchEnd={(event) => {
          const startX = touchStartX.current
          const endX = event.changedTouches[0]?.clientX
          touchStartX.current = null
          if (startX === null || endX === undefined || Math.abs(endX - startX) < 48) return
          setIsPlaying(false)
          setActiveIndex((current) => endX < startX
            ? getNextSlideIndex(current, welcomeSlides.length)
            : getPreviousSlideIndex(current, welcomeSlides.length))
        }}
      >
        <div className="welcome-carousel__image-wrap">
          <img className="welcome-carousel__image" src={slide.image} alt={slide.imageAlt} />
        </div>
        <h1 className="brand-title" id="brand-title">Deylo</h1>
        <p className="brand-tagline">{slide.text}</p>
      </div>

      <div className="welcome-carousel__controls">
        <button className="welcome-carousel__arrow" type="button" aria-label="Предыдущий слайд" onClick={showPrevious}>
          <span aria-hidden="true">‹</span>
        </button>
        <div className="welcome-carousel__pagination" aria-label="Выбрать слайд">
          {welcomeSlides.map((item, index) => (
            <button
              className={`welcome-carousel__dot${index === activeIndex ? ' is-active' : ''}`}
              key={item.id}
              type="button"
              aria-label={`Показать слайд ${index + 1}`}
              aria-current={index === activeIndex ? 'true' : undefined}
              onClick={() => selectSlide(index)}
            />
          ))}
        </div>
        <button className="welcome-carousel__arrow" type="button" aria-label="Следующий слайд" onClick={showNext}>
          <span aria-hidden="true">›</span>
        </button>
        <button
          className="welcome-carousel__toggle"
          type="button"
          data-carousel-toggle
          aria-label={isPlaying ? 'Остановить автоматическую смену слайдов' : 'Включить автоматическую смену слайдов'}
          disabled={prefersReducedMotion()}
          onClick={() => {
            if (!prefersReducedMotion()) setIsPlaying((playing) => !playing)
          }}
        >
          <span aria-hidden="true">{isPlaying ? 'Ⅱ' : '▶'}</span>
        </button>
      </div>
    </section>
  )
}
