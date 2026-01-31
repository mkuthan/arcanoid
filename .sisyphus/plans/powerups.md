# Arcanoid Powerups Feature

## TL;DR

> **Quick Summary**: Add 4 timed powerups (Expand Paddle, Shrink Paddle, Slow Ball, Speed Ball) that randomly spawn when bricks are destroyed, fall down, and apply 10-second effects when collected by the paddle.
> 
> **Deliverables**:
> - Powerup spawning system (25% chance on brick destroy)
> - 4 powerup types with visual distinction (green=positive, red=negative)
> - Falling powerup movement and paddle collision detection
> - Timed effect system (10 seconds, frame-based countdown)
> - Effect cleanup on game restart
> 
> **Estimated Effort**: Medium (4-6 tasks)
> **Parallel Execution**: NO - sequential (each task builds on previous)
> **Critical Path**: Task 1 → Task 2 → Task 3 → Task 4 → Task 5 → Task 6

---

## Context

### Original Request
Add 3 powerups to the Arcanoid game (user later selected 4 powerups).

### Interview Summary
**Key Discussions**:
- User selected 4 powerups: Expand Paddle, Shrink Paddle, Slow Ball, Speed Ball
- 2 positive (green): Expand Paddle (1.5x), Slow Ball (0.6x)
- 2 negative (red): Shrink Paddle (0.6x), Speed Ball (1.5x)
- Spawn: 25% random chance on brick destruction
- Duration: 10 seconds for all effects
- Visual: Simple colored falling rectangles
- Conflict resolution: New effect replaces old effect in same category

**Research Findings**:
- Single-file architecture (`game.js` ~200 lines)
- Plain JavaScript, HTML5 Canvas 2D, no build system
- Entities are plain objects: `ball`, `paddle`, `bricks` (2D array)
- No existing powerup system
- `detectBrickCollision()` is where brick destruction happens (spawn point)
- `gameLoop()` orchestrates all update/draw calls
- `ball.speed` exists separately from `dx/dy` (used in angle calculations)
- `paddle.width = 100` is hardcoded (needs `baseWidth` for reset)

### Metis Review
**Identified Gaps** (addressed):
- Opposite effect conflict: User confirmed "new replaces old"
- Base value storage: Will add `paddle.baseWidth` for clean reset
- Timer implementation: Use frame-counting (matches existing pattern, no setTimeout)
- Edge clamping: Clamp paddle position after width change to prevent overflow
- Restart cleanup: Clear effects and powerups array in `restartGame()`
- Pause behavior: Timers pause when game paused (default applied)

---

## Work Objectives

### Core Objective
Add a complete powerup system with 4 power types that spawn on brick destruction, fall toward the paddle, and apply temporary effects when collected.

### Concrete Deliverables
- `powerups` array tracking falling powerup objects
- `activeEffects` object tracking current paddle/ball modifiers
- `updatePowerups()` function for movement and collision
- `drawPowerups()` function for rendering
- `applyPowerup()` function for effect application
- `clearEffects()` function for cleanup
- Integration in `gameLoop()` and `restartGame()`

### Definition of Done
- [x] Destroying bricks has ~25% chance to spawn colored powerup
- [x] Powerups fall at constant speed and can be collected by paddle
- [x] Each of 4 powerup types applies correct effect for 10 seconds
- [x] Collecting same-category powerup resets 10-second timer
- [x] Collecting opposite-category powerup immediately switches effect
- [x] Game restart clears all effects and falling powerups
- [x] Pause pauses effect timers

### Must Have
- 4 powerup types with distinct colors (green positive, red negative)
- 25% spawn rate on brick destruction
- 10-second effect duration using frame counting
- Paddle collision detection for powerup collection
- Effect expiration restores original values
- Clean reset on game restart

