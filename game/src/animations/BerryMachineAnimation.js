/**
 * BerryMachineAnimation.js
 * ─────────────────────────
 * Self-contained animation that plays the "function machine" demo:
 *   1. N Pecha Berries fade in on the left  (input)
 *   2. Dowsing Machine fades in in the centre
 *   3. Pecha Berries slide into the machine while shrinking
 *   4. M Oran Berries grow out of the machine and fan out to their positions
 *
 * Berries are arranged in a multi-row grid that wraps within the designated
 * area width, so they never escape the canvas border.  The grid solver finds
 * the number of columns that maximises individual berry size given both the
 * horizontal area width and the available vertical height.
 *
 * Usage:
 *   const anim = new BerryMachineAnimation(this);   // inside a Phaser scene
 *   anim.play(3, 9);                                // f(3) = 3² → 9
 *   anim.play(1, 1, () => console.log("done"));     // with optional callback
 */

const ITEMS_BASE =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items";
const PECHA_URL = `${ITEMS_BASE}/pecha-berry.png`;
const ORAN_URL = `${ITEMS_BASE}/oran-berry.png`;
const MACHINE_URL = `${ITEMS_BASE}/dowsing-machine.png`;

// Sprite sizing
const MACHINE_SIZE = 120; // 30 px source × 4
const MAX_BERRY_SIZE = 90; // 30 px source × 3 — slightly smaller for better fit
const MIN_BERRY_SIZE = 12; // smallest we'll ever render
const BERRY_GAP = 6; // px between adjacent berries in the grid

// Area border + label styling
const BORDER_COLOR = 0x7b68ee; // medium purple, matches canvas border
const BORDER_ALPHA = 0.55;
const BORDER_THICKNESS = 2;
const LABEL_FONT_SIZE = "14px";
const LABEL_COLOR = "#1a1a2e";
const LABEL_STROKE = "#ffffff";

// Animation timing (ms)
const FADE_IN_DURATION = 600;
const FEED_DURATION = 900;
const EJECT_DURATION = 700;
const BERRY_STAGGER = 80; // delay between individual berries in phases 3 & 4

export class BerryMachineAnimation {
  /**
   * @param {Phaser.Scene} scene  – The scene to render into
   * @param {object}       [cfg]  – Optional layout overrides
   *
   *   stageY          {number}  Vertical centre of the stage          (default 207)
   *   stageAreaHeight {number}  Total vertical px available for grids (default 280)
   *   machineX        {number}  Horizontal centre of the machine      (default 510)
   *   inputAreaLeft   {number}  Left  bound of input  berry area      (default 255)
   *   inputAreaRight  {number}  Right bound of input  berry area      (default 450)
   *   outputAreaLeft  {number}  Left  bound of output berry area      (default 570)
   *   outputAreaRight {number}  Right bound of output berry area      (default 786)
   */
  constructor(scene, cfg = {}) {
    this.scene = scene;

    this.stageY = cfg.stageY ?? 207;
    this.stageAreaH = cfg.stageAreaHeight ?? 280;
    this.machineX = cfg.machineX ?? 510;
    this.inputLeft = cfg.inputAreaLeft ?? 255;
    this.inputRight = cfg.inputAreaRight ?? 450;
    this.outputLeft = cfg.outputAreaLeft ?? 570;
    this.outputRight = cfg.outputAreaRight ?? 786;

    /** @type {Phaser.GameObjects.DOMElement[]} */
    this._doms = [];

    /** @type {Phaser.GameObjects.GameObject[]} – native Phaser objects (Graphics, Text) */
    this._gameObjects = [];
  }

  // ── Public API ──────────────────────────────────────────────────────────────

  /**
   * Runs the full berry machine animation sequence.
   * Safe to call again mid-run — previous DOM elements are destroyed first.
   *
   * @param {number}   inputCount   Number of Pecha Berries (≥ 1)
   * @param {number}   outputCount  Number of Oran Berries  (≥ 1)
   * @param {Function} [onComplete] Called after the last Oran Berry settles
   */
  play(inputCount, outputCount, onComplete = null) {
    this._cleanup();

    const inputLayout = this._calcLayout(
      inputCount,
      this.inputLeft,
      this.inputRight,
    );
    const outputLayout = this._calcLayout(
      outputCount,
      this.outputLeft,
      this.outputRight,
    );

    // ── Area borders and count labels (drawn immediately) ────────────────────
    this._drawAreaBorder(inputLayout.bounds);
    this._drawAreaBorder(outputLayout.bounds);
    this._drawCountLabel(inputCount, inputLayout.bounds);
    this._drawCountLabel(outputCount, outputLayout.bounds);

    // ── Phase 1: Input berries fade in ───────────────────────────────────────
    const inputDoms = inputLayout.positions.map((pos) =>
      this._spawnBerry(PECHA_URL, inputLayout.size, pos.x, pos.y),
    );

    this._fadeInAll(inputDoms, FADE_IN_DURATION, () => {
      // ── Phase 2: Dowsing Machine fades in ───────────────────────────────
      const machineDom = this._spawnMachine();

      this._fadeInAll([machineDom], FADE_IN_DURATION, () => {
        // ── Phase 3: Input berries feed into machine ─────────────────────
        this._feedIntoMachine(inputDoms, () => {
          // ── Phase 4: Output berries eject from machine ─────────────────
          this._ejectFromMachine(outputLayout, onComplete);
        });
      });
    });
  }

