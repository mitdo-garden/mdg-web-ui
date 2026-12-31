/**
 * Movement around the beds: chimney smoke, falling blossom, butterflies, birds,
 * clouds and rabbits. Every position is a function of time only, so a still
 * frame (reduced motion) is simply one moment of it.
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { ball, mapleLeaf, ovalLeaf, paint, rand } from './shapes3d.js'

const TAU = Math.PI * 2
const spot = new THREE.Object3D()
const flap = new THREE.Matrix4()
const pose = new THREE.Matrix4()

/** Trees whose tops lean with the wind. Each tree has its own rhythm. */
export function windy(material) {
  const m = material.clone()
  const time = { value: 0 }
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time
    shader.vertexShader = `uniform float uTime;\n${shader.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float phase = instanceMatrix[3].x * 0.35 + instanceMatrix[3].z * 0.22;
        float gust = sin(uTime * 0.9 + phase) + 0.45 * sin(uTime * 2.3 + phase * 2.7);
        float bend = position.y * position.y * 0.011;
        transformed.x += gust * bend;
        transformed.z += cos(uTime * 0.7 + phase) * bend * 0.7;
        transformed.y += sin(uTime * 3.1 + phase + position.x * 4.0) * 0.012 * step(1.0, position.y);
      #endif`)
  }
  m.blow = (s) => { time.value = s }
  return m
}

function crowd(group, geometry, material, count, cast = false) {
  const mesh = new THREE.InstancedMesh(geometry, material, count)
  mesh.frustumCulled = false
  mesh.castShadow = cast
  group.add(mesh)
  return mesh
}

/** Something with a body and two beating wings, along +x. `at(i, s)` places it and returns the wing angle. Within `clear` of the camera it is hidden. */
function flyers(group, material, count, body, wing, colors, at, clear) {
  const bodies = crowd(group, body, material, count)
  const wings = [1, -1].map((side) => crowd(group, side > 0 ? wing : wing.clone().scale(1, 1, -1), material, count))
  for (let i = 0; i < count; i++) wings.forEach((w) => w.setColorAt(i, new THREE.Color(colors[i % colors.length])))
  return (s, camera) => {
    for (let i = 0; i < count; i++) {
      const beat = at(i, s)
      // One passing right by the camera would fill the view.
      spot.scale.multiplyScalar(Math.min(1, Math.max(0.0001, (camera.position.distanceTo(spot.position) - clear) / clear)))
      spot.updateMatrix()
      bodies.setMatrixAt(i, spot.matrix)
      wings.forEach((w, k) => w.setMatrixAt(i, pose.multiplyMatrices(spot.matrix, flap.makeRotationX(k ? beat : -beat))))
    }
    for (const m of [bodies, ...wings]) m.instanceMatrix.needsUpdate = true
  }
}

const flat = (points, color) => {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)))
  return paint(new THREE.ShapeGeometry(shape).rotateX(Math.PI / 2), color)
}

/** Point the next instance from here towards where it will be a moment later. */
function head(path, i, s) {
  const [x, y, z] = path(i, s)
  const [x2, y2, z2] = path(i, s + 0.05)
  spot.position.set(x, y, z)
  spot.rotation.set(0, -Math.atan2(z2 - z, x2 - x), Math.max(-0.5, Math.min(0.5, Math.atan2(y2 - y, Math.hypot(x2 - x, z2 - z)))), 'YXZ')
}

function rabbitGeometry(fur, pale) {
  const parts = [
    ball(0.16, fur, 0, 0.17, 0, 0.92), ball(0.125, fur, -0.11, 0.15, 0, 1), ball(0.1, fur, 0.18, 0.29, 0),
    ball(0.055, pale, -0.235, 0.17, 0), ball(0.03, pale, 0.27, 0.27, 0),
  ]
  for (const side of [-1, 1]) {
    parts.push(paint(new THREE.SphereGeometry(0.5, 6, 5).scale(0.06, 0.24, 0.05).rotateZ(0.35).translate(0.12, 0.46, side * 0.045), fur))
    parts.push(paint(new THREE.SphereGeometry(0.5, 6, 5).scale(0.2, 0.08, 0.08).translate(-0.04, 0.04, side * 0.1), fur))
    parts.push(paint(new THREE.OctahedronGeometry(0.016).translate(0.245, 0.315, side * 0.065), '#1c1512'))
  }
  return mergeGeometries(parts)
}

