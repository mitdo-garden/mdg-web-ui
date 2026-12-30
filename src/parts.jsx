/**
 * Extra components a customization can switch on. Add one here and it appears on the Tempo customize page.
 * slot `name` sits beside the tempo's name, slot `example` on each example.
 */
import SpeakButton from './components/SpeakButton.jsx'

export const PARTS = [
  {
    id: 'speak-word',
    slot: 'name',
    label: 'Say the word',
    about: 'A sound button and a speed slider beside the name, in an English voice.',
    render: ({ text }) => <SpeakButton text={text} />,
  },
  {
    id: 'speak-examples',
    slot: 'example',
    label: 'Say the examples',
    about: 'A sound button on each example. It follows the speed of the word.',
    // Without the word's slider, the examples need their own.
    render: ({ text, index, custom }) => (
      <SpeakButton text={text} label={`Listen to example ${index + 1}`} slider={!custom.parts.includes('speak-word')} />
    ),
  },
]

export const hasParts = (custom, slot) => PARTS.some((part) => part.slot === slot && custom.parts.includes(part.id))

export default function PartSlot({ slot, custom, text, index }) {
  return PARTS.filter((part) => part.slot === slot && custom.parts.includes(part.id))
    .map((part) => <part.render key={part.id} text={text} index={index} custom={custom} />)
}
