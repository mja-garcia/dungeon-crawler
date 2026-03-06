class UISystem {
    constructor(scene) {
        this.scene = scene;
        this.logLines = [];
        this.maxLogLines = 5;
        this._build();
    }

    _build() {
        const cam = this.scene.cameras.main;
        const W = cam.width;
        const H = cam.height;

        // Container for all UI elements (fixed to screen)
        this.container = this.scene.add.container(0, 0).setDepth(100).setScrollFactor(0);

        // -- Top-left: HP bar --
        this.hpBg = this.scene.add.graphics().setScrollFactor(0).setDepth(100);
        this.hpFill = this.scene.add.graphics().setScrollFactor(0).setDepth(101);
        this.hpText = this.scene.add.text(14, 12, 'HP', {
            fontSize: '12px', fontFamily: 'monospace', color: '#cc4444'
        }).setScrollFactor(0).setDepth(102);

        // Floor counter
        this.floorText = this.scene.add.text(W / 2, 12, 'Floor 1', {
            fontSize: '16px', fontFamily: 'monospace', color: '#aaaaaa',
            stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(102);

        // Stats text (top right)
        this.statsText = this.scene.add.text(W - 10, 12, '', {
            fontSize: '11px', fontFamily: 'monospace', color: '#888888',
            align: 'right'
        }).setOrigin(1, 0).setScrollFactor(0).setDepth(102);

        // -- Bottom: combat log --
        this.logBg = this.scene.add.graphics().setScrollFactor(0).setDepth(100);
        this.logBg.fillStyle(0x000000, 0.65);
        this.logBg.fillRect(0, H - 100, W, 100);

        this.logTexts = [];
        for (let i = 0; i < this.maxLogLines; i++) {
            const t = this.scene.add.text(10, H - 95 + i * 18, '', {
                fontSize: '12px', fontFamily: 'monospace', color: '#aaaaaa',
                stroke: '#000000', strokeThickness: 2
            }).setScrollFactor(0).setDepth(102);
            this.logTexts.push(t);
        }

        // Controls hint
        this.scene.add.text(W - 10, H - 20, 'WASD: move  SPACE: attack  E: pickup  ESC: pause', {
            fontSize: '10px', fontFamily: 'monospace', color: '#555555'
        }).setOrigin(1, 1).setScrollFactor(0).setDepth(102);

        // Pause overlay
        this.pauseOverlay = this.scene.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.7)
            .setScrollFactor(0).setDepth(200).setVisible(false);
        this.pauseText = this.scene.add.text(W / 2, H / 2, 'PAUSED\n\nESC to resume', {
            fontSize: '28px', fontFamily: 'monospace', color: '#cccccc',
            align: 'center', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setScrollFactor(0).setDepth(201).setVisible(false);

        // Inventory display
        this.inventoryText = this.scene.add.text(W - 10, 60, '', {
            fontSize: '11px', fontFamily: 'monospace', color: '#888888',
            align: 'right'
        }).setOrigin(1, 0).setScrollFactor(0).setDepth(102);

        this._drawHpBar(30, 30);
    }

    updateHp(current, max) {
        this._drawHpBar(current, max);
    }

    _drawHpBar(current, max) {
        const bw = 120, bh = 14, bx = 10, by = 10;
        this.hpBg.clear();
        this.hpBg.fillStyle(0x1a0000, 1);
        this.hpBg.fillRect(bx + 30, by, bw, bh);
        this.hpBg.lineStyle(1, 0x440000, 1);
        this.hpBg.strokeRect(bx + 30, by, bw, bh);

        const pct = Math.max(0, current / max);
        const fillColor = pct > 0.5 ? 0xcc2222 : pct > 0.25 ? 0xcc7700 : 0xff0000;
        this.hpFill.clear();
        this.hpFill.fillStyle(fillColor, 1);
        this.hpFill.fillRect(bx + 30 + 1, by + 1, (bw - 2) * pct, bh - 2);

        this.hpText.setText(`HP ${current}/${max}`);
    }

    updateFloor(floor) {
        this.floorText.setText(`Floor ${floor}`);
    }

    updateStats(player) {
        this.statsText.setText(`ATK:${player.atk}  DEF:${player.def}`);
        // Update inventory display
        const invLines = player.inventory.map((item, i) => `[${i + 1}] ${item.name}`).join('\n');
        this.inventoryText.setText(invLines ? `Inventory:\n${invLines}` : '');
    }

    log(message) {
        this.logLines.push(message);
        if (this.logLines.length > this.maxLogLines) {
            this.logLines.shift();
        }
        for (let i = 0; i < this.maxLogLines; i++) {
            const line = this.logLines[this.maxLogLines - 1 - i];
            if (this.logTexts[this.maxLogLines - 1 - i]) {
                this.logTexts[this.maxLogLines - 1 - i].setText(line || '');
                this.logTexts[this.maxLogLines - 1 - i].setAlpha(i === 0 ? 1 : 0.6 - i * 0.1);
            }
        }
        // Highlight newest log line briefly
        if (this.logTexts[this.maxLogLines - 1]) {
            this.logTexts[this.maxLogLines - 1].setColor('#ffffff');
            this.scene.time.delayedCall(1000, () => {
                if (this.logTexts[this.maxLogLines - 1]) {
                    this.logTexts[this.maxLogLines - 1].setColor('#aaaaaa');
                }
            });
        }
    }

    showPause(visible) {
        this.pauseOverlay.setVisible(visible);
        this.pauseText.setVisible(visible);
    }

    showBossWarning() {
        const W = this.scene.cameras.main.width;
        const H = this.scene.cameras.main.height;
        const txt = this.scene.add.text(W / 2, H / 2, '⚠ SHADOW WRAITH AWAKENS ⚠', {
            fontSize: '24px', fontFamily: 'monospace', color: '#aa00cc',
            stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setScrollFactor(0).setDepth(300);
        this.scene.tweens.add({
            targets: txt, alpha: 0, duration: 2500, delay: 1000,
            onComplete: () => txt.destroy()
        });
    }

    destroy() {
        // Cleaned up with scene
    }
}
