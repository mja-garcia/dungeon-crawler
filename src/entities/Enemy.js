const ENEMY_STATE = { IDLE: 'IDLE', PATROL: 'PATROL', CHASE: 'CHASE', ATTACK: 'ATTACK', DEAD: 'DEAD' };

const ENEMY_TYPES = {
    skeleton: {
        name: 'Skeleton',
        maxHp: 10,
        atk: 5,
        def: 1,
        speed: 1,
        sightRange: 7,
        attackRange: 1,
        color: COLORS.ENEMY_SKELETON,
        xpValue: 10,
        moveInterval: 350
    },
    zombie: {
        name: 'Zombie',
        maxHp: 22,
        atk: 7,
        def: 3,
        speed: 0.6,
        sightRange: 5,
        attackRange: 1,
        color: COLORS.ENEMY_ZOMBIE,
        xpValue: 20,
        moveInterval: 600
    },
    wraith: {
        name: 'Shadow Wraith',
        maxHp: 60,
        atk: 14,
        def: 5,
        speed: 1.2,
        sightRange: 12,
        attackRange: 1,
        color: COLORS.ENEMY_WRAITH,
        xpValue: 100,
        moveInterval: 300
    }
};

class Enemy {
    constructor(scene, type, tileX, tileY) {
        this.scene = scene;
        this.type = type;
        const def = ENEMY_TYPES[type] || ENEMY_TYPES.skeleton;
        Object.assign(this, def);

        this.tileX = tileX;
        this.tileY = tileY;
        this.pixelX = tileX * TILE_SIZE + TILE_SIZE / 2;
        this.pixelY = tileY * TILE_SIZE + TILE_SIZE / 2;
        this.hp = this.maxHp;
        this.alive = true;

        this.state = ENEMY_STATE.IDLE;
        this.patrolTarget = null;
        this.moveTimer = 0;
        this.actionCooldown = Math.random() * 500; // stagger initial actions

        this._buildSprite();
    }

    _buildSprite() {
        const g = this.scene.add.graphics();
        this._drawEnemy(g, 0, 0);
        this.sprite = g;
        this.sprite.x = this.pixelX;
        this.sprite.y = this.pixelY;
        this.sprite.setDepth(10);

        // HP bar (position tracked via x/y, draws relative to those coords)
        this.hpBar = this.scene.add.graphics().setDepth(15);
        this.hpBar.x = this.pixelX;
        this.hpBar.y = this.pixelY;
        this._updateHpBar();
    }

    _drawEnemy(g, ox, oy) {
        const s = TILE_SIZE;
        g.clear();

        if (this.type === 'wraith') {
            // Shadowy form
            g.fillStyle(this.color, 0.85);
            g.fillEllipse(ox, oy, s * 0.55, s * 0.75);
            g.fillStyle(0x000000, 0.5);
            g.fillEllipse(ox, oy + s * 0.2, s * 0.45, s * 0.2); // shadow
        } else if (this.type === 'zombie') {
            // Hulking body
            g.fillStyle(this.color, 1);
            g.fillRect(ox - s * 0.32, oy - s * 0.3, s * 0.64, s * 0.65);
            g.fillStyle(0x336633, 1);
            g.fillCircle(ox, oy - s * 0.32, s * 0.2);
        } else {
            // Skeleton - bony
            g.fillStyle(this.color, 1);
            g.fillRect(ox - s * 0.22, oy - s * 0.28, s * 0.44, s * 0.55);
            g.fillCircle(ox, oy - s * 0.3, s * 0.16);
            // Ribs hint
            g.lineStyle(1, 0x888888, 0.7);
            for (let i = 0; i < 3; i++) {
                const ry = oy - s * 0.1 + i * (s * 0.1);
                g.lineBetween(ox - s * 0.2, ry, ox + s * 0.2, ry);
            }
        }

        // Glowing red eyes
        g.fillStyle(COLORS.EYE_GLOW, 1);
        if (this.type === 'wraith') {
            g.fillRect(ox - s * 0.12, oy - s * 0.12, s * 0.08, s * 0.08);
            g.fillRect(ox + s * 0.04, oy - s * 0.12, s * 0.08, s * 0.08);
        } else {
            const eyeY = (this.type === 'zombie') ? oy - s * 0.32 : oy - s * 0.32;
            g.fillRect(ox - s * 0.1, eyeY, s * 0.06, s * 0.06);
            g.fillRect(ox + s * 0.04, eyeY, s * 0.06, s * 0.06);
        }
    }

    _updateHpBar() {
        const hb = this.hpBar;
        hb.clear();
        if (!this.alive) return;
        const w = TILE_SIZE * 0.8;
        const h = 3;
        // Draw relative to hpBar.x / hpBar.y (centered)
        const bx = -w / 2;
        const by = -TILE_SIZE * 0.6;
        hb.fillStyle(0x330000, 1);
        hb.fillRect(bx, by, w, h);
        hb.fillStyle(0xcc0000, 1);
        hb.fillRect(bx, by, w * (this.hp / this.maxHp), h);
    }

