import { Flower2, Leaf, Snowflake, Sun } from 'lucide-react'
import { SEASONS, setSeason, useSeason } from '../seasons.js'

const SEASON_ICONS = { spring: Flower2, summer: Sun, autumn: Leaf, winter: Snowflake }

/** Chooses the season for the whole app, from the garden or the sign-in screen. */
export default function SeasonPicker() {
  const season = useSeason()
  return (
    <fieldset className="g3d-seasons">
      <legend>Season</legend>
      {SEASONS.map((name) => {
        const Icon = SEASON_ICONS[name]
        const label = name[0].toUpperCase() + name.slice(1)
        return (
          <label key={name} title={label}>
            <input type="radio" name="garden-season" value={name} checked={season === name} onChange={() => setSeason(name)} />
            <Icon size={17} aria-hidden /> <span>{label}</span>
          </label>
        )
      })}
    </fieldset>
  )
}