### Must NOT Have (Guardrails)
- **NO** `PowerUp` class or inheritance (use plain objects like existing entities)
- **NO** separate files (all code stays in `game.js`)
- **NO** generic "effect system" abstraction (hardcode the 4 effects)
- **NO** `setTimeout`/`setInterval` (use frame counting)
- **NO** sound effects or particle animations
- **NO** score bonuses from powerups
- **NO** UI indicators for active effects (beyond paddle/ball visual change)
- **NO** configurable constants (hardcode spawn rate, duration, sizes)
- **NO** new HTML elements or CSS rules

---

## Verification Strategy

### Test Decision
- **Infrastructure exists**: NO
- **User wants tests**: Manual verification via Playwright
- **Framework**: None (browser automation only)

### Verification Approach

All acceptance criteria use Playwright browser automation. The executing agent will:
1. Open the game in browser via Playwright
2. Start the game
3. Manipulate paddle position to control gameplay
4. Observe canvas state via screenshots and DOM inspection
5. Assert visual changes and behavior

---

## Execution Strategy

### Sequential Execution (No Parallelization)

```
Task 1: Data Structures & Base Values
    ↓
Task 2: Powerup Spawning
    ↓
Task 3: Movement & Collision
    ↓
Task 4: Effect Application
    ↓
Task 5: Reset & Cleanup
    ↓
Task 6: Verification
```

### Dependency Matrix

| Task | Depends On | Blocks | Parallelizable |
|------|------------|--------|----------------|
| 1 | None | 2, 3, 4, 5 | No |
| 2 | 1 | 3 | No |
| 3 | 2 | 4 | No |
| 4 | 3 | 5 | No |
| 5 | 4 | 6 | No |
| 6 | 5 | None | No |

### Agent Dispatch Summary

| Task | Recommended Dispatch |
|------|---------------------|
| 1-5 | `delegate_task(category="quick", load_skills=[], ...)` |
| 6 | `delegate_task(category="quick", load_skills=["playwright"], ...)` |

---

## TODOs

- [x] 1. Add Powerup Data Structures & Base Values

  **What to do**:
  - Add `paddle.baseWidth = 100` at paddle initialization (near line 24)
  - Add `ball.baseSpeed = 4` at ball initialization (near line 19) — verify `ball.speed` can serve this purpose
  - Add `powerups = []` array to track falling powerups
  - Add `activeEffects = { paddleModifier: null, ballModifier: null }` object
  - Define powerup types constant:
    ```javascript
    const POWERUP_TYPES = {
      EXPAND_PADDLE: { color: '#00ff00', modifier: 1.5, category: 'paddle' },
      SHRINK_PADDLE: { color: '#ff0000', modifier: 0.6, category: 'paddle' },
      SLOW_BALL: { color: '#00ff00', modifier: 0.6, category: 'ball' },
      SPEED_BALL: { color: '#ff0000', modifier: 1.5, category: 'ball' }
    };
    ```
  - Add frame counter constants: `const POWERUP_DURATION_FRAMES = 600;` (10 seconds at 60fps)

  **Must NOT do**:
  - Create classes or constructor functions
  - Create separate files
  - Modify any existing game logic yet

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Simple additions of variables and constants, no complex logic
  - **Skills**: `[]`
    - No special skills needed for basic code additions

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Parallel Group**: Sequential (first task)
  - **Blocks**: Tasks 2, 3, 4, 5
  - **Blocked By**: None

  **References**:

  **Pattern References**:
  - `/home/marcin/projects/arcanoid/game.js` lines 13-30 — Existing entity structure (ball, paddle objects)

  **Why Each Reference Matters**:
  - Ball/paddle object structure shows the plain-object pattern to follow. Add `baseWidth`/`baseSpeed` as sibling properties.

  **Acceptance Criteria**:

  ```bash
  # Agent runs:
  grep -n "baseWidth" /home/marcin/projects/arcanoid/game.js
  # Assert: Returns line number showing paddle.baseWidth = 100

  grep -n "powerups" /home/marcin/projects/arcanoid/game.js
  # Assert: Returns line number showing powerups = []

  grep -n "POWERUP_TYPES" /home/marcin/projects/arcanoid/game.js
  # Assert: Returns line number showing constant definition

  grep -n "activeEffects" /home/marcin/projects/arcanoid/game.js
  # Assert: Returns line number showing activeEffects object
  ```

  **Commit**: YES
  - Message: `feat(powerups): add data structures and base values`
  - Files: `game.js`
  - Pre-commit: None (no tests)

