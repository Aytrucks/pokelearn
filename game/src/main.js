import Phaser from "phaser";
import GameScene from "./scenes/GameScene.js";
import LessonScene from "./scenes/LessonScene.js";

const config = {
  type: Phaser.AUTO,
  width: 800,
  height: 600,
  parent: "game-container",
  backgroundColor: "#1a1a2e",

  dom: {
    createContainer: true,
  },

  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },

  scene: [GameScene, LessonScene],
};

new Phaser.Game(config);
