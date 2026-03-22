import Phaser from "phaser";

const SQUIRTLE_SPRITE_URL =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/7.gif";

// Scale factor applied to the raw 96x96 sprite
const SPRITE_SCALE = 1;

// Colours
const COL_BG = 0x1a1a2e;
const COL_BORDER = 0x7b68ee; // medium purple
const COL_BTN_IDLE = 0x3a3a6e;
const COL_BTN_HOVER = 0x5a5aae;
const COL_BTN_PRESS = 0x2a2a5e;

export default class GameScene extends Phaser.Scene {
  constructor() {
    super("GameScene");
  }

  create() {
    const { width, height } = this.scale;

    this.createBackground(width, height);
    this.createBorder(width, height);
    this.createSquirtleGroup(width, height);
  }

  // ---------------------------------------------------------------------------
  // Background
  // ---------------------------------------------------------------------------

  createBackground(width, height) {
    this.add.rectangle(0, 0, width, height, COL_BG).setOrigin(0, 0);
  }

  // ---------------------------------------------------------------------------
  // Border
  // ---------------------------------------------------------------------------

  createBorder(width, height) {
    const g = this.add.graphics();
    g.lineStyle(3, COL_BORDER, 1);
    g.strokeRect(14, 14, width - 28, height - 28);
  }

  // ---------------------------------------------------------------------------
  // Squirtle + label + start button — grouped and centered on canvas
  // ---------------------------------------------------------------------------

  createSquirtleGroup(width, height) {
    const spriteSize = 96 * SPRITE_SCALE; // 192 px
    const labelGap = 48; // gap between sprite bottom and label
    const labelHeight = 22; // approximate rendered height of label
    const btnGapY = 32; // gap between label bottom and button
    const btnW = 200;
    const btnH = 48;

    const groupHeight = spriteSize + labelGap + labelHeight + btnGapY + btnH;
    const groupTop = (height - groupHeight) / 2;

    // --- Squirtle sprite (DOM <img> so the GIF animates natively) ---
    const img = document.createElement("img");
    img.src = SQUIRTLE_SPRITE_URL;
    img.style.imageRendering = "pixelated";
    img.style.width = `${spriteSize}px`;
    img.style.height = `${spriteSize}px`;

    const spriteY = groupTop + spriteSize / 2;
    this.add.dom(width / 2 - 50, spriteY, img);

    // --- "Prof. Squirtle" label ---
    const labelY = groupTop + spriteSize + labelGap;
    this.add
      .text(width / 2, labelY, "Prof. Squirtle", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "16px",
        color: "#ffffff",
        stroke: "#000000",
        strokeThickness: 4,
        align: "center",
      })
      .setOrigin(0.5, 0);

    // --- Start button ---
    const btnX = width / 2;
    const btnY = labelY + labelHeight + btnGapY + btnH / 2;

    this.createStartButton(btnX, btnY, btnW, btnH);
  }

  // ---------------------------------------------------------------------------
  // Start button (Phaser-native graphics + text, interactive)
  // ---------------------------------------------------------------------------

  createStartButton(cx, cy, w, h) {
    const bg = this.add.graphics();

    const draw = (color) => {
      bg.clear();
      bg.fillStyle(color, 1);
      bg.fillRoundedRect(cx - w / 2, cy - h / 2, w, h, 8);
      bg.lineStyle(2, COL_BORDER, 1);
      bg.strokeRoundedRect(cx - w / 2, cy - h / 2, w, h, 8);
    };

    draw(COL_BTN_IDLE);

    const label = this.add
      .text(cx, cy, "START", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "16px",
        color: "#ffffff",
        stroke: "#000000",
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0.5);

    // Make the background graphics interactive via a hit-zone rectangle
    const hitZone = this.add
      .rectangle(cx, cy, w, h)
      .setInteractive({ useHandCursor: true });

    hitZone.on("pointerover", () => draw(COL_BTN_HOVER));
    hitZone.on("pointerout", () => draw(COL_BTN_IDLE));
    hitZone.on("pointerdown", () => draw(COL_BTN_PRESS));
    hitZone.on("pointerup", () => {
      this.scene.start("LessonScene");
    });
  }
}
