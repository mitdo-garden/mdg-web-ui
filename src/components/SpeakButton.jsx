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

/** Says the tempo's name aloud. Shown only on tempos tagged english + vocabulary. */
export default function SpeakButton({ name, tags }) {
  const word = (name || '').trim()
  const show = canSpeak && Boolean(word) && isEnglishWord(tags)
  const [speaking, setSpeaking] = useState(false)
  const speed = useRate()
  const byPointer = useRef(false)
  const sliderRef = useRef(null)

  // Leaving the word, or removing its tags, stops the voice.
  useEffect(() => {
    if (!show) return undefined
    return () => {
      window.speechSynthesis.cancel()
      setSpeaking(false)
    }
  }, [show, word])

  const speak = (at) => {
    const u = new SpeechSynthesisUtterance(word)
    u.lang = 'en-US' // en-GB for British
    u.rate = at
    u.onstart = () => setSpeaking(true)
    u.onend = () => setSpeaking(false)
    u.onerror = () => setSpeaking(false)
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(u)
  }

  // Say the word once the slider is let go. React's onChange fires all through the drag.
  const speakRef = useRef(speak)
  speakRef.current = speak
  useEffect(() => {
    const slider = sliderRef.current
    if (!slider) return undefined
    const onSet = () => speakRef.current(Number(slider.value))
    slider.addEventListener('change', onSet)
    return () => slider.removeEventListener('change', onSet)
  }, [show])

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
        aria-label={`Listen to “${word}”`}
        title="Listen"
        onClick={() => speak(speed)}
      >
        <Volume2 size={20} aria-hidden />
      </button>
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
    </span>
  )
}
