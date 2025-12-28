# Movement + Jump + Camera Notes (current implementation)

This doc explains how character motion (move + jump) is implemented today, and how the camera follows/aligns with the player. It’s meant as a baseline so you can refine feel and make recommendations later.

## Where the logic lives

- Input polling: [src/game/input/keyboard.ts](src/game/input/keyboard.ts)
- Movement/jump controller (pure step function + tuning): [src/game/player/controller.ts](src/game/player/controller.ts)
- Physics + game loop integration (Rapier RB + controller + camera): [src/game/player/Player.tsx](src/game/player/Player.tsx)
- Camera math helpers: [src/game/player/cameraRig.ts](src/game/player/cameraRig.ts)
- Camera settings defaults (FOV/sensitivity/auto-behind): [src/game/state/store.ts](src/game/state/store.ts)

## High-level data flow (per frame)

Inside `useFrame()` in the player component, each rendered frame roughly does:

1. Poll input (`pollKeyboard()`)
2. If paused/not playing: still updates camera follow, then returns early
3. Read current physics state from Rapier (`translation()` + `linvel()`)
4. Compute grounded state via a downward raycast
5. Convert input into world-space movement using current camera yaw
6. Call `stepController()` to compute next desired velocity
7. Apply special vertical rules (wings / launch pad)
8. Apply velocity to physics body (`setLinvel()`)
9. Update camera yaw/forward vector (manual drag, auto-behind, touch behavior)
10. Compute desired camera position/target, clip-avoid via raycast, smooth, then set `state.camera` position/lookAt

The important design choice: motion is “velocity-driven” by directly setting linear velocity each frame (instead of applying forces).

## Input conventions

### Keyboard

In [src/game/input/keyboard.ts](src/game/input/keyboard.ts):

- Movement is WASD + arrow keys.
- `moveX` is horizontal strafe: right = +1, left = -1.
- `moveZ` is forward/back: **forward = -1**, back = +1.
- Running: `Shift` sets `runHeld`.
- Jump:
  - `jumpPressed` fires on the frame Space transitions up→down.
  - `jumpHeld` is true while Space is held.
  - `jumpReleased` fires on the frame Space transitions down→up.
- Reset: `R` supports tap vs hold behavior (tap respawns, hold restarts level).
- Pause: `Escape` toggles play/pause.

### Touch

Also in [src/game/input/keyboard.ts](src/game/input/keyboard.ts):

- Any touch on a non-interactive element is treated as a “jump tap”.
- Touch is integrated into `jumpPressed/jumpHeld/jumpReleased` so the controller path is identical.

### Device tilt (gyro)

In [src/game/player/Player.tsx](src/game/player/Player.tsx):

- On touch devices, movement can come from device tilt (DeviceMotion/DeviceOrientation).
- The tilt is calibrated to the “current hold angle” at gameplay start (via an averaging window).
- Tilt input is dead-zoned, curved, and dt-filtered.
- **Important behavior:** on touch devices, gyro tilt can drive movement both grounded and airborne (with deadzone + filtering to reduce drift).

## Grounding logic

In [src/game/player/Player.tsx](src/game/player/Player.tsx) the grounded state is computed via a downward Rapier raycast.

Key constants (in-code):

- Capsule collider dimensions:
  - `CAPSULE_HALF_HEIGHT = 0.55`
  - `CAPSULE_RADIUS = 0.35`
- Foot distance from rigidbody center:
  - `FOOT_DISTANCE = CAPSULE_HALF_HEIGHT + CAPSULE_RADIUS`
- Probe and epsilon:
  - `GROUND_PROBE = 0.18`
  - `GROUNDED_EPS = 0.06`

The ray starts at the rigidbody translation (capsule center) and casts down.

`grounded` is true if there is a hit and the hit’s `timeOfImpact` is within:

$$\text{FOOT_DISTANCE} + \text{GROUNDED_EPS}$$

This makes “landing” detection slightly forgiving.

## Movement: camera-relative 360° input

Movement is converted into world space relative to camera yaw.

In [src/game/player/Player.tsx](src/game/player/Player.tsx):

- `cameraYaw` defines a forward direction in XZ:
  - `cameraForward = (sin(yaw), 0, -cos(yaw))`
- A right vector is derived via cross product.
- Keyboard/touch `moveZ` uses forward as negative, so the code flips it:
  - `forwardInput = -moveZ`
- Final world-space move direction:

$$\vec{m} = \vec{right}\cdot moveX + \vec{forward}\cdot forwardInput$$