---

- [x] 2. Implement Powerup Spawning

  **What to do**:
  - In `detectBrickCollision()`, after `b.status = 0` (brick destroyed), add spawn logic:
    ```javascript
    // Spawn powerup with 25% chance
    if (Math.random() < 0.25) {
      const types = Object.keys(POWERUP_TYPES);
      const type = types[Math.floor(Math.random() * types.length)];
      powerups.push({
        x: b.x + brick.width / 2,
        y: b.y + brick.height,
        type: type,
        width: 30,
        height: 15,
        dy: 3
      });
    }
    ```

  **Must NOT do**:
  - Modify any logic other than adding spawn code after brick destruction
  - Add multiple powerups per brick
  - Create complex spawn rate configuration

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Single function modification, ~10 lines of code
  - **Skills**: `[]`
    - No special skills needed

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Parallel Group**: Sequential
  - **Blocks**: Task 3
  - **Blocked By**: Task 1

  **References**:

  **Pattern References**:
  - `/home/marcin/projects/arcanoid/game.js` — `detectBrickCollision()` function — Look for `b.status = 0` line where brick is destroyed

  **Why Each Reference Matters**:
  - This is the exact insertion point for spawn logic. Code goes immediately after `b.status = 0`.

  **Acceptance Criteria**:

  ```bash
  # Agent runs:
  grep -A 10 "b.status = 0" /home/marcin/projects/arcanoid/game.js
  # Assert: Output shows powerup spawn logic with Math.random() < 0.25

  grep -n "powerups.push" /home/marcin/projects/arcanoid/game.js
  # Assert: Returns line number in detectBrickCollision function
  ```

  **Commit**: YES
  - Message: `feat(powerups): add 25% spawn chance on brick destruction`
  - Files: `game.js`
  - Pre-commit: None

---

- [x] 3. Implement Powerup Movement & Collection

  **What to do**:
  - Create `updatePowerups()` function:
    ```javascript
    function updatePowerups() {
      for (let i = powerups.length - 1; i >= 0; i--) {
        const p = powerups[i];
        p.y += p.dy;
        
        // Remove if fallen off screen
        if (p.y > canvas.height) {
          powerups.splice(i, 1);
          continue;
        }
        
        // Check paddle collision (AABB)
        if (p.y + p.height >= paddle.y &&
            p.y <= paddle.y + paddle.height &&
            p.x + p.width >= paddle.x &&
            p.x <= paddle.x + paddle.width) {
          applyPowerup(p.type);
          powerups.splice(i, 1);
        }
      }
    }
    ```
  - Create `drawPowerups()` function:
    ```javascript
    function drawPowerups() {
      powerups.forEach(p => {
        const config = POWERUP_TYPES[p.type];
        ctx.fillStyle = config.color;
        ctx.fillRect(p.x - p.width / 2, p.y, p.width, p.height);
      });
    }
    ```
  - Add calls in `gameLoop()`:
    - Add `updatePowerups()` after `detectBrickCollision()` (when not paused)
    - Add `drawPowerups()` after `drawBricks()`

  **Must NOT do**:
  - Use complex collision detection (simple AABB is sufficient)
  - Add animations or effects
  - Implement `applyPowerup()` yet (create empty stub if needed)

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Two small functions plus gameLoop integration
  - **Skills**: `[]`
    - No special skills needed

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Parallel Group**: Sequential
  - **Blocks**: Task 4
  - **Blocked By**: Task 2

  **References**:

  **Pattern References**:
  - `/home/marcin/projects/arcanoid/game.js` — `updateBall()` function — Collision detection pattern (lines 114-125 area)
  - `/home/marcin/projects/arcanoid/game.js` — `drawBricks()` function — Drawing pattern with fillStyle and fillRect
  - `/home/marcin/projects/arcanoid/game.js` — `gameLoop()` function — Where to add new update/draw calls

  **Why Each Reference Matters**:
  - `updateBall()` shows the AABB collision pattern for paddle detection
  - `drawBricks()` shows the canvas drawing pattern to follow
  - `gameLoop()` shows the order of update/draw calls to maintain

  **Acceptance Criteria**:

  ```bash
  # Agent runs:
  grep -n "function updatePowerups" /home/marcin/projects/arcanoid/game.js
  # Assert: Returns line number showing function exists

  grep -n "function drawPowerups" /home/marcin/projects/arcanoid/game.js
  # Assert: Returns line number showing function exists

  grep -n "updatePowerups()" /home/marcin/projects/arcanoid/game.js
  # Assert: Returns line number inside gameLoop

  grep -n "drawPowerups()" /home/marcin/projects/arcanoid/game.js
  # Assert: Returns line number inside gameLoop
  ```

  **Commit**: YES
  - Message: `feat(powerups): add movement, drawing, and paddle collision`
  - Files: `game.js`
  - Pre-commit: None

