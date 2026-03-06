class GameOverScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameOverScene' });
    }

    init(data) {
        this.floor = data.floor || 1;
        this.win = data.win || false;
    }

    create() {
        const W = this.cameras.main.width;
        const H = this.cameras.main.height;

        // Background
        this.add.rectangle(W / 2, H / 2, W, H, this.win ? 0x050010 : 0x0d0000);

        if (this.win) {
            this._buildWinScreen(W, H);
        } else {
            this._buildDeathScreen(W, H);
        }

        // Fade in
        this.cameras.main.fadeIn(600, 0, 0, 0);
    }

    _buildDeathScreen(W, H) {
        // Blood drip effect (static decorative)
        const g = this.add.graphics();
        g.fillStyle(0x8b0000, 0.6);
        for (let i = 0; i < 8; i++) {
            const dx = 80 + i * (W / 8);
            const len = 30 + Math.random() * 80;
            g.fillRect(dx - 3, 0, 6, len);
            g.fillCircle(dx, len, 8);
        }

        // YOU DIED
        const died = this.add.text(W / 2, H * 0.3, 'YOU DIED', {
            fontSize: '72px',
            fontFamily: 'monospace',
            color: '#8b0000',
            stroke: '#000000',
            strokeThickness: 8
        }).setOrigin(0.5).setAlpha(0);

        this.tweens.add({
            targets: died,
            alpha: 1,
            duration: 1200,
            ease: 'Cubic.easeIn'
        });

        this.add.text(W / 2, H * 0.5, `Reached Floor ${this.floor}`, {
            fontSize: '22px', fontFamily: 'monospace', color: '#666666'
        }).setOrigin(0.5);

        this.add.text(W / 2, H * 0.58, 'The dungeon claims another soul.', {
            fontSize: '14px', fontFamily: 'monospace', color: '#442222',
            fontStyle: 'italic'
        }).setOrigin(0.5);

        this._buildButtons(W, H);
    }

    _buildWinScreen(W, H) {
        // Star particles
        const g = this.add.graphics();
        g.fillStyle(0x6600cc, 0.4);
        for (let i = 0; i < 20; i++) {
            g.fillCircle(Math.random() * W, Math.random() * H, 2 + Math.random() * 4);
        }

        const won = this.add.text(W / 2, H * 0.28, 'VICTORY', {
            fontSize: '72px',
            fontFamily: 'monospace',
            color: '#aa00ff',
            stroke: '#000000',
            strokeThickness: 8
        }).setOrigin(0.5).setAlpha(0);

        this.tweens.add({
            targets: won,
            alpha: 1,
            duration: 1500,
            ease: 'Cubic.easeIn'
        });

        this.add.text(W / 2, H * 0.44, 'The Shadow Wraith is vanquished!', {
            fontSize: '20px', fontFamily: 'monospace', color: '#8855cc'
        }).setOrigin(0.5);

        this.add.text(W / 2, H * 0.52, 'You have conquered all 5 floors.', {
            fontSize: '16px', fontFamily: 'monospace', color: '#665588'
        }).setOrigin(0.5);

        this.add.text(W / 2, H * 0.6, 'Legend will remember your descent.', {
            fontSize: '13px', fontFamily: 'monospace', color: '#443355',
            fontStyle: 'italic'
        }).setOrigin(0.5);

        this._buildButtons(W, H);
    }

    _buildButtons(W, H) {
        // Play Again
        const btn1Bg = this.add.rectangle(W / 2 - 110, H * 0.78, 180, 42, 0x1a0000);
        const btn1Border = this.add.graphics();
        btn1Border.lineStyle(2, 0x8b0000, 1);
        btn1Border.strokeRect(W / 2 - 200, H * 0.78 - 21, 180, 42);
        const btn1 = this.add.text(W / 2 - 110, H * 0.78, '[ PLAY AGAIN ]', {
            fontSize: '16px', fontFamily: 'monospace', color: '#cc2222'
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        // Main Menu
        const btn2Bg = this.add.rectangle(W / 2 + 110, H * 0.78, 180, 42, 0x0d0d1a);
        const btn2Border = this.add.graphics();
        btn2Border.lineStyle(2, 0x333366, 1);
        btn2Border.strokeRect(W / 2 + 20, H * 0.78 - 21, 180, 42);
        const btn2 = this.add.text(W / 2 + 110, H * 0.78, '[ MAIN MENU ]', {
            fontSize: '16px', fontFamily: 'monospace', color: '#4444cc'
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        btn1.on('pointerover', () => btn1.setColor('#ff4444'));
        btn1.on('pointerout', () => btn1.setColor('#cc2222'));
        btn1.on('pointerdown', () => this._restart());

        btn2.on('pointerover', () => btn2.setColor('#6666ff'));
        btn2.on('pointerout', () => btn2.setColor('#4444cc'));
        btn2.on('pointerdown', () => this._mainMenu());

        // Keyboard shortcut
        this.input.keyboard.once('keydown-R', () => this._restart());
        this.input.keyboard.once('keydown-M', () => this._mainMenu());

        this.add.text(W / 2, H * 0.87, 'R - Restart    M - Menu', {
            fontSize: '11px', fontFamily: 'monospace', color: '#333333'
        }).setOrigin(0.5);
    }

    _restart() {
        this.cameras.main.fade(400, 0, 0, 0);
        this.time.delayedCall(450, () => {
            this.scene.start('GameScene', { floor: 1 });
        });
    }

    _mainMenu() {
        this.cameras.main.fade(400, 0, 0, 0);
        this.time.delayedCall(450, () => {
            this.scene.start('MenuScene');
        });
    }
}