That world-space `(moveX, moveZ)` is then passed into `stepController()`.

## The controller (`stepController`) — jump + horizontal motion

The actual “feel” logic is isolated in [src/game/player/controller.ts](src/game/player/controller.ts).

### Tuning (per character)

`getTuning(character)` returns a `ControllerTuning` bundle:

- `baseSpeed`, `runSpeed`
- `groundAccel`, `airAccel`
- `jumpSpeed`
- `maxJumps`
- `coyoteMs` (grace period after leaving ground)
- `jumpBufferMs` (buffer jump press shortly before landing)
- `jumpHoldMs` and `jumpHoldAccel` (hold-to-jump-higher)

Different characters adjust `jumpSpeed` and `jumpHoldAccel` slightly.

### Horizontal velocity

- A desired horizontal velocity is computed from normalized input and target speed (`baseSpeed` or `runSpeed`).
- Acceleration is different on ground vs air (`groundAccel` vs `airAccel`).
- It uses a “move toward” approach (no overshoot) each frame.

### Jump buffering + coyote time

Controller state tracks:

- `jumpBufferedUntilMs`: set when `jumpPressed` happens
- `coyoteUntilMs`: refreshed whenever grounded, and also on the grounded→air transition

A jump is triggered if:

- `wantsJump`: `nowMs <= jumpBufferedUntilMs`, and
- `canJump`: grounded OR inside coyote window OR has jumps remaining in the chain

When a jump triggers:

- vertical velocity is set to `jumpSpeed`
- jump hold window begins: `jumpHoldUntilMs = nowMs + jumpHoldMs`
- jump buffer is cleared
- jump count increments

### Multi-jump

`maxJumps` allows double/triple jumps (default is 3).

Jump count resets when landing (`grounded && !wasGrounded`).

### Variable jump height

Two mechanisms combine:

1. **Hold-to-jump-higher**: while jump is held and within `jumpHoldMs` window, upward velocity gets extra acceleration:

$$v_y \mathrel{+}= jumpHoldAccel \cdot dt$$

2. **Release-to-cut**: if jump is released while rising, it cuts upward velocity:

$$v_y \leftarrow 0.45\cdot v_y$$

This is what creates short-hops vs full jumps.

### Safety clamps

The controller clamps results to keep motion stable:

- Horizontal clamp based on `runSpeed * 1.25`
- Vertical clamp: $[-40, 20]$

## Physics integration (Rapier)

In [src/game/player/Player.tsx](src/game/player/Player.tsx):

- Player is a `RigidBody` with a `CapsuleCollider`.
- Rotations are locked (`enabledRotations={[false,false,false]}`).
- Each frame, the controller output is applied via `body.setLinvel({ x, y, z }, true)`.

This means:

- The controller is effectively authoritative over velocity.
- Ground friction and damping exist, but the movement code is not applying forces/impulses.

## Special vertical rules: wings and launch pads

### Wings

If `wingsActive` (based on `wingsUntilMs` from the store):

- It modifies vertical velocity after the controller step:
  - if jump held: `nextY = max(nextY, 8.8)` (gain/maintain altitude)
  - else: `nextY = max(nextY, -3.2)` (glide cap)
  - then `nextY = min(nextY, 12.5)`

So wings effectively clamp/boost vertical velocity, independent of the controller’s `jumpHold` logic.

### Launch pads

If a pad triggers, the store sets `pendingLaunchY` and bumps a `padToken`.

In the next frame where the token changes:

- it does `setLinvel({ y: max(cur.y, pendingLaunchY) })`

So it guarantees at least a certain upward speed.

## Camera: desired position and smoothing

### Desired camera pose

In [src/game/player/cameraRig.ts](src/game/player/cameraRig.ts):

- Camera “forward” defaults to horizontal player velocity.
- If the velocity is nearly zero, it falls back to a fixed forward `(0,0,1)`.
- It places the camera:
  - up: `+ (0, 3.2, 0)`
  - behind: `-forward * 7.5`
- Look target is `playerPos + (0, 1.4, 0)`.

In practice, `Player.tsx` always supplies `forwardOverride = cameraForward.current`, so the “forward from velocity” logic is mostly a fallback path.

### Smoothing

`cameraPos` and `cameraLook` are smoothed with exponential smoothing:

- `smoothVector(current, target, dt, speed)` uses:

$$t = 1 - e^{-speed\cdot dt}$$

Then it lerps.