---

- [x] 4. Implement Effect Application & Duration

  **What to do**:
  - Create `applyPowerup(type)` function:
    ```javascript
    function applyPowerup(type) {
      const config = POWERUP_TYPES[type];
      
      if (config.category === 'paddle') {
        // Clear any existing paddle effect
        activeEffects.paddleModifier = {
          type: type,
          framesRemaining: POWERUP_DURATION_FRAMES
        };
        paddle.width = paddle.baseWidth * config.modifier;
        // Clamp paddle position to stay on screen
        if (paddle.x + paddle.width > canvas.width) {
          paddle.x = canvas.width - paddle.width;
        }
      } else if (config.category === 'ball') {
        // Clear any existing ball effect
        activeEffects.ballModifier = {
          type: type,
          framesRemaining: POWERUP_DURATION_FRAMES
        };
        ball.speed = ball.baseSpeed * config.modifier;
        // Update dx/dy to new speed while maintaining direction
        const currentSpeed = Math.sqrt(ball.dx * ball.dx + ball.dy * ball.dy);
        const ratio = ball.speed / currentSpeed;
        ball.dx *= ratio;
        ball.dy *= ratio;
      }
    }
    ```
  - Create `updateEffects()` function to decrement timers and expire effects:
    ```javascript
    function updateEffects() {
      if (activeEffects.paddleModifier) {
        activeEffects.paddleModifier.framesRemaining--;
        if (activeEffects.paddleModifier.framesRemaining <= 0) {
          paddle.width = paddle.baseWidth;
          activeEffects.paddleModifier = null;
        }
      }
      if (activeEffects.ballModifier) {
        activeEffects.ballModifier.framesRemaining--;
        if (activeEffects.ballModifier.framesRemaining <= 0) {
          // Reset ball speed while maintaining direction
          const currentSpeed = Math.sqrt(ball.dx * ball.dx + ball.dy * ball.dy);
          const ratio = ball.baseSpeed / currentSpeed;
          ball.dx *= ratio;
          ball.dy *= ratio;
          ball.speed = ball.baseSpeed;
          activeEffects.ballModifier = null;
        }
      }
    }
    ```
  - Add `updateEffects()` call in `gameLoop()` (when not paused) — after `updatePowerups()`

  **Must NOT do**:
  - Use setTimeout or setInterval
  - Create abstracted timer/effect systems
  - Add visual indicators for active effects

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Core logic functions, moderate complexity but well-defined
  - **Skills**: `[]`
    - No special skills needed

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Parallel Group**: Sequential
  - **Blocks**: Task 5
  - **Blocked By**: Task 3

  **References**:

  **Pattern References**:
  - `/home/marcin/projects/arcanoid/game.js` — `updateBall()` function lines 123-124 area — Shows how `ball.speed` is used with sin/cos for dx/dy calculation
  - `/home/marcin/projects/arcanoid/game.js` — `paddle` object initialization — Shows base width value (100)

  **Why Each Reference Matters**:
  - Understanding how `ball.speed` relates to `dx/dy` is critical for correct speed modification
  - Paddle width base value needed to calculate modified width

  **Acceptance Criteria**:

  ```bash
  # Agent runs:
  grep -n "function applyPowerup" /home/marcin/projects/arcanoid/game.js
  # Assert: Returns line number showing function exists

  grep -n "function updateEffects" /home/marcin/projects/arcanoid/game.js
  # Assert: Returns line number showing function exists

  grep -n "framesRemaining" /home/marcin/projects/arcanoid/game.js
  # Assert: Returns multiple lines showing frame-based timing

  grep -n "updateEffects()" /home/marcin/projects/arcanoid/game.js
  # Assert: Returns line inside gameLoop
  ```

  **Commit**: YES
  - Message: `feat(powerups): add effect application with 10-second frame-based duration`
  - Files: `game.js`
  - Pre-commit: None