/** `smoke`: where the chimney ends. `trees`: in spring the blossom sheds petals, in autumn every leafy tree sheds. */
export function createLife({ land, look, dark, plots, trees, smoke, material, rabbits = 3 }) {
  const group = new THREE.Group()
  const steps = []
  const { inner, outer, scale } = land

  /* Smoke rises, drifts and thins out */
  const PUFFS = 9
  const haze = new THREE.MeshBasicMaterial({ color: look.smoke, transparent: true, opacity: dark ? 0.32 : 0.62, depthWrite: false })
  const puffs = crowd(group, new THREE.IcosahedronGeometry(0.2, 1), haze, PUFFS)
  steps.push((s) => {
    for (let i = 0; i < PUFFS; i++) {
      const k = (s * 0.13 + i / PUFFS) % 1
      spot.position.set(smoke[0] + (k * k * 1.5 + Math.sin(s * 0.8 + i * 2) * 0.12 * k) * scale, smoke[1] + k * 2.6 * scale, smoke[2] + Math.sin(k * 5 + i) * 0.12 * scale)
      spot.rotation.set(i, k * 2, 0)
      spot.scale.setScalar(scale * (0.45 + k * 1.5) * Math.min(1, k * 8) * Math.min(1, (1 - k) * 3) + 0.0001)
      spot.updateMatrix()
      puffs.setMatrixAt(i, spot.matrix)
    }
    puffs.instanceMatrix.needsUpdate = true
  })

  /* Petals or leaves let go from the trees */
  const autumn = look.season === 'autumn'
  const shedding = autumn ? trees.filter((t) => t.kind !== 'pine') : look.season === 'spring' ? trees.filter((t) => t.kind === 'blossom') : []
  if (shedding.length) {
    const count = Math.min(autumn ? 240 : 110, shedding.length * 9)
    const petal = autumn ? mapleLeaf(0.11) : new THREE.CircleGeometry(0.06, 5).scale(1, 0.7, 1)
    const petals = crowd(group, paint(petal, autumn ? '#ffffff' : look.blossom[1]), material, count)
    const colors = { oak: look.oak, birch: look.birch, poplar: look.poplar, blossom: look.blossom, maple: look.maple }
    if (autumn) for (let i = 0; i < count; i++) petals.setColorAt(i, new THREE.Color(colors[shedding[i % shedding.length].kind][1]))
    steps.push((s) => {
      for (let i = 0; i < count; i++) {
        const tree = shedding[i % shedding.length]
        const k = (s * (0.09 + rand(`pv${i}`) * 0.05) + rand(`pk${i}`)) % 1
        const a = rand(`pa${i}`) * TAU
        const reach = (0.3 + rand(`pr${i}`) * 0.6) * tree.size
        const high = 1.7 * tree.size
        spot.position.set(
          tree.x + Math.cos(a) * reach + (k * 1.6 + Math.sin(s * 1.4 + i) * 0.18) * scale,
          tree.y + 0.08 + high * (1 - k),
          tree.z + Math.sin(a) * reach + Math.cos(s * 1.1 + i * 2) * 0.2 * scale,
        )
        spot.rotation.set(s * 1.7 + i, s * 1.1 + i * 2, 0)
        spot.scale.setScalar(scale * Math.min(1, k * 12, (1 - k) * 10) + 0.0001)
        spot.updateMatrix()
        petals.setMatrixAt(i, spot.matrix)
      }
      petals.instanceMatrix.needsUpdate = true
    })
  }

  /* Snow in winter, yellow leaves in autumn, floating seeds in summer. They fill a box in front of the camera, so there is always some in view. */
  const winter = look.season === 'winter'
  if (winter || autumn || (look.season === 'summer' && !dark)) {
    const count = winter ? 800 : autumn ? 760 : 46
    const air = autumn
      ? new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, flatShading: true, roughness: 0.8 })
      : new THREE.MeshBasicMaterial({ color: winter ? look.flake : '#fffbe0', transparent: true, opacity: winter ? 0.95 : 0.8, fog: false })
    const flakes = crowd(group, autumn ? ovalLeaf(1) : new THREE.OctahedronGeometry(1), air, count)
    if (autumn) for (let i = 0; i < count; i++) flakes.setColorAt(i, new THREE.Color(look.falling[i % look.falling.length]))
    const seeds = Array.from({ length: count }, (_, i) => [rand(`nx${i}`), rand(`ny${i}`) + rand(`nw${i}`) * 0.001, rand(`nz${i}`), 0.6 + rand(`ns${i}`) * 0.8])
    const grain = winter ? 0.0014 : autumn ? 0.0046 : 0.0015
    const ahead = new THREE.Vector3()
    const wrap = (v) => v - Math.floor(v)
    steps.push((s, camera) => {
      const size = Math.max(7, camera.position.y * 2.2)
      camera.getWorldDirection(ahead).multiplyScalar(size * 0.5).add(camera.position)
      seeds.forEach(([x, y, z, big], i) => {
        const sway = Math.sin(s * 0.9 + i * 1.7)
        const drift = winter ? s * 0.012 + Math.sin(s * 0.5 + i) * 0.008 : autumn ? s * 0.016 + sway * 0.014 : s * 0.01 + Math.sin(s * 0.3 + i) * 0.015
        const fall = winter ? -s * (0.045 + big * 0.025) : autumn ? -s * (0.028 + big * 0.022) + Math.cos(s * 1.8 + i * 3.4) * 0.003 : s * 0.006 + Math.sin(s * 0.4 + i * 2) * 0.012
        spot.position.set(
          ahead.x + (wrap(x + drift - ahead.x / size) - 0.5) * size,
          ahead.y + (wrap(y + fall - ahead.y / size) - 0.5) * size,
          ahead.z + (wrap(z - ahead.z / size) - 0.5) * size,
        )
        const near = camera.position.distanceTo(spot.position) / size
        // Leaves rock from side to side and turn as they come down.
        if (autumn) spot.rotation.set(sway * 0.9 + 0.3, s * (0.5 + big * 0.6) + i, Math.cos(s * 1.1 + i * 2.1) * 0.8)
        else spot.rotation.set(0, 0, 0)
        spot.scale.setScalar(size * grain * big * Math.min(1, Math.max(0, (near - (autumn ? 0.22 : 0.12)) * 6)) + 0.00001)
        spot.updateMatrix()
        flakes.setMatrixAt(i, spot.matrix)
      })
      flakes.instanceMatrix.needsUpdate = true
    })
  }

  /* Without animals among the tempos, rabbits hop along the lawn between the beds and the path, then stop to nibble */
  const warren = crowd(group, rabbitGeometry(look.fur[0], look.fur[1]), material, Math.max(1, rabbits), true)
  warren.count = rabbits
  const lane = inner + 0.35
  steps.push((s) => {
    for (let i = 0; i < rabbits; i++) {
      const way = i % 2 ? -1 : 1
      const t = s / (7 + i) + i * 0.37
      const go = Math.min(1, (t % 1) * 2.2)
      const hops = 5
      const inHop = (go * hops) % 1
      const reach = Math.floor(go * hops) + inHop * inHop * (3 - 2 * inHop)
      const step = (1.05 * scale) / lane
      const a = 0.6 + i * 2.2 + way * step * (Math.floor(t) * hops + reach)
      const air = go < 1 ? Math.sin(inHop * Math.PI) : 0
      const d = lane + Math.sin(a * 5 + i) * 0.22
      spot.position.set(Math.cos(a) * d, air * 0.26 * scale, Math.sin(a) * d)
      spot.rotation.set(0, -a - (way * Math.PI) / 2, go < 1 ? Math.cos(inHop * Math.PI) * 0.28 : -Math.abs(Math.sin(s * 5)) * 0.07, 'YXZ')
      spot.scale.setScalar(1.15 * scale)
      spot.updateMatrix()
      warren.setMatrixAt(i, spot.matrix)
    }
    warren.instanceMatrix.needsUpdate = true
  })

  /* Ducks paddle round the pond, each at the head of its ripples */
  if (land.pond) {
    const { x: px, z: pz, r } = land.pond
    const ducks = 4
    const duck = mergeGeometries([
      ball(0.15, '#fffdf5', 0, 0.09, 0, 0.72), ball(0.1, '#fffdf5', -0.13, 0.11, 0, 0.8), ball(0.085, '#fffdf5', 0.13, 0.25, 0),
      paint(new THREE.ConeGeometry(0.035, 0.1, 5).rotateZ(-Math.PI / 2).translate(0.235, 0.24, 0), '#f39a2b'),
      paint(new THREE.OctahedronGeometry(0.014).translate(0.18, 0.28, 0.06), '#1c1512'), paint(new THREE.OctahedronGeometry(0.014).translate(0.18, 0.28, -0.06), '#1c1512'),
    ])
    const flock = crowd(group, duck, material, ducks, true)
    const foam = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: dark ? 0.12 : 0.4, depthWrite: false })
    const rings = crowd(group, new THREE.RingGeometry(0.93, 1, 28).rotateX(-Math.PI / 2), foam, ducks * 2)
    const swim = (i, s) => {
      const a = (i ? -i * 0.42 : 0) - s * 0.16
      const d = r * (0.46 + Math.sin(a * 2 + 1) * 0.08)
      return [px + Math.cos(a) * d, 0.07 + Math.sin(s * 2 + i) * 0.012, pz + Math.sin(a) * d]
    }
    steps.push((s) => {
      for (let i = 0; i < ducks; i++) {
        head(swim, i, s)
        spot.rotation.z = Math.sin(s * 2.4 + i) * 0.04
        spot.scale.setScalar(scale * (i ? 0.62 : 1.05))
        spot.updateMatrix()
        flock.setMatrixAt(i, spot.matrix)
        for (let j = 0; j < 2; j++) {
          // A ring stays where the duck was when it set out.
          const k = (s * 0.5 + j * 0.5 + i * 0.2) % 1
          const [x, , z] = swim(i, s - k / 0.5)
          spot.position.set(x, 0.08, z)
          spot.rotation.set(0, 0, 0)
          spot.scale.setScalar(scale * (0.1 + k * 0.4) * Math.min(1, (1 - k) * 4) + 0.0001)
          spot.updateMatrix()
          rings.setMatrixAt(i * 2 + j, spot.matrix)
        }
      }
      flock.instanceMatrix.needsUpdate = true
      rings.instanceMatrix.needsUpdate = true
    })
  }

  /* Clouds drift round the garden. High ones stay out of the camera's way. */
  const fluff = new THREE.MeshStandardMaterial({ color: look.cloud, roughness: 1, flatShading: true, emissive: look.cloud, emissiveIntensity: dark ? 0.12 : 0.35 })
  const puffy = mergeGeometries([[1, 0, 0, 0], [0.75, 0.95, -0.1, 0.1], [0.7, -0.95, -0.12, 0], [0.5, 1.6, -0.2, 0], [0.48, -1.6, -0.22, 0.1], [0.62, 0.35, 0.3, -0.35], [0.6, -0.4, 0.1, 0.45]]
    .map(([r, x, y, z]) => new THREE.IcosahedronGeometry(r, 1).scale(1, 0.62, 1).translate(x, y, z)))
  const CLOUDS = 13
  const clouds = crowd(group, puffy, fluff, CLOUDS)
  steps.push((s, camera) => {
    const away = Math.hypot(camera.position.x, camera.position.z) || 1
    for (let i = 0; i < CLOUDS; i++) {
      const low = i % 3 !== 0
      const a = (i / CLOUDS) * TAU + rand(`ca${i}`) * 0.3 + s * 0.007 * (0.7 + rand(`cv${i}`) * 0.6)
      const d = outer * (1.2 + rand(`cd${i}`) * 0.4)
      const [x, z] = [Math.cos(a) * d, Math.sin(a) * d]
      const facing = (x * camera.position.x + z * camera.position.z) / (d * away)
      const seen = low ? 1 : 1 - Math.min(1, Math.max(0, (facing + 0.1) / 0.3))
      spot.position.set(x, outer * (low ? -0.3 - rand(`cy${i}`) * 0.22 : 0.12 + rand(`cy${i}`) * 0.1) + Math.sin(s * 0.25 + i) * 0.15, z)
      spot.rotation.set(0, -a + Math.PI / 2, 0)
      spot.scale.setScalar(outer * (0.055 + rand(`cs${i}`) * 0.04) * seen + 0.0001)
      spot.updateMatrix()
      clouds.setMatrixAt(i, spot.matrix)
    }
    clouds.instanceMatrix.needsUpdate = true
  })

  if (!dark) {
    /* Butterflies wander over a bed each while it is warm */
    if (plots.length && !winter && !autumn) {
      const wing = mergeGeometries([
        // A broad front wing and a small round one behind it
        flat([[0.02, 0.005], [0.09, 0.09], [0.155, 0.17], [0.15, 0.215], [0.1, 0.225], [0.03, 0.18], [-0.01, 0.1], [-0.02, 0.005]], '#ffffff'),
        flat([[0.01, 0.005], [-0.005, 0.1], [-0.04, 0.155], [-0.09, 0.16], [-0.125, 0.12], [-0.11, 0.06], [-0.05, 0.005]], '#e4dcd6'),
      ])
      const body = paint(new THREE.SphereGeometry(0.5, 5, 4).scale(0.22, 0.03, 0.03), '#3a2c25')
      const path = (i, s) => {
        const p = plots[i % plots.length]
        const t = s * (0.32 + rand(`bv${i}`) * 0.16) + i * 3.1
        return [
          p.x + Math.sin(t) * p.w * 0.45 + Math.sin(t * 2.7) * 0.4,
          1.75 + Math.sin(t * 2.1) * 0.35 + Math.sin(s * 5 + i) * 0.07,
          p.z + Math.cos(t * 0.8 + i) * p.d * 0.42 + Math.cos(t * 3.1) * 0.35,
        ]
      }
      steps.push(flyers(group, material, Math.min(16, 4 + plots.length), body, wing, look.wings, (i, s) => {
        head(path, i, s)
        spot.scale.setScalar(0.9 * scale ** 1.5)
        return Math.sin(s * 13 + i * 2) * 0.75 + 0.45
      }, 1.2))
    }

    /* A loose flock circles above the woods */
    const wing = flat([[0.1, 0], [0.06, 0.34], [-0.1, 0.72], [-0.12, 0.34], [-0.12, 0]], look.bird)
    const body = mergeGeometries([paint(new THREE.SphereGeometry(0.5, 6, 5).scale(0.55, 0.13, 0.13), look.bird), paint(new THREE.ConeGeometry(0.03, 0.1, 4).rotateZ(-Math.PI / 2).translate(0.31, 0, 0), '#e0a045'), flat([[-0.2, 0], [-0.42, 0.09], [-0.42, -0.09]], look.bird)])
    const path = (i, s) => {
      const a = s * 0.16 - (i % 2 ? i : -i) * 0.035 - i * 0.03
      const d = outer * 0.86 + (i % 2 ? 1 : -1) * i * 0.32 * scale + Math.sin(a * 3) * 1.2
      return [Math.cos(a) * d, (5.2 + Math.sin(a * 2 + 1) * 0.6 + (i % 3) * 0.25) * scale, Math.sin(a) * d]
    }
    steps.push(flyers(group, material, 7, body, wing, ['#ffffff'], (i, s) => {
      head(path, i, s)
      spot.scale.setScalar(0.85 * scale)
      // A few beats, then a glide
      const beating = Math.max(0, Math.sin(s * 0.7 + i * 0.9) + 0.45)
      return Math.sin(s * 8 + i) * 0.55 * Math.min(1, beating) + 0.12
    }, 9 * scale))
  }

  return { group, step: (seconds, camera) => steps.forEach((run) => run(seconds, camera)) }
}