In [src/game/player/Player.tsx](src/game/player/Player.tsx), smoothing speeds are scaled by `cameraSensitivity`:

- In gameplay:
  - pos speed: `7 * cameraSensitivity`
  - look speed: `12 * cameraSensitivity`
- When paused/not playing:
  - pos speed: `6 * cameraSensitivity`
  - look speed: `10 * cameraSensitivity`

### FOV

FOV is pulled from store and applied to the Three `PerspectiveCamera` every frame when it changes.

Defaults in [src/game/state/store.ts](src/game/state/store.ts):

- `cameraFov: 85` (clamped to [75, 95])
- `cameraSensitivity: 1.0` (clamped to [0.5, 2.0])
- `cameraAutoBehind: true`

## Camera yaw + auto-behind behavior

There are effectively three camera behaviors:

### 1) Touch devices

- No manual drag-look.
- While moving, `cameraYaw` is forced to align to horizontal velocity:

$$yaw = atan2(v_x, -v_z)$$

So the camera stays behind the current travel direction.

### 2) Desktop with auto-behind disabled

If `cameraAutoBehind` is false:

- yaw is forced to `0`
- forward is forced to `(0,0,-1)`

This makes movement/camera effectively world-fixed.

### 3) Desktop with auto-behind enabled

- Manual camera: dragging with left mouse button changes `cameraYaw` and sets `manualCameraUntilMs = now + 1200ms`.
- Auto-behind: if you’ve been moving for `ALIGN_AFTER_MS = 1000ms` and you’re not inside the manual override window:
  - it computes a desired forward from horizontal velocity
  - compares angle to current forward with a dead zone `DEAD_ZONE_DEG = 6`
  - if outside deadzone, it lerps cameraForward toward travel direction

This gives “auto-align behind” after you move for a bit, but won’t fight you immediately after you drag.

## Camera clip avoidance

After computing desired camera position, `Player.tsx` casts a ray from near the player (offset up by 1.2) toward the desired camera position.

If it hits world geometry:

- The camera is pulled closer along the ray direction, leaving a small margin (`-0.35`) and minimum distance (`0.8`).
- The camera’s Y is clamped to stay above the player (`>= playerY + 1.6`).

This is the main “don’t go through walls” logic.

## Small extras that affect perceived motion

- Landing effects depend on downward velocity (`v.y < -2.5`), with camera shake and squash/stretch.
- Jump also triggers squash/stretch and VFX.
- The player rigid body has `linearDamping={0.6}` and `friction={0.8}`, which can subtly affect stopping/slide feel.

## Practical tuning entry points (later)

If you want to refine feel later, the safest “knobs” to adjust without changing architecture are:

- In controller tuning: `groundAccel`, `airAccel`, `jumpSpeed`, `jumpHoldMs`, `jumpHoldAccel`, `coyoteMs`, `jumpBufferMs`, `maxJumps`.
- Grounding feel: `GROUND_PROBE` and `GROUNDED_EPS`.
- Camera feel: `computeDesiredCamera()` offsets (height/distance), smoothing speeds, auto-behind thresholds (`ALIGN_AFTER_MS`, `MOVING_SPEED_SQ`, `DEAD_ZONE_DEG`, manual override window).

## Mobile motion controls (notes + recommended next refinements)

This section is intentionally opinionated: it captures the current sensor model and the most likely changes to make tilt feel less “twitchy” in a velocity-driven controller.

### Current tilt implementation (exact constants + behaviors)

These values are pulled from the current implementation in [src/game/player/Player.tsx](src/game/player/Player.tsx) so you can compare “what we have” vs “what we want”.

- **Primary sensor**: `devicemotion` via `accelerationIncludingGravity`.
  - Remaps `(x,y)` for screen rotation (0/90/180/270).
  - Converts gravity vector into tilt angles:
    - `rollDeg = atan2(sx, -az) * 180/π`
    - `pitchDeg = atan2(sy, -az) * 180/π`
- **Fallback sensor**: `deviceorientation` via `(gamma, beta)`.
  - Only used if motion hasn’t been seen for 250ms.
  - Runs through the same remap + angle pipeline (treating `gamma`/`beta` as roll/pitch degrees).
- **Calibration**: averaging window.
  - `CAL_MS = 600`ms; baseline roll/pitch is the mean over the window.
- **Deadzone / clamp / curve** (degrees):
  - `DEADZONE_DEG = 5`
  - `MAX_TILT_DEG = 35`
  - `EXPO = 2.8`