  // ── Layout helpers ──────────────────────────────────────────────────────────

  /**
   * Finds the column count that maximises individual berry size while keeping
   * the full grid inside [areaLeft, areaRight] × stageAreaH, then returns the
   * pixel-centre {x, y} for every berry.
   *
   * Algorithm
   * ─────────
   * For each candidate `perRow` from 1 to count:
   *   • sizeByW = largest berry that fits `perRow` columns in the area width
   *   • numRows = ⌈count / perRow⌉
   *   • sizeByH = largest berry that fits `numRows` rows in the available height
   *   • candidate size = min(sizeByW, sizeByH), clamped to [MIN, MAX]
   * Pick the perRow that gives the largest candidate size.
   *
   * Each row is centred independently (important when the last row is shorter).
   * The entire grid is centred vertically around this.stageY.
   *
   * @param  {number} count
   * @param  {number} areaLeft
   * @param  {number} areaRight
   * @returns {{ size: number, positions: Array<{x:number, y:number}> }}
   */
  _calcLayout(count, areaLeft, areaRight) {
    const areaW = areaRight - areaLeft;
    const availH = this.stageAreaH;
    const cy = this.stageY;

    // ── Step 1: find the perRow value that maximises berry size ──────────────
    let bestSize = MIN_BERRY_SIZE;
    let bestPerRow = 1;

    for (let perRow = 1; perRow <= count; perRow++) {
      const numRows = Math.ceil(count / perRow);

      const sizeByW = (areaW - BERRY_GAP * (perRow - 1)) / perRow;
      const sizeByH = (availH - BERRY_GAP * (numRows - 1)) / numRows;

      const size = Math.max(
        MIN_BERRY_SIZE,
        Math.min(MAX_BERRY_SIZE, Math.floor(Math.min(sizeByW, sizeByH))),
      );

      if (size > bestSize) {
        bestSize = size;
        bestPerRow = perRow;
      }
    }

    // ── Step 2: compute {x, y} centre for every berry ────────────────────────
    const size = bestSize;
    const perRow = bestPerRow;
    const numRows = Math.ceil(count / perRow);

    // Vertically centre the whole grid around cy
    const totalH = numRows * size + (numRows - 1) * BERRY_GAP;
    const topRowCy = cy - totalH / 2 + size / 2;

    const positions = [];

    for (let i = 0; i < count; i++) {
      const row = Math.floor(i / perRow);
      const col = i % perRow;

      // Last row may contain fewer than perRow berries — centre it independently
      const berriesInRow =
        row === numRows - 1 && count % perRow !== 0 ? count % perRow : perRow;

      const rowTotalW = berriesInRow * size + (berriesInRow - 1) * BERRY_GAP;
      const rowStartCx = areaLeft + (areaW - rowTotalW) / 2 + size / 2;

      positions.push({
        x: Math.round(rowStartCx + col * (size + BERRY_GAP)),
        y: Math.round(topRowCy + row * (size + BERRY_GAP)),
      });
    }

    // ── Step 3: compute exact bounding box from actual berry centres ──────────
    // Each berry occupies [centre - size/2, centre + size/2], so the grid's
    // pixel extent is min(x) - half to max(x) + half in each axis.
    const minX = Math.min(...positions.map((p) => p.x)) - size / 2;
    const maxX = Math.max(...positions.map((p) => p.x)) + size / 2;
    const minY = Math.min(...positions.map((p) => p.y)) - size / 2;
    const maxY = Math.max(...positions.map((p) => p.y)) + size / 2;

    const bounds = { x: minX, y: minY, w: maxX - minX, h: maxY - minY };

    return { size, positions, bounds };
  }

  // ── Area decorations ────────────────────────────────────────────────────────

  /**
   * Draws a rectangular border tightly around the actual berry grid.
   * @param {{ x, y, w, h }} bounds  – pixel-exact bounding box from _calcLayout
   */
  _drawAreaBorder({ x, y, w, h }) {
    const PAD = 4; // small inset so the border doesn't clip berry edges
    const g = this.scene.add.graphics();
    g.lineStyle(BORDER_THICKNESS, BORDER_COLOR, BORDER_ALPHA);
    g.strokeRect(x - PAD, y - PAD, w + PAD * 2, h + PAD * 2);
    this._gameObjects.push(g);
  }

  /**
   * Draws a count number (Press Start 2P) centred just below the berry grid.
   * @param {number}          count
   * @param {{ x, y, w, h }} bounds  – pixel-exact bounding box from _calcLayout
   */
  _drawCountLabel(count, { x, y, w, h }) {
    const cx = x + w / 2;
    const labelY = y + h + 10;

    const text = this.scene.add
      .text(cx, labelY, `${count}`, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: LABEL_FONT_SIZE,
        color: LABEL_COLOR,
        stroke: LABEL_STROKE,
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0);

    this._gameObjects.push(text);
  }

