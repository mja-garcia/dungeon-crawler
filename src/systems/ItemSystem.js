const ITEM_DEFS = {
    potion:  { id: 'potion',  name: 'Health Potion', color: COLORS.ITEM_POTION,  symbol: '+', desc: 'Restore 15 HP' },
    sword:   { id: 'sword',   name: 'Rusty Sword',   color: COLORS.ITEM_SWORD,   symbol: '/', desc: '+3 ATK' },
    shield:  { id: 'shield',  name: 'Iron Shield',   color: COLORS.ITEM_SHIELD,  symbol: 'o', desc: '+2 DEF' },
    rune:    { id: 'rune',    name: 'Speed Rune',    color: COLORS.ITEM_RUNE,    symbol: '*', desc: '+1 SPD (faster cooldown)' },
    bigPotion: { id: 'bigPotion', name: 'Big Potion', color: 0xff6688, symbol: 'H', desc: 'Restore 30 HP' }
};

class ItemSystem {
    constructor(scene) {
        this.scene = scene;
        this.items = []; // world items: { def, tileX, tileY, sprite }
    }

    spawnItem(tileX, tileY, itemId) {
        const def = ITEM_DEFS[itemId] || ITEM_DEFS.potion;
        const px = tileX * TILE_SIZE + TILE_SIZE / 2;
        const py = tileY * TILE_SIZE + TILE_SIZE / 2;

        const g = this.scene.add.graphics().setDepth(6);
        this._drawItem(g, px, py, def);

        const worldItem = { def, tileX, tileY, sprite: g };
        this.items.push(worldItem);

        // Gentle pulse animation
        this.scene.tweens.add({
            targets: g,
            alpha: 0.6,
            duration: 800,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        return worldItem;
    }

    _drawItem(g, px, py, def) {
        g.clear();
        const s = TILE_SIZE;
        g.fillStyle(def.color, 1);
        if (def.id === 'sword') {
            g.fillRect(px - 2, py - s * 0.3, 4, s * 0.6);
            g.fillRect(px - s * 0.2, py, s * 0.4, 3);
        } else if (def.id === 'shield') {
            g.fillEllipse(px, py, s * 0.4, s * 0.5);
            g.lineStyle(2, 0x888833, 1);
            g.strokeEllipse(px, py, s * 0.4, s * 0.5);
        } else if (def.id === 'rune') {
            // Draw a 4-pointed star (diamond cross) manually
            const r1 = s * 0.22, r2 = s * 0.09;
            const pts = [];
            for (let i = 0; i < 8; i++) {
                const angle = (i * Math.PI / 4) - Math.PI / 2;
                const r = i % 2 === 0 ? r1 : r2;
                pts.push({ x: px + Math.cos(angle) * r, y: py + Math.sin(angle) * r });
            }
            g.fillPoints(pts, true);
        } else {
            // Potion (circle with cross)
            g.fillCircle(px, py, s * 0.2);
            g.fillStyle(0xffffff, 0.7);
            g.fillRect(px - 1.5, py - s * 0.12, 3, s * 0.24);
            g.fillRect(px - s * 0.12, py - 1.5, s * 0.24, 3);
        }
    }

    spawnRandomDrop(tileX, tileY) {
        if (Math.random() > 0.30) return; // 30% drop chance
        const pool = ['potion', 'sword', 'shield', 'rune', 'potion']; // potion weighted more
        const choice = pool[Math.floor(Math.random() * pool.length)];
        this.spawnItem(tileX, tileY, choice);
    }

    spawnChestLoot(room) {
        // Chest rooms always have 1-2 items
        const count = 1 + Math.floor(Math.random() * 2);
        const cx = Math.floor(room.x + room.w / 2);
        const cy = Math.floor(room.y + room.h / 2);
        const pool = Object.keys(ITEM_DEFS);
        for (let i = 0; i < count; i++) {
            const id = pool[Math.floor(Math.random() * pool.length)];
            const ox = (Math.random() - 0.5) * (room.w - 2) | 0;
            const oy = (Math.random() - 0.5) * (room.h - 2) | 0;
            this.spawnItem(cx + ox, cy + oy, id);
        }
    }

    tryPickup(player) {
        const item = this.items.find(i => i.tileX === player.tileX && i.tileY === player.tileY);
        if (!item) {
            // Check adjacent tiles
            const dirs = [[0,0],[1,0],[-1,0],[0,1],[0,-1]];
            for (const [dx, dy] of dirs) {
                const found = this.items.find(i => i.tileX === player.tileX + dx && i.tileY === player.tileY + dy);
                if (found) {
                    this._pickup(player, found);
                    return;
                }
            }
            return;
        }
        this._pickup(player, item);
    }

    _pickup(player, worldItem) {
        // Auto-use consumables or add to inventory
        if (worldItem.def.id === 'potion' || worldItem.def.id === 'bigPotion') {
            this.applyItemEffect(player, worldItem.def);
            this.scene.uiSystem.log(`Picked up ${worldItem.def.name}. ${worldItem.def.desc}.`);
        } else {
            if (!player.addItem(worldItem.def)) {
                this.scene.uiSystem.log('Inventory full!');
                return;
            }
            this.applyItemEffect(player, worldItem.def);
            this.scene.uiSystem.log(`Equipped ${worldItem.def.name}. ${worldItem.def.desc}.`);
        }
        this.scene.uiSystem.updateHp(player.hp, player.maxHp);
        this._removeWorldItem(worldItem);
    }

    applyItemEffect(player, def) {
        switch (def.id) {
            case 'potion':    player.heal(15); break;
            case 'bigPotion': player.heal(30); break;
            case 'sword':     player.atk += 3; break;
            case 'shield':    player.def += 2; break;
            case 'rune':      player.speed += 1; break;
        }
    }

    _removeWorldItem(worldItem) {
        const idx = this.items.indexOf(worldItem);
        if (idx >= 0) this.items.splice(idx, 1);
        if (worldItem.sprite) {
            this.scene.tweens.killTweensOf(worldItem.sprite);
            worldItem.sprite.destroy();
        }
    }

    destroy() {
        for (const item of this.items) {
            if (item.sprite) item.sprite.destroy();
        }
        this.items = [];
    }
}