- **Filtering**: dt-based exponential smoothing.
  - `FILTER_TAU_SEC = 0.22`
- **Axis cap**: `AXIS_CAP = 0.4` (pre-controller).
- **Ground gating**: none — gyro tilt movement works both grounded and airborne (deadzone + filtering are what prevent drift).

Optional tooling:

- **Re-center button**: HUD has a `Re-center` button on touch devices that dispatches `ml-calibrate-gyro`.
- **Debug overlay**: append `?debugTilt=1` to enable a HUD panel driven by `ml-tilt-debug` events.

Practical implication: if the sensor feed is “fast” (high event rate) or the normalization scale is aggressive on a given device, the input can reach ±1 quickly and the velocity-driven movement will feel snappy/twitchy.

### 1) Sensor model + permission flow

**Current implementation** (in [src/game/player/Player.tsx](src/game/player/Player.tsx) + [src/game/ui/StartOverlay.tsx](src/game/ui/StartOverlay.tsx)):

- iOS permission is requested from a user gesture: pressing “PRESS START” dispatches `ml-request-motion-permission`.
- The `Player` listens for that event and calls `DeviceOrientationEvent.requestPermission()` / `DeviceMotionEvent.requestPermission()` when required.
- Calibration is triggered at gameplay start, and can be re-triggered via `ml-calibrate-gyro` (HUD `Re-center`).

**Recommended refinement**:

- Split “permission” and “calibration” into two explicit steps so the baseline is sampled after permissions are granted and after the player has assumed a comfortable pose.
- Keep `ml-request-motion-permission` + `ml-calibrate-gyro` as the internal API; just drive them from clearer UX.

### 2) Gravity-based tilt (roll/pitch) vs Euler angles

**Current implementation** (already good):

- The primary path uses `devicemotion` with `accelerationIncludingGravity` (gravity vector deltas) and maps that into move axes.
- `deviceorientation` (gamma/beta) is only used as a fallback when motion events haven’t been seen recently.
- Screen orientation is accounted for by remapping axes based on 0/90/180/270 degrees.

**Recommended refinement**:

- Keep the gravity-vector path as the “real” control path and treat orientation angles as fallback-only.

### 3) Calibration that matches a human hold

**Current implementation**:

- Calibration is effectively “single sample”: the first sensor event after `gyroNeedsCalibration` becomes the baseline.

**Recommended refinement**:

- When calibrating, sample for ~400–800ms and average (or low-pass) to compute baseline.
- Optionally apply a small pitch bias after baseline to match the game’s typical viewing angle (e.g., make neutral slightly more “tilted back toward the user”).
- Provide a quick re-center button in HUD that dispatches `ml-calibrate-gyro`.
  - The HUD is in [src/game/ui/HUD.tsx](src/game/ui/HUD.tsx) (today it only has FPS + stats).

**Implementation sketch (calibration window)**:

- On `ml-calibrate-gyro`, start a calibration session for `CAL_MS = 600`.
- During that session, accumulate remapped raw sensor samples (before deadzone/curve):

$$\bar{x} = (1/N)\sum x_i,\quad \bar{y} = (1/N)\sum y_i$$

- When time elapses, set `gyroBaseX = \bar{x}`, `gyroBaseY = \bar{y}`.
- Optional pitch bias: `gyroBaseY += bias` (sign depends on your mapping; keep it small).

### 4) Filtering + deadzone (the “tilt is too fast” fix)

**Current implementation**:

- Smoothing is event-rate based (`SMOOTH = 0.18` applied per sensor event), so it can feel different across devices and event rates.
- Deadzone is applied in normalized units (`abs(x) < 0.07 ? 0 : x`).
- Mapping is mostly linear: normalized tilt clamps to [-1, 1].

**Recommended refinement**:

- Convert filtering to time-based exponential smoothing using `dt` (same idea used by camera smoothing):

$$t = 1 - e^{-dt/\tau}$$

Start around $\tau \in [0.10, 0.20]$ seconds.

- Apply deadzone in degrees (or an equivalent physical measure) so it stays intuitive (start ~2.5°–4°).
- Clamp max tilt (start ~20°–30°) so it can’t instantly slam to full input.
- Apply a response curve so small tilts are precise and big tilts still reach full range:

$$n = clamp((|tilt|-deadzone)/(maxTilt-deadzone), 0, 1)$$
$$axis = sign(tilt) \cdot n^{expo}$$

Start with `expo ≈ 2.0`.

**Implementation sketch (dt-based filter + curve)**:

1. Compute signed tilt (in degrees or in a stable “equivalent degrees” unit).
2. Apply deadzone + maxTilt saturation:

$$n = clamp((|tilt|-deadzone)/(maxTilt-deadzone), 0, 1)$$

3. Curve it:

$$n_c = n^{expo}$$

4. Restore sign: $axis = sign(tilt)\cdot n_c$.
5. Apply a dt-based low-pass filter to `axis`:

$$t = 1 - e^{-dt/\tau}\quad\Rightarrow\quad axis_f = lerp(axis_f, axis, t)$$

Where `dt` should be in seconds and `tau` is your time constant.

### 5) Controller mapping (velocity-driven snap)

Because movement is applied via `setLinvel()` every frame, any input that quickly hits ±1 will “snap” to target velocity.

**Recommended refinement** (mobile-specific scaling):

- Scale tilt axis down before feeding `stepController()` so it’s harder to hit full speed immediately.
- Optionally reduce effective acceleration for tilt input on mobile (multipliers) while leaving keyboard feel unchanged.
- Optionally cap max desired speed for tilt separately from keyboard.

**Implementation sketch (minimal invasiveness)**:

- Keep `stepController()` unchanged.
- In `Player.tsx`, before calling `stepController()`, detect whether movement source is tilt vs keyboard.
  - For example: `isTouchDevice && !grounded` implies tilt is active today.
- Apply multipliers only for tilt:
  - `moveX *= 0.55` / `moveZ *= 0.55`
  - `tuning` wrappers: `groundAccel *= 0.65`, `airAccel *= 0.55`
  - optional: cap `targetSpeed` for tilt (e.g. pass `runHeld=false` and/or reduce base speed)

This preserves keyboard feel while making tilt less “snap to full velocity”.

### 6) Camera interaction: avoid the mobile yaw feedback loop

**Current behavior** (in [src/game/player/Player.tsx](src/game/player/Player.tsx)):

- On touch devices, `cameraYaw` follows travel direction with smoothing and a max yaw rate.
- Movement input is camera-relative.

This can create a loop: tilt → velocity changes → camera yaws → camera-relative mapping changes → velocity changes again.

**Recommended refinement**:

- Compute a separately smoothed horizontal-velocity direction for camera yaw.
- Add a stronger minimum-speed threshold before yaw updates.
- Add a max yaw rate (deg/sec) so the camera can’t spin instantly.

**Implementation sketch (yaw smoothing + rate limit)**:

- Track a separate `cameraYawTarget` derived from horizontal velocity direction.
- Only update target when horizontal speed exceeds a threshold (bigger than today’s `0.04` speed-squared check).
- Smooth toward the target using dt-based smoothing *and* clamp yaw velocity:

$$\Delta yaw = clamp(\Delta yaw, -\omega_{max}\cdot dt, +\omega_{max}\cdot dt)$$

Where $\omega_{max}$ is max yaw rate in radians/sec.

### Starter settings (reasonable defaults to try)

- Filter $\tau$: 0.15s
- Deadzone: 3°
- Max tilt: 25°
- Expo curve: 2.0
- Tilt axis cap: 0.55
- Tilt max speed: `0.7 × baseSpeed`
- Mobile accel multipliers: ground 0.65, air 0.55
- Camera yaw: ignore updates under a small speed threshold; yaw smoothing $\tau$ ~0.20s; max yaw rate ~120–180°/sec

### 7) Coordinate-frame correctness (portrait/landscape)

**Current implementation**:

- Screen orientation is snapped to multiples of 90 degrees and used to remap sensor axes.

**Recommended refinement**:

- Keep the remapping, but make sure you apply it consistently for both sensor sources (gravity and fallback orientation) *before* calibration and filtering.
- If you move more logic into shared helpers, treat “remap → calibrate → deadzone/curve → filter” as the canonical order.

### 8) Debug overlay (fast iteration)

If you want to tune this in minutes instead of hours, add a lightweight dev overlay that prints:

- Raw tilt (pre-calibration)
- Baseline tilt (calibration result)
- Tilt after baseline (and optional bias)
- Post-deadzone/maxTilt normalized value
- Post-curve value
- Filtered axis output
- Final `moveX/moveZ` fed into `stepController()`
- A “saturation” indicator (in deadzone vs curved vs clamped)

Natural place: [src/game/ui/HUD.tsx](src/game/ui/HUD.tsx), gated behind a dev flag or query param so it doesn’t ship to players.