  // ── DOM factories ───────────────────────────────────────────────────────────

  /** Creates a pixelated <img> at the given CSS size. */
  _makeImg(src, size) {
    const img = document.createElement("img");
    img.src = src;
    img.style.imageRendering = "pixelated";
    img.style.width = `${size}px`;
    img.style.height = `${size}px`;
    return img;
  }

  /**
   * Wraps a berry <img> in a Phaser DOMElement, starts invisible.
   * Pushed into this._doms for automatic cleanup.
   */
  _spawnBerry(src, size, x, y) {
    const img = this._makeImg(src, size);
    const dom = this.scene.add.dom(x, y, img);
    dom.setAlpha(0);
    this._doms.push(dom);
    return dom;
  }

  /** Creates the Dowsing Machine DOM element at the machine's centre. */
  _spawnMachine() {
    const img = this._makeImg(MACHINE_URL, MACHINE_SIZE);
    const dom = this.scene.add.dom(this.machineX, this.stageY, img);
    dom.setAlpha(0);
    this._doms.push(dom);
    return dom;
  }

  // ── Tween helpers ───────────────────────────────────────────────────────────

  /**
   * Fades every DOM element in `doms` to alpha 1 simultaneously.
   * Fires `onComplete` once the last one finishes.
   */
  _fadeInAll(doms, duration, onComplete) {
    let remaining = doms.length;

    doms.forEach((dom) => {
      this.scene.tweens.add({
        targets: dom,
        alpha: 1,
        duration,
        ease: "Linear",
        onComplete: () => {
          remaining--;
          if (remaining === 0 && onComplete) onComplete();
        },
      });
    });
  }

  // ── Animation phases ────────────────────────────────────────────────────────

  /**
   * Phase 3 — each input berry slides from its grid position toward the
   * machine centre (machineX, stageY) while shrinking via CSS transform.
   * Berries are staggered.  Fires `onComplete` after the last one vanishes.
   */
  _feedIntoMachine(inputDoms, onComplete) {
    let remaining = inputDoms.length;

    inputDoms.forEach((dom, i) => {
      const delay = i * BERRY_STAGGER;

      // Converge on the machine centre from any row/column position
      this.scene.tweens.add({
        targets: dom,
        x: this.machineX,
        y: this.stageY,
        delay,
        duration: FEED_DURATION,
        ease: "Sine.easeIn",
      });

      // Shrink via CSS transform — keeps Phaser's DOMElement centering stable
      this.scene.tweens.addCounter({
        from: 1,
        to: 0,
        delay,
        duration: FEED_DURATION,
        ease: "Sine.easeIn",
        onUpdate: (tween) => {
          if (dom?.node) {
            dom.node.style.transform = `scale(${tween.getValue()})`;
          }
        },
        onComplete: () => {
          dom.destroy();
          remaining--;
          if (remaining === 0 && onComplete) onComplete();
        },
      });
    });
  }

  /**
   * Phase 4 — output Oran Berries spawn at the machine centre (scale 0),
   * grow with a bouncy overshoot, and simultaneously fan out to their {x, y}
   * grid positions.  Berries are staggered.  Fires `onComplete` after the
   * last one settles.
   */
  _ejectFromMachine({ size, positions }, onComplete) {
    let remaining = positions.length;

    positions.forEach((pos, i) => {
      const delay = i * BERRY_STAGGER;

      // Spawn at machine centre, visually hidden via CSS transform
      const img = this._makeImg(ORAN_URL, size);
      img.style.transform = "scale(0)";
      const dom = this.scene.add.dom(this.machineX, this.stageY, img);
      this._doms.push(dom);

      // Grow from 0 → 1 with a bouncy overshoot
      this.scene.tweens.addCounter({
        from: 0,
        to: 1,
        delay,
        duration: EJECT_DURATION,
        ease: "Back.easeOut",
        onUpdate: (tween) => {
          if (dom?.node) {
            dom.node.style.transform = `scale(${tween.getValue()})`;
          }
        },
        onComplete: () => {
          remaining--;
          if (remaining === 0 && onComplete) onComplete();
        },
      });

      // Fan out to final grid position (x and y)
      this.scene.tweens.add({
        targets: dom,
        x: pos.x,
        y: pos.y,
        delay,
        duration: EJECT_DURATION,
        ease: "Power2.easeOut",
      });
    });
  }

  // ── Cleanup ─────────────────────────────────────────────────────────────────

  /**
   * Destroys all DOM elements created by this instance.
   * Called automatically at the start of each play() invocation.
   */
  _cleanup() {
    this._doms.forEach((dom) => {
      if (dom?.active) dom.destroy();
    });
    this._doms = [];

    this._gameObjects.forEach((obj) => {
      if (obj?.active) obj.destroy();
    });
    this._gameObjects = [];
  }
}