---

- [x] 5. Implement Reset & Cleanup

  **What to do**:
  - Create `clearEffects()` function:
    ```javascript
    function clearEffects() {
      // Reset paddle
      if (activeEffects.paddleModifier) {
        paddle.width = paddle.baseWidth;
        activeEffects.paddleModifier = null;
      }
      // Reset ball
      if (activeEffects.ballModifier) {
        ball.speed = ball.baseSpeed;
        activeEffects.ballModifier = null;
      }
      // Clear falling powerups
      powerups.length = 0;
    }
    ```
  - In `restartGame()` function, add call to `clearEffects()` at the beginning
  - In `gameOver()` function, add call to `clearEffects()`
  - In `gameWin()` function, add call to `clearEffects()`

  **Must NOT do**:
  - Modify game over/win display logic
  - Add powerup persistence between lives (effects should NOT persist through `resetBall()`)
  - Clear effects on life loss (only on full game restart/over/win)

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Simple cleanup function and 3 integration points
  - **Skills**: `[]`
    - No special skills needed

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Parallel Group**: Sequential
  - **Blocks**: Task 6
  - **Blocked By**: Task 4

  **References**:

  **Pattern References**:
  - `/home/marcin/projects/arcanoid/game.js` — `restartGame()` function — Shows reset pattern
  - `/home/marcin/projects/arcanoid/game.js` — `gameOver()` function — Integration point
  - `/home/marcin/projects/arcanoid/game.js` — `gameWin()` function — Integration point

  **Why Each Reference Matters**:
  - These are the exact functions where `clearEffects()` must be called

  **Acceptance Criteria**:

  ```bash
  # Agent runs:
  grep -n "function clearEffects" /home/marcin/projects/arcanoid/game.js
  # Assert: Returns line number showing function exists

  grep -n "clearEffects()" /home/marcin/projects/arcanoid/game.js
  # Assert: Returns 3+ lines (in restartGame, gameOver, gameWin)
  ```

  **Commit**: YES
  - Message: `feat(powerups): add cleanup on game restart/over/win`
  - Files: `game.js`
  - Pre-commit: None

---

