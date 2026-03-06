class MenuScene extends Phaser.Scene {
    constructor() {
        super({ key: 'MenuScene' });
    }

    create() {
        const W = this.cameras.main.width;
        const H = this.cameras.main.height;

        // Dark background with vignette
        this.add.rectangle(W / 2, H / 2, W, H, 0x0d0d0d);

        // Decorative dungeon-like border
        const border = this.add.graphics();
        border.lineStyle(3, 0x2a2a2a, 1);
        border.strokeRect(20, 20, W - 40, H - 40);
        border.lineStyle(1, 0x3a3a3a, 0.5);
        border.strokeRect(25, 25, W - 50, H - 50);

        // Corner decorations
        this._drawCorner(border, 20, 20, 1, 1);
        this._drawCorner(border, W - 20, 20, -1, 1);
        this._drawCorner(border, 20, H - 20, 1, -1);
        this._drawCorner(border, W - 20, H - 20, -1, -1);

        // Title
        const title = this.add.text(W / 2, H * 0.22, 'DUNGEON', {
            fontSize: '64px',
            fontFamily: 'monospace',
            color: '#8b0000',
            stroke: '#000000',
            strokeThickness: 6
        }).setOrigin(0.5);

        const subtitle = this.add.text(W / 2, H * 0.34, 'C R A W L E R', {
            fontSize: '28px',
            fontFamily: 'monospace',
            color: '#555555',
            letterSpacing: 12,
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        // Tagline
        this.add.text(W / 2, H * 0.44, 'Descend. Survive. Perish.', {
            fontSize: '14px',
            fontFamily: 'monospace',
            color: '#444444',
            fontStyle: 'italic'
        }).setOrigin(0.5);

        // Instructions
        const instrStyle = { fontSize: '13px', fontFamily: 'monospace', color: '#666666' };
        const lines = [
            'WASD / Arrow Keys  -  Move',
            'SPACE / bump enemy  -  Attack',
            'E  -  Pick up item',
            'ESC  -  Pause',
            '',
            '5 Floors. Permadeath. No mercy.'
        ];
        lines.forEach((line, i) => {
            this.add.text(W / 2, H * 0.56 + i * 20, line, instrStyle).setOrigin(0.5);
        });

        // Start button
        const startBg = this.add.rectangle(W / 2, H * 0.84, 200, 44, 0x1a0000);
        const startBorder = this.add.graphics();
        startBorder.lineStyle(2, 0x8b0000, 1);
        startBorder.strokeRect(W / 2 - 100, H * 0.84 - 22, 200, 44);

        const startText = this.add.text(W / 2, H * 0.84, '[ DESCEND ]', {
            fontSize: '20px',
            fontFamily: 'monospace',
            color: '#cc2222'
        }).setOrigin(0.5);

        // Blink animation
        this.tweens.add({
            targets: startText,
            alpha: 0.3,
            duration: 700,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        // Input: any key or click
        this.input.keyboard.on('keydown', () => this._startGame());
        this.input.on('pointerdown', () => this._startGame());

        // Subtle title glow pulse
        this.tweens.add({
            targets: title,
            alpha: 0.7,
            duration: 1500,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
    }

    _drawCorner(g, x, y, sx, sy) {
        g.lineStyle(2, 0x8b0000, 0.8);
        g.lineBetween(x, y, x + sx * 20, y);
        g.lineBetween(x, y, x, y + sy * 20);
    }

    _startGame() {
        // Prevent multiple triggers
        this.input.keyboard.removeAllListeners();
        this.input.removeAllListeners();

        this.cameras.main.fade(500, 0, 0, 0);
        this.time.delayedCall(500, () => {
            this.scene.start('GameScene', { floor: 1 });
        });
    }
}
