const GAME_CONFIG = {
    type: Phaser.AUTO,
    width: 1024,
    height: 768,
    backgroundColor: '#0d0d0d',
    scene: [BootScene, MenuScene, GameScene, GameOverScene],
    pixelArt: true,
    roundPixels: true
};

const game = new Phaser.Game(GAME_CONFIG);
