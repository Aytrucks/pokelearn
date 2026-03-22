import Phaser from "phaser";
import { BerryMachineAnimation } from "../animations/BerryMachineAnimation.js";

// ── Sprite URLs ───────────────────────────────────────────────────────────────
const SQUIRTLE_URL =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/7.gif";

const PECHA_BERRY_URL =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/pecha-berry.png";

// ── Sprite scales ─────────────────────────────────────────────────────────────
const SPRITE_SCALE = 2; // 96 px source × 2 = 192 px

// ── Palette ───────────────────────────────────────────────────────────────────
const COL_BG = 0xf5f0e8;
const COL_CANVAS_BORDER = 0x7b68ee;
const COL_BTN_IDLE = 0x3a3a6e;
const COL_BTN_HOVER = 0x5a5aae;
const COL_BTN_PRESS = 0x2a2a5e;

// ── Dialogue box ──────────────────────────────────────────────────────────────
const BOX_X = 20;
const BOX_Y = 415;
const BOX_W = 760;
const BOX_H = 165;
const BOX_RADIUS = 10;
const COL_BOX_FILL = 0xffffff;
const COL_BOX_TEAL = 0x68b8c8;
const COL_BOX_DARK = 0x1a1a2e;

// ── Back button ───────────────────────────────────────────────────────────────
const BACK_W = 120;
const BACK_H = 36;
const BACK_PAD = 20;

// ── Stage layout ──────────────────────────────────────────────────────────────
// STAGE_Y is the vertical centre of the area above the dialogue box.
// PECHA_X is where the single preview berry sits during the lesson.
const STAGE_Y = Math.floor(BOX_Y / 2); // 207
const PECHA_X = 340;

// ── Dialogue data ─────────────────────────────────────────────────────────────
// final: true  →  hide the ▼ arrow and trigger the math animation
const DIALOGUES = [
  {
    speaker: "PROF. SQUIRTLE",
    text: "Welcome, young trainer! I am Prof. Squirtle. Today, we explore one of mathematics' most powerful ideas — FUNCTIONS!",
  },
  {
    speaker: "PROF. SQUIRTLE",
    text: "A function is like a Berry Machine. You drop some berries in one end, and a different number of berries pops out the other.",
  },
  {
    speaker: "PROF. SQUIRTLE",
    text: "The machine always follows a RULE. That rule IS the function. Same input always gives the same output. No surprises.",
  },
  {
    speaker: "PROF. SQUIRTLE",
    text: "Today's machine follows the rule: f(x) = x squared. We call this the SQUARING MACHINE.",
  },
  {
    speaker: "PROF. SQUIRTLE",
    text: "Drop in 3 Pecha Berries. The machine multiplies 3 by itself... 3 x 3 = 9. Out pop 9 Oran Berries!",
  },
  {
    speaker: "PROF. SQUIRTLE",
    text: "The INPUT was 3. The OUTPUT was 9. The function transformed your berries according to its rule: x squared.",
  },
  {
    speaker: "PROF. SQUIRTLE",
    text: "Try any number! Put in 5 berries... 5 x 5 = 25 berries out. Put in 1 berry... 1 x 1 = 1 berry out. The rule never changes.",
  },
  {
    speaker: "PROF. SQUIRTLE",
    text: "Now — let me show you the Squaring Machine in action. Watch the berries carefully, young trainer!",
  },
  {
    speaker: "PROF. SQUIRTLE",
    text: "[ PAUSE FOR MATH ANIMATION ]",
    final: true,
  },
];

// ─────────────────────────────────────────────────────────────────────────────
export default class LessonScene extends Phaser.Scene {
  constructor() {
    super("LessonScene");
  }

  create() {
    const { width, height } = this.scale;

    // Reset all state on every scene start
    this.currentIndex = 0;
    this.pechaBerryDom = null;
    this.pechaTween = null;

    // Berry machine animation — f(3) = 3² = 9
    this.berryMachineAnim = new BerryMachineAnimation(this, {
      stageY: STAGE_Y,
    });

    this.createBackground(width, height);
    this.createCanvasBorder(width, height);
    this.createBackButton();
    this.createSquirtle();
    this.createPechaBerry();
    this.createDialogueBox();
    this.createDialogueText();
    this.createContinueIndicator();

    this.showDialogue(0);

    this.input.on("pointerdown", () => this.advanceDialogue());
    this.input.keyboard.on("keydown-SPACE", () => this.advanceDialogue());
    this.input.keyboard.on("keydown-ENTER", () => this.advanceDialogue());
  }

  // ── Background ───────────────────────────────────────────────────────────────

  createBackground(width, height) {
    this.add.rectangle(0, 0, width, height, COL_BG).setOrigin(0, 0);
  }

  // ── Canvas border ────────────────────────────────────────────────────────────

  createCanvasBorder(width, height) {
    const g = this.add.graphics();
    g.lineStyle(3, COL_CANVAS_BORDER, 1);
    g.strokeRect(14, 14, width - 28, height - 28);
  }

  // ── Back button (top-left corner) ────────────────────────────────────────────

  createBackButton() {
    const cx = BACK_PAD + BACK_W / 2;
    const cy = BACK_PAD + BACK_H / 2;
    const bg = this.add.graphics();

    const draw = (color) => {
      bg.clear();
      bg.fillStyle(color, 1);
      bg.fillRoundedRect(cx - BACK_W / 2, cy - BACK_H / 2, BACK_W, BACK_H, 6);
      bg.lineStyle(2, COL_CANVAS_BORDER, 1);
      bg.strokeRoundedRect(cx - BACK_W / 2, cy - BACK_H / 2, BACK_W, BACK_H, 6);
    };

    draw(COL_BTN_IDLE);

    this.add
      .text(cx, cy, "< BACK", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "11px",
        color: "#ffffff",
        stroke: "#000000",
        strokeThickness: 2,
      })
      .setOrigin(0.5, 0.5);

