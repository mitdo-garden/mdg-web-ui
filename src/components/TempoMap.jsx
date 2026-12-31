import { Suspense, lazy, useMemo, useState } from 'react'
import { Footprints, Plus } from 'lucide-react'
import { useStore } from '../store.jsx'
import { flowerOf, groupBeds, shareKinds } from '../beds.js'
import CreateTempoDialog from './CreateTempoDialog.jsx'
import GardenWalk from './GardenWalk.jsx'
import PlantList from './PlantList.jsx'

// three.js is large, so it loads after the rest of the app.
const Garden3D = lazy(() => import('./Garden3D.jsx').catch((err) => {
  console.warn('3D garden did not load', err)
  return {
    default: ({ beds, onOpen }) => (
      <PlantList beds={beds} onOpen={onOpen} note="The 3D garden did not load. Check your connection and reload the page. Your tempos are listed here meanwhile." />
    ),
  }
}))

function GardenTitle({ beds, total, dueCount, owner, filtered }) {
  const topics = beds.filter((b) => b.tag).length
  return (
    <>
      <h1>{owner ? `${owner}’s garden` : 'Your garden'}</h1>
      <p>
        <b>{total}</b> {total === 1 ? 'tempo' : 'tempos'}{filtered ? ' in this view' : ' growing'}
        {topics > 0 && <>, <b>{topics}</b> {topics === 1 ? 'topic bed' : 'topic beds'}</>}
        {total > 0 && (dueCount > 0 ? <>, <b>{dueCount}</b> thirsty</> : ', all watered')}
      </p>
    </>
  )
}

export default function TempoMap({
  nodes, onOpen, onCreate, filters = null, review = null, loadMore = null, creating = false, onCloseCreate,
  total = 0, dueCount = 0, filtered = false,
}) {
  const { state } = useStore()
  const beds = useMemo(() => {
    const list = groupBeds(nodes || [])
    if (!filtered && !state.mapMeta?.filtered) shareKinds(list)
    return list
  }, [nodes, filtered, state.mapMeta?.filtered])
  const [walk, setWalk] = useState(null)
  const empty = !nodes?.length

  const startWalk = () => {
    setWalk(beds.flatMap((bed) => bed.tempos.map((t) => ({ id: t.id, bed: bed.name, kind: flowerOf(bed, t) }))))
  }

  return (
    <div className="garden">
      <div className="garden-bar">
        <div className="map-toolbar-filters">{filters}</div>
        <div className="garden-actions">
          <button type="button" disabled={empty} onClick={startWalk}>
            <Footprints size={16} aria-hidden /> Walk
          </button>
          {review}
          <button type="button" className="primary" data-tour="create" onClick={onCreate}>
            <Plus size={16} aria-hidden /> Plant a tempo
          </button>
        </div>
      </div>

      <div className="g3d-title">
        <GardenTitle beds={beds} total={total} dueCount={dueCount} filtered={filtered} owner={state.user?.name?.split(' ')[0]} />
        {loadMore && (
          <div className="g3d-more">
            <span>{nodes.length} of {total} shown</span>
            <button type="button" disabled={loadMore.busy} onClick={loadMore.onClick}>{loadMore.label}</button>
          </div>
        )}
      </div>

      <Suspense fallback={<div className="g3d"><p className="g3d-empty" role="status">Growing your garden…</p></div>}>
        <Garden3D
          beds={beds}
          onOpen={onOpen}
          paused={creating || Boolean(walk)}
          emptyText={empty ? (filtered ? 'Nothing grows here. Loosen the search or the tags.' : 'Bare soil. Plant the first thing you want to remember.') : ''}
        />
      </Suspense>

      {creating && <CreateTempoDialog onClose={onCloseCreate} />}
      {walk && (
        <GardenWalk
          stops={walk}
          onClose={() => setWalk(null)}
          onOpen={(id) => { setWalk(null); onOpen(id) }}
        />
      )}
    </div>
  )
}
