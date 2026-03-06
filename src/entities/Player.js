class Player {
    constructor(scene, tileX, tileY) {
        this.scene = scene;
        this.tileX = tileX;
        this.tileY = tileY;
        this.pixelX = tileX * TILE_SIZE + TILE_SIZE / 2;
        this.pixelY = tileY * TILE_SIZE + TILE_SIZE / 2;

        // Stats
        this.maxHp = 30;
        this.hp = 30;
        this.atk = 6;
        this.def = 2;
        this.speed = 1;

        // Inventory: max 6 slots
        this.inventory = [];
        this.maxInventory = 6;

        // State
        this.alive = true;
        this.actionCooldown = 0;
        this.moveSpeed = 200; // pixels per second for tweening

        // Facing direction
        this.facing = { x: 1, y: 0 };

        this._buildSprite();
        this._setupInput();
    }

    _buildSprite() {
        const s = TILE_SIZE;
        const tex = this.scene.textures.get('player');
        if (tex.key !== '__MISSING') {
            this.sprite = this.scene.add.image(this.pixelX, this.pixelY, 'player').setDepth(10);
        } else {
            // Fallback graphics
            const g = this.scene.add.graphics();
            this._drawPlayerGraphic(g, 0, 0);
            this.sprite = g;
            this.sprite.x = this.pixelX;
            this.sprite.y = this.pixelY;
            this.sprite.setDepth(10);
        }

        // Attack swing arc (hidden by default)
        this.swingArc = this.scene.add.graphics().setDepth(9).setAlpha(0);
    }

    _drawPlayerGraphic(g, ox, oy) {
        const s = TILE_SIZE;
        // Body
        g.fillStyle(COLORS.PLAYER, 1);
        g.fillRect(ox - s * 0.3, oy - s * 0.35, s * 0.6, s * 0.7);
        // Head
        g.fillStyle(COLORS.PLAYER_DETAIL, 1);
        g.fillCircle(ox, oy - s * 0.35, s * 0.18);
        // Eyes
        g.fillStyle(0xffffff, 1);
        g.fillRect(ox - s * 0.1, oy - s * 0.4, s * 0.06, s * 0.06);
        g.fillRect(ox + s * 0.04, oy - s * 0.4, s * 0.06, s * 0.06);
    }

    _setupInput() {
        const kb = this.scene.input.keyboard;
        this.keys = {
            up: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
            down: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S),
            left: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
            right: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
            upArr: kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
            downArr: kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
            leftArr: kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
            rightArr: kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
            attack: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
            pickup: kb.addKey(Phaser.Input.Keyboard.KeyCodes.E),
            pause: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC)
        };
    }

    update(time, delta) {
        if (!this.alive) return;
        if (this.actionCooldown > 0) {
            this.actionCooldown -= delta;
            return;
        }

        let dx = 0, dy = 0;
        if (Phaser.Input.Keyboard.JustDown(this.keys.up) || Phaser.Input.Keyboard.JustDown(this.keys.upArr)) dy = -1;
        else if (Phaser.Input.Keyboard.JustDown(this.keys.down) || Phaser.Input.Keyboard.JustDown(this.keys.downArr)) dy = 1;
        else if (Phaser.Input.Keyboard.JustDown(this.keys.left) || Phaser.Input.Keyboard.JustDown(this.keys.leftArr)) dx = -1;
        else if (Phaser.Input.Keyboard.JustDown(this.keys.right) || Phaser.Input.Keyboard.JustDown(this.keys.rightArr)) dx = 1;

        if (dx !== 0 || dy !== 0) {
            this.facing = { x: dx, y: dy };
            const nx = this.tileX + dx;
            const ny = this.tileY + dy;

            // Check for enemy at target tile (bump attack)
            const enemy = this.scene.getEnemyAt(nx, ny);
            if (enemy) {
                this.scene.combatSystem.playerAttack(this, enemy);
                this.actionCooldown = 300;
                this._playSwing(dx, dy);
            } else if (this.scene.dungeon.isWalkable(nx, ny)) {
                this._moveTo(nx, ny);
                this.actionCooldown = 150;
            }
        }

        if (Phaser.Input.Keyboard.JustDown(this.keys.attack)) {
            const nx = this.tileX + this.facing.x;
            const ny = this.tileY + this.facing.y;
            const enemy = this.scene.getEnemyAt(nx, ny);
            if (enemy) {
                this.scene.combatSystem.playerAttack(this, enemy);
                this.actionCooldown = 300;
                this._playSwing(this.facing.x, this.facing.y);
            }
        }

        if (Phaser.Input.Keyboard.JustDown(this.keys.pickup)) {
            this.scene.itemSystem.tryPickup(this);
        }
    }

    _moveTo(tx, ty) {
        this.tileX = tx;
        this.tileY = ty;
        const px = tx * TILE_SIZE + TILE_SIZE / 2;
        const py = ty * TILE_SIZE + TILE_SIZE / 2;
        this.scene.tweens.add({
            targets: this.sprite,
            x: px, y: py,
            duration: 120,
            ease: 'Linear'
        });
        this.pixelX = px;
        this.pixelY = py;
        // Update fog of war
        this.scene.updateFog(tx, ty);
    }

    _playSwing(dx, dy) {
        const arc = this.swingArc;
        arc.clear();
        arc.fillStyle(0xffffff, 0.35);
        arc.beginPath();
        const angle = Math.atan2(dy, dx);
        arc.slice(0, 0, TILE_SIZE * 0.8, angle - 0.6, angle + 0.6, false);
        arc.fillPath();
        arc.x = this.sprite.x;
        arc.y = this.sprite.y;
        arc.alpha = 1;
        this.scene.tweens.add({ targets: arc, alpha: 0, duration: 200 });
    }

    takeDamage(amount) {
        const dmg = Math.max(1, amount - this.def);
        this.hp = Math.max(0, this.hp - dmg);
        this._flashRed();
        if (this.hp <= 0) this._die();
        return dmg;
    }

    _flashRed() {
        this.scene.cameras.main.flash(100, 80, 0, 0, true);
        this.scene.tweens.add({
            targets: this.sprite,
            alpha: 0.3,
            duration: 80,
            yoyo: true,
            onComplete: () => { if (this.sprite) this.sprite.alpha = 1; }
        });
    }

    _die() {
        this.alive = false;
        // Blood splat particles
        this._spawnBlood(this.pixelX, this.pixelY, 12);
        this.scene.time.delayedCall(600, () => {
            this.scene.playerDied();
        });
    }

    _spawnBlood(x, y, count) {
        const g = this.scene.add.graphics().setDepth(8);
        g.fillStyle(COLORS.BLOOD, 1);
        for (let i = 0; i < count; i++) {
            const r = 2 + Math.random() * 4;
            const ox = (Math.random() - 0.5) * TILE_SIZE * 1.2;
            const oy = (Math.random() - 0.5) * TILE_SIZE * 1.2;
            g.fillCircle(x + ox, y + oy, r);
        }
    }

    heal(amount) {
        this.hp = Math.min(this.maxHp, this.hp + amount);
    }

    addItem(item) {
        if (this.inventory.length >= this.maxInventory) return false;
        this.inventory.push(item);
        return true;
    }

    useItem(index) {
        if (index < 0 || index >= this.inventory.length) return;
        const item = this.inventory[index];
        this.scene.itemSystem.applyItemEffect(this, item);
        this.inventory.splice(index, 1);
    }

    getWorldPos() {
        return { x: this.pixelX, y: this.pixelY };
    }

    destroy() {
        if (this.sprite) this.sprite.destroy();
        if (this.swingArc) this.swingArc.destroy();
    }
}