    const hit = this.add
      .rectangle(cx, cy, BACK_W, BACK_H)
      .setInteractive({ useHandCursor: true });

    hit.on("pointerover", () => draw(COL_BTN_HOVER));
    hit.on("pointerout", () => draw(COL_BTN_IDLE));
    hit.on("pointerdown", () => draw(COL_BTN_PRESS));
    hit.on("pointerup", () => this.scene.start("GameScene"));
  }

  // ── Squirtle (DOM <img> so the GIF animates natively) ────────────────────────

  createSquirtle() {
    const size = 96 * SPRITE_SCALE; // 192 px
    const img = document.createElement("img");
    img.src = SQUIRTLE_URL;
    img.style.imageRendering = "pixelated";
    img.style.width = `${size}px`;
    img.style.height = `${size}px`;
    this.add.dom(155, STAGE_Y, img);
  }

  // ── Preview Pecha Berry ───────────────────────────────────────────────────────
  // A single berry that fades in and oscillates during the lesson dialogue.
  // Destroyed and replaced by BerryMachineAnimation when the final slide fires.

  createPechaBerry() {
    const size = 120; // 30 px source × 4
    const img = document.createElement("img");
    img.src = PECHA_BERRY_URL;
    img.style.imageRendering = "pixelated";
    img.style.width = `${size}px`;
    img.style.height = `${size}px`;

    const dom = this.add.dom(PECHA_X, STAGE_Y, img);
    dom.setAlpha(0);
    this.pechaBerryDom = dom;

    // Phase 1 — fade in
    this.tweens.add({
      targets: dom,
      alpha: 1,
      duration: 700,
      ease: "Linear",
      onComplete: () => {
        // Phase 2 — gentle ±10 px oscillation; stored so we can stop it later
        this.pechaTween = this.tweens.add({
          targets: dom,
          x: { from: PECHA_X - 10, to: PECHA_X + 10 },
          duration: 500,
          ease: "Sine.easeInOut",
          yoyo: true,
          repeat: 9, // 10 half-cycles × 500 ms = 5 000 ms
        });
      },
    });
  }

  // ── Dialogue box (Pokémon BW-style) ──────────────────────────────────────────

  createDialogueBox() {
    const g = this.add.graphics();

    g.fillStyle(COL_BOX_FILL, 1);
    g.fillRoundedRect(BOX_X, BOX_Y, BOX_W, BOX_H, BOX_RADIUS);

    g.lineStyle(4, COL_BOX_TEAL, 1);
    g.strokeRoundedRect(
      BOX_X + 4,
      BOX_Y + 4,
      BOX_W - 8,
      BOX_H - 8,
      BOX_RADIUS - 2,
    );

    g.lineStyle(2, COL_BOX_DARK, 1);
    g.strokeRoundedRect(BOX_X, BOX_Y, BOX_W, BOX_H, BOX_RADIUS);
  }

  // ── Text objects inside the dialogue box ─────────────────────────────────────

  createDialogueText() {
    const textX = BOX_X + 18;

    this.speakerText = this.add.text(textX, BOX_Y + 13, "", {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: "11px",
      color: "#1a1a2e",
    });

    // Thin separator line
    const sep = this.add.graphics();
    sep.lineStyle(1, 0xaaaaaa, 1);
    sep.lineBetween(BOX_X + 14, BOX_Y + 35, BOX_X + BOX_W - 14, BOX_Y + 35);

    this.bodyText = this.add.text(textX, BOX_Y + 44, "", {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: "10px",
      color: "#1a1a2e",
      wordWrap: { width: BOX_W - 48, useAdvancedWrap: true },
      lineSpacing: 8,
    });
  }

  // ── Blinking ▼ continue indicator ────────────────────────────────────────────

  createContinueIndicator() {
    this.continueArrow = this.add
      .text(BOX_X + BOX_W - 26, BOX_Y + BOX_H - 22, "▼", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "12px",
        color: "#1a1a2e",
      })
      .setOrigin(0.5, 0.5);

    this.tweens.add({
      targets: this.continueArrow,
      alpha: 0,
      duration: 500,
      ease: "Linear",
      yoyo: true,
      repeat: -1,
    });
  }

  // ── Dialogue control ─────────────────────────────────────────────────────────

  showDialogue(index) {
    const d = DIALOGUES[index];
    this.speakerText.setText(d.speaker);
    this.bodyText.setText(d.text);
    this.continueArrow.setVisible(!d.final);

    if (d.final) {
      this._startMathAnimation();
    }
  }

  advanceDialogue() {
    if (DIALOGUES[this.currentIndex].final) return;
    this.currentIndex++;
    this.showDialogue(this.currentIndex);
  }

  // ── Math animation trigger ────────────────────────────────────────────────────
  // Cleans up the preview berry, then delegates entirely to BerryMachineAnimation.

  _startMathAnimation() {
    // Stop and discard the oscillation tween
    if (this.pechaTween) {
      this.pechaTween.stop();
      this.pechaTween = null;
    }

    // Destroy the preview berry — BerryMachineAnimation spawns its own
    if (this.pechaBerryDom) {
      this.pechaBerryDom.destroy();
      this.pechaBerryDom = null;
    }

    // f(3) = 3² = 9  →  3 Pecha Berries in, 9 Oran Berries out
    this.berryMachineAnim.play(3, 9);
  }
}
