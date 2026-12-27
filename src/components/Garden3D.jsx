import { useEffect, useRef, useState } from 'react'
import { Droplet, Flower2, Leaf, Maximize, Minus, Plus, Snowflake, Sun } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { flowerOf, thirstOf, waterLabel } from '../beds.js'
import { createGarden } from '../garden3d.js'
import { SEASONS, setSeason, useSeason } from '../seasons.js'
import { useDarkMode } from '../theme.js'
import PlantList from './PlantList.jsx'

const SEASON_ICONS = { spring: Flower2, summer: Sun, autumn: Leaf, winter: Snowflake }

const stageOf = (t) => Math.min(5, Math.max(1, Math.round(t.confidence) || 1))

/** The garden to orbit. Clicking a plant opens its tempo; clicking a sign moves to that bed. */
export default function Garden3D({ beds, onOpen, emptyText = '', paused = false }) {
  const { dark } = useDarkMode()
  const season = useSeason()
  const location = useLocation()
  const hostRef = useRef(null)
  const gardenRef = useRef(null)
  const openRef = useRef(onOpen)
  openRef.current = onOpen
  const [failed, setFailed] = useState(false)

  // The scene is rebuilt only when something it draws has changed.
  const drawn = JSON.stringify(beds.map((bed) => ({
    key: bed.key,
    name: bed.name,
    tempos: bed.tempos.map((t) => ({
      id: t.id, name: t.name, stage: stageOf(t), thirst: thirstOf(t), when: waterLabel(t), kind: flowerOf(bed, t),
    })),
  })))

  useEffect(() => {
    try {
      gardenRef.current = createGarden(hostRef.current, { onPick: (id) => openRef.current(id) })
    } catch (err) {
      console.warn('3D garden unavailable', err)
      setFailed(true)
      return undefined
    }
    return () => {
      gardenRef.current.dispose()
      gardenRef.current = null
    }
  }, [])

  useEffect(() => { gardenRef.current?.update(JSON.parse(drawn), dark, season) }, [drawn, dark, season])

  // Nothing to animate behind a popup.
  const covered = paused || location.pathname.startsWith('/tempos/') || location.pathname.startsWith('/review')
  useEffect(() => { gardenRef.current?.setPaused(covered) }, [covered])

  if (failed) {
    return <PlantList beds={beds} onOpen={onOpen} note="This browser could not start 3D graphics, so your tempos are listed here." />
  }

  return (
    <div className="g3d" data-tour="map">
      <div className="g3d-host" ref={hostRef} />
      {emptyText && <p className="g3d-empty">{emptyText}</p>}
      {/* The canvas cannot take focus per plant, so the keyboard and screen readers use this list. */}
      <ul className="g3d-keys" aria-label="Plants">
        {beds.flatMap((bed) => bed.tempos.map((t) => (
          <li key={t.id}>
            <button
              type="button"
              onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) gardenRef.current?.visit(t.id) }}
              onBlur={() => gardenRef.current?.mark(null)}
              onClick={() => onOpen(t.id)}
            >
              {t.name}, {bed.name}. {waterLabel(t)}
            </button>
          </li>
        )))}
      </ul>
      <fieldset className="g3d-seasons">
        <legend>Season</legend>
        {SEASONS.map((name) => {
          const Icon = SEASON_ICONS[name]
          return (
            <label key={name} title={name[0].toUpperCase() + name.slice(1)}>
              <input type="radio" name="garden-season" value={name} checked={season === name} onChange={() => setSeason(name)} />
              <Icon size={17} aria-hidden /> <span>{name[0].toUpperCase() + name.slice(1)}</span>
            </label>
          )
        })}
      </fieldset>
      <div className="g3d-zoom" role="group" aria-label="Zoom">
        <button type="button" aria-label="Zoom in" title="Zoom in" onClick={() => gardenRef.current?.zoom(0.6)}><Plus size={18} aria-hidden /></button>
        <button type="button" aria-label="Zoom out" title="Zoom out" onClick={() => gardenRef.current?.zoom(1.6)}><Minus size={18} aria-hidden /></button>
      </div>
      <nav className="g3d-beds" aria-label="Beds">
        <button type="button" onClick={() => gardenRef.current?.overview()}>
          <Maximize size={15} aria-hidden /> Whole garden
        </button>
        {beds.map((bed) => (
          <button key={bed.key} type="button" onClick={() => gardenRef.current?.focusBed(bed.key)}>
            {bed.name}{bed.due > 0 && <span className="g3d-due" title={`${bed.due} thirsty`}><Droplet size={12} aria-hidden />{bed.due}</span>}
          </button>
        ))}
      </nav>
    </div>
  )
}
