import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Volume2 } from 'lucide-react'
import { normalizeTag } from '../tagSuggest.js'

// MVP: fixed tags. "vocabolary" is accepted too, since tags are typed by hand.
const ENGLISH = 'english'
const VOCABULARY = ['vocabulary', 'vocabolary']

const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window

// 1 is normal speed.
const MIN_RATE = 0.4
const MAX_RATE = 1.5
const DEFAULT_RATE = 1
const RATE_KEY = 'mitdo-speak-rate'
const listeners = new Set()
let rate = DEFAULT_RATE
try {
  const saved = Number(localStorage.getItem(RATE_KEY))
  if (saved >= MIN_RATE && saved <= MAX_RATE) rate = saved
} catch { /* storage is blocked: keep the default */ }

function setRate(next) {
  rate = next
  try { localStorage.setItem(RATE_KEY, String(next)) } catch { /* kept until reload */ }
  listeners.forEach((fn) => fn())
}

// Shared, because a tempo can be open on top of the review.
function useRate() {
  return useSyncExternalStore((fn) => {
    listeners.add(fn)
    return () => listeners.delete(fn)
  }, () => rate)
}

function isEnglishWord(tags) {
  const names = (tags || []).map(normalizeTag)
  return names.includes(ENGLISH) && VOCABULARY.some((tag) => names.includes(tag))
}

/**
 * Says the tempo's name, or one of its examples, aloud. Shown only on tempos tagged english + vocabulary.
 * Examples go without the slider: they follow the speed set beside the name.
 */
export default function SpeakButton({ text, tags, label, slider = true }) {
  const word = (text || '').trim()
  const show = canSpeak && Boolean(word) && isEnglishWord(tags)
  const [speaking, setSpeaking] = useState(false)
  const speed = useRate()
  const byPointer = useRef(false)
  const sliderRef = useRef(null)
  const sayingRef = useRef(null)

  // Leaving the text, or removing its tags, stops its voice, but not that of another button.
  useEffect(() => {
    if (!show) return undefined
    return () => {
      if (!sayingRef.current) return
      sayingRef.current = null
      window.speechSynthesis.cancel()
      setSpeaking(false)
    }
  }, [show, word])

  const speak = (at) => {
    const u = new SpeechSynthesisUtterance(word)
    u.lang = 'en-US' // en-GB for British
    u.rate = at
    const stopped = () => {
      if (sayingRef.current !== u) return // a newer click is already speaking
      sayingRef.current = null
      setSpeaking(false)
    }
    u.onstart = () => { if (sayingRef.current === u) setSpeaking(true) }
    u.onend = stopped
    u.onerror = stopped
    window.speechSynthesis.cancel()
    sayingRef.current = u
    window.speechSynthesis.speak(u)
  }

  // Say the word once the slider is let go. React's onChange fires all through the drag.
  const speakRef = useRef(speak)
  speakRef.current = speak
  useEffect(() => {
    const input = sliderRef.current
    if (!input) return undefined
    const onSet = () => speakRef.current(Number(input.value))
    input.addEventListener('change', onSet)
    return () => input.removeEventListener('change', onSet)
  }, [show, slider])

  if (!show) return null

  return (
    <span
      className="speak-set"
      onPointerDown={() => { byPointer.current = true }}
      onKeyDown={() => { byPointer.current = false }}
      onClick={(e) => {
        // The review card turns over on click.
        e.stopPropagation()
        // After a click or tap, give the keyboard back to the review's 1–5 and Space.
        if (byPointer.current) document.activeElement?.blur()
      }}
    >
      <button
        type="button"
        className={`speak ${speaking ? 'on' : ''}`}
        aria-label={label || `Listen to “${word}”`}
        title="Listen"
        onClick={() => speak(speed)}
      >
        <Volume2 size={20} aria-hidden />
      </button>
      {slider && (
        <>
          <input
            ref={sliderRef}
            className="speak-rate"
            type="range"
            min={MIN_RATE}
            max={MAX_RATE}
            step={0.1}
            value={speed}
            aria-label="Speaking speed"
            aria-valuetext={`${speed}×`}
            title="Speaking speed"
            onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
            onChange={(e) => setRate(Number(e.target.value))}
          />
          <span className="speak-speed" aria-hidden>{speed}×</span>
        </>
      )}
    </span>
  )
}