    update(time, delta) {
        if (!this.alive) return;
        if (this.actionCooldown > 0) {
            this.actionCooldown -= delta;
            return;
        }

        // Only act if visible to player (or close enough)
        const player = this.scene.player;
        if (!player || !player.alive) return;

        const dist = Math.abs(this.tileX - player.tileX) + Math.abs(this.tileY - player.tileY);

        // State transitions
        if (this.state === ENEMY_STATE.DEAD) return;

        if (dist <= this.attackRange) {
            this.state = ENEMY_STATE.ATTACK;
        } else if (dist <= this.sightRange && this._hasLineOfSight(player)) {
            this.state = ENEMY_STATE.CHASE;
        } else if (this.state === ENEMY_STATE.CHASE && dist > this.sightRange + 2) {
            this.state = ENEMY_STATE.PATROL;
        } else if (this.state === ENEMY_STATE.IDLE) {
            this.state = ENEMY_STATE.PATROL;
        }

        // Execute state
        switch (this.state) {
            case ENEMY_STATE.ATTACK:
                this._doAttack();
                break;
            case ENEMY_STATE.CHASE:
                this._doChase();
                break;
            case ENEMY_STATE.PATROL:
                this._doPatrol();
                break;
            case ENEMY_STATE.IDLE:
                break;
        }
    }

    _hasLineOfSight(target) {
        // Simple ray check along cardinal directions isn't enough; do Bresenham
        let x0 = this.tileX, y0 = this.tileY;
        const x1 = target.tileX, y1 = target.tileY;
        const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
        const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
        let err = dx - dy;
        while (true) {
            if (x0 === x1 && y0 === y1) return true;
            if (!this.scene.dungeon.isWalkable(x0, y0)) return false;
            const e2 = 2 * err;
            if (e2 > -dy) { err -= dy; x0 += sx; }
            if (e2 < dx) { err += dx; y0 += sy; }
        }
    }

    _doAttack() {
        this.scene.combatSystem.enemyAttack(this, this.scene.player);
        this.actionCooldown = this.moveInterval * 1.5;
    }

    _doChase() {
        const player = this.scene.player;
        const path = this.scene.dungeon.findPath(this.tileX, this.tileY, player.tileX, player.tileY, 20);
        if (path.length > 0) {
            const next = path[0];
            // Don't walk into player's tile
            if (next.x === player.tileX && next.y === player.tileY) {
                this.state = ENEMY_STATE.ATTACK;
                this._doAttack();
                return;
            }
            this._moveToTile(next.x, next.y);
        }
        this.actionCooldown = this.moveInterval;
    }

    _doPatrol() {
        if (!this.patrolTarget || (this.tileX === this.patrolTarget.x && this.tileY === this.patrolTarget.y)) {
            this.patrolTarget = this.scene.dungeon.getRandomFloorTile();
        }
        const path = this.scene.dungeon.findPath(this.tileX, this.tileY, this.patrolTarget.x, this.patrolTarget.y, 15);
        if (path.length > 0) {
            this._moveToTile(path[0].x, path[0].y);
        } else {
            this.patrolTarget = null;
        }
        this.actionCooldown = this.moveInterval * 1.8;
    }

    _moveToTile(tx, ty) {
        // Check tile isn't occupied by another enemy
        if (this.scene.getEnemyAt(tx, ty)) return;
        this.tileX = tx;
        this.tileY = ty;
        this.pixelX = tx * TILE_SIZE + TILE_SIZE / 2;
        this.pixelY = ty * TILE_SIZE + TILE_SIZE / 2;
        this.scene.tweens.add({
            targets: [this.sprite, this.hpBar],
            x: this.pixelX, y: this.pixelY,
            duration: Math.min(this.moveInterval * 0.8, 200),
            ease: 'Linear',
            onComplete: () => this._updateHpBar()
        });
    }

    takeDamage(amount) {
        const dmg = Math.max(1, amount - this.def);
        this.hp = Math.max(0, this.hp - dmg);
        this._updateHpBar();
        this._flashHit();
        if (this.hp <= 0) this._die();
        return dmg;
    }

    _flashHit() {
        this.scene.tweens.add({
            targets: this.sprite,
            alpha: 0.2,
            duration: 60,
            yoyo: true,
            onComplete: () => { if (this.sprite) this.sprite.alpha = 1; }
        });
    }

    _die() {
        this.alive = false;
        this.state = ENEMY_STATE.DEAD;

        // Blood splatter
        const g = this.scene.add.graphics().setDepth(5);
        g.fillStyle(COLORS.BLOOD, 1);
        for (let i = 0; i < 8; i++) {
            const r = 2 + Math.random() * 3;
            const ox = (Math.random() - 0.5) * TILE_SIZE;
            const oy = (Math.random() - 0.5) * TILE_SIZE;
            g.fillCircle(this.pixelX + ox, this.pixelY + oy, r);
        }

        // Fade out
        this.scene.tweens.add({
            targets: [this.sprite, this.hpBar],
            alpha: 0,
            duration: 400,
            onComplete: () => {
                this.scene.onEnemyDied(this);
            }
        });
    }

    destroy() {
        if (this.sprite) this.sprite.destroy();
        if (this.hpBar) this.hpBar.destroy();
    }
}
