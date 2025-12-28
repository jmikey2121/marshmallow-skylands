# Finale / Finish Platform Setup

This doc explains how the **final platform** (castle / finish platform) is set up and how finishing a level works, so you can iterate on it later.

## What renders the final platform

The finish platform and finish portal are implemented in:

- [src/game/entities/Portal.tsx](src/game/entities/Portal.tsx)

Despite the filename, this component is effectively the **finish-line system**: it renders the finish platform mesh, cheering crowd, and the portal ring/beam visuals, and it is also responsible for triggering level completion.

### Finish platform mesh (GLB)

- Primary model: `/generated/models/goals/finish_platform.glb`
- Loader component: `FalFinishPlatform()`

`FalFinishPlatform()`:

1. Loads the GLB via `useGLTF()`.
2. Clones `gltf.scene` so it can be modified safely.
3. Enables shadows (`castShadow`/`receiveShadow`) on meshes.
4. Applies a rotation fix:
   - `scene.rotateX(Math.PI)`
   - This is done **before** fitting/grounding so the base ends up on the ground after the transform.
5. Calls `fitToHeightAndGround(scene, 3.2, 0)`:
   - Computes the model bounding box.
   - Scales it so its Y-size becomes `3.2`.
   - Recenters it in X/Z.
   - Offsets it in Y so the bottom sits at `groundY`.

The model is then mounted under:

- `group position={position}` (the finish platform world position coming from the level definition)
- plus an additional local offset: `group position={[0, -0.35, 0]}`

That `-0.35` is the “sit into the cloud base” adjustment to make the platform look grounded/embedded.

### Fallback dais (if GLB is missing)

If the GLB can’t be fetched, the game renders a procedural fallback:

- `FinishPlatformDais` in [src/game/entities/Portal.tsx](src/game/entities/Portal.tsx)

This fallback is a few spheres + torus ring (“frosting ring”) + sprinkle gems.

The GLB existence check is done by:

- `useAssetExists(url)` (HEAD, then GET fallback)

## Where the finish trigger is (collision)

The actual “finish line” trigger is a **sensor collider**:

- A `RigidBody type="fixed" colliders={false}` at `portalPos`
- A `BallCollider` sensor with radius `1.6`

Key details:

- `portalPos` is the finish platform position + `PORTAL_OFFSET_Y` (`0.8`) so it sits in the courtyard area.
- The collider callback checks:
  - game status is `"playing"`
  - intersecting rigid body name is `"player"`
  - goal requirement is met (`goalMet`)

If all pass, it calls:

- `audio.portal()`
- `completeLevel()` (from the zustand store)

## Goal / gating logic

The finish portal is only “active” when the goal is met.

Variables in `Portal`:

- `collected` and `required` come from `useGameStore()`
- `goalMet = required <= 0 ? true : collected >= required`
- `active = status === "playing" && goalMet`

This `active` boolean is used for:

- visual intensity (opacity/emissive)
- deciding whether the portal completion can trigger

The authoritative level completion flag is in the store:

- `completeLevel()` sets `status: "level-complete"` and timestamps it
- `Portal` listens and automatically advances the level ~1s later via `advanceLevel()`

## Portal visuals (ring/beam/core)

The visible portal is rendered under a `<group ref={ringRoot}>` which:

- spins (`rotation.y = t * 1.4`)
- floats (`position.y` bob)

The meshes:

- Ground marker: `ringGeometry`
- Beam: `cylinderGeometry` (double-sided, transparent)
- Torus ring: `torusGeometry`
- Core: `sphereGeometry`

### Rainbow styling

A rainbow pulse is applied every frame by updating the materials’ colors:

- Materials are referenced via `useRef<MeshStandardMaterial | null>`
- In `useFrame`, it computes an HSL color and sets:
  - `color`
  - `emissive`

This keeps the portal colorful without adding new textures.

## Fireworks at finish

Fireworks are implemented using the existing world FX system by emitting repeated `sprinkle` FX bursts.

- Trigger: when `status === "level-complete"`
- Location: around `base` (portal center) with randomized radial offsets
- Duration: ~0.9 seconds
- Burst cadence: every ~120ms

This is implemented directly in `Portal.tsx` using:

- `emitFx("sprinkle", [x, y, z], strength)`

The sprites are rendered by:

- [src/game/scene/WorldFx.tsx](src/game/scene/WorldFx.tsx)

Notes:

- `WorldFx` currently supports `"jump" | "land" | "collect" | "sprinkle"`.
- Each FX instance lives ~650ms, so the finish fireworks effect is created by multiple emissions.

## Cheering crowd

If the finish GLB exists, the finish platform also spawns a cheering crowd:

- `CheeringCrowd` → multiple `CheeringFriend` instances
- Uses `GeneratedCharacterAvatar` models
- Positioned in a ring around the platform
- Animates with small bounce/rotation via `useFrame`

Crowd selection is deterministic per level:

- `pickCrowd(levelId, count)` hashes `levelId` and rotates through the generated character list.

## What to tweak later (common improvement points)

- **Finish platform orientation**: adjust the GLB transform in `FalFinishPlatform()` (e.g., rotate X/Y/Z) before `fitToHeightAndGround()`.
- **Portal trigger size/height**: tweak `BallCollider args` and/or `PORTAL_OFFSET_Y`.
- **Goal gating**:
  - change how `goalMet` is computed, or allow partial activation.
- **Fireworks style**:
  - change the burst frequency (interval ms), radius, height range, and strength.
  - extend `WorldFx` with a new `FxKind` for a dedicated fireworks sprite.
- **Advance timing**:
  - currently advances ~1s after completion; adjust the timeout in `Portal.tsx`.

## Quick map of key constants

- `PORTAL_OFFSET_Y = 0.8` (portal collider/visual vertical offset)
- Finish model height target: `fitToHeightAndGround(scene, 3.2, 0)`
- Finish model local mount offset: `position={[0, -0.35, 0]}`
- Portal sensor radius: `BallCollider args={[1.6]}`
- Fireworks duration: ~`900ms`
- Fireworks cadence: ~`120ms`