- [x] 6. Verify Complete Powerup System

  **What to do**:
  - Use Playwright browser automation to verify all powerup functionality
  - Open the game at file:///home/marcin/projects/arcanoid/index.html (or serve locally)
  - Start the game
  - Play through destroying multiple bricks to trigger powerup spawns
  - Capture evidence of each powerup type working

  **Must NOT do**:
  - Modify any code
  - Skip any verification step

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Verification task, no code changes
  - **Skills**: `["playwright"]`
    - `playwright`: Required for browser automation and visual verification

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Parallel Group**: Sequential (final task)
  - **Blocks**: None
  - **Blocked By**: Task 5

  **References**:

  **External References**:
  - `/home/marcin/projects/arcanoid/index.html` — Game entry point to open in browser

  **Acceptance Criteria**:

  **Via Playwright browser automation:**

  ```
  1. Navigate to: file:///home/marcin/projects/arcanoid/index.html (or http://localhost if served)
  2. Click: Start Game button
  3. Observe: Game starts, ball moves
  4. Screenshot: .sisyphus/evidence/game-started.png
  
  5. Play game:
     - Control paddle to bounce ball into bricks
     - Destroy 15-20 bricks
  
  6. Verify powerup spawn:
     - Assert: At least 1 colored rectangle (powerup) visible falling at some point
     - Screenshot when powerup visible: .sisyphus/evidence/powerup-falling.png
  
  7. Verify powerup collection (if possible to control):
     - Position paddle under falling powerup
     - Assert: Powerup disappears on contact with paddle
     - Assert: Visual change observed (paddle wider/narrower OR ball speed changed)
  
  8. Verify effect expiration:
     - After collecting powerup, wait ~12 seconds
     - Assert: Paddle/ball returned to normal state
  
  9. Verify game restart clears effects:
     - Collect a powerup (effect active)
     - Click Restart button
     - Assert: Paddle at normal width, ball at normal speed
     - Assert: No powerups falling
  
  10. Final verification screenshot: .sisyphus/evidence/verification-complete.png
  ```

  **Evidence to Capture:**
  - [ ] Screenshot of game with powerup visible falling
  - [ ] Screenshot of paddle in expanded/shrunk state (if collectible)
  - [ ] Screenshot after game restart showing normal state

  **Commit**: NO (verification only)

---

## Commit Strategy

| After Task | Message | Files | Verification |
|------------|---------|-------|--------------|
| 1 | `feat(powerups): add data structures and base values` | game.js | grep commands |
| 2 | `feat(powerups): add 25% spawn chance on brick destruction` | game.js | grep commands |
| 3 | `feat(powerups): add movement, drawing, and paddle collision` | game.js | grep commands |
| 4 | `feat(powerups): add effect application with 10-second frame-based duration` | game.js | grep commands |
| 5 | `feat(powerups): add cleanup on game restart/over/win` | game.js | grep commands |
| 6 | N/A | N/A | Playwright browser |

---

## Success Criteria

### Verification Commands
```bash
# All powerup code exists
grep -c "powerup" /home/marcin/projects/arcanoid/game.js  # Expected: 10+ matches

# Core functions exist
grep -c "function.*owerup" /home/marcin/projects/arcanoid/game.js  # Expected: 3+ (updatePowerups, drawPowerups, applyPowerup, clearEffects)

# Frame-based timing (no setTimeout)
grep "setTimeout" /home/marcin/projects/arcanoid/game.js  # Expected: no matches
grep "framesRemaining" /home/marcin/projects/arcanoid/game.js  # Expected: matches found
```

### Final Checklist
- [x] All 4 powerup types implemented (Expand, Shrink, Slow, Speed)
- [x] Powerups spawn with ~25% chance on brick destruction
- [x] Powerups fall and can be collected by paddle
- [x] Effects last 10 seconds (frame-based, pauses when game paused)
- [x] Same-category collection resets timer
- [x] Opposite-category collection replaces effect
- [x] Game restart clears all effects and powerups
- [x] NO setTimeout/setInterval used (frame counting only)
- [x] NO new files created (all in game.js)
- [x] NO classes or inheritance used
