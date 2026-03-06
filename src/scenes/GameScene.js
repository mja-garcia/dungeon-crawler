class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameScene' });
    }

    init(data) {
        this.currentFloor = data.floor || 1;
        this.playerStats = data.playerStats || null; // persisted across floors
    }

    create() {
        this.paused = false;
        this.gameOver = false;
        this.enemies = [];
        this.tileSprites = [];
        this.fogTiles = [];

        // Generate dungeon
        this.dungeon = new DungeonGenerator(MAP_WIDTH, MAP_HEIGHT);
        this.dungeon.generate(this.currentFloor);

        // Render tilemap
        this._renderTiles();

        // Fog of war
        this._initFog();

        // Player
        const sp = this.dungeon.spawnPoint;
        this.player = new Player(this, sp.x, sp.y);

        // Restore stats if coming from previous floor
        if (this.playerStats) {
            this.player.hp = this.playerStats.hp;
            this.player.maxHp = this.playerStats.maxHp;
            this.player.atk = this.playerStats.atk;
            this.player.def = this.playerStats.def;
            this.player.speed = this.playerStats.speed;
            this.player.inventory = this.playerStats.inventory;
        }

        // Systems
        this.combatSystem = new CombatSystem(this);
        this.itemSystem = new ItemSystem(this);
        this.uiSystem = new UISystem(this);

        // Spawn enemies
        this._spawnEnemies();

        // Spawn items
        this._spawnItems();

        // Place exit marker
        this._placeExit();

        // Camera
        this.cameras.main.setBounds(0, 0, MAP_WIDTH * TILE_SIZE, MAP_HEIGHT * TILE_SIZE);
        this.cameras.main.startFollow(this.player.sprite, true, 0.08, 0.08);
        this.cameras.main.setZoom(1);

        // Initial fog reveal
        this.updateFog(sp.x, sp.y);

        // UI init
        this.uiSystem.updateHp(this.player.hp, this.player.maxHp);
        this.uiSystem.updateFloor(this.currentFloor);
        this.uiSystem.updateStats(this.player);
        this.uiSystem.log(`Floor ${this.currentFloor}. Descend deeper...`);

        if (this.currentFloor === 5) {
            this.uiSystem.showBossWarning();
        }

        // Pause key
        this.input.keyboard.on('keydown-ESC', () => this._togglePause());

        // Fade in
        this.cameras.main.fadeIn(400, 0, 0, 0);
    }

    _renderTiles() {
        const dungeon = this.dungeon;
        for (let y = 0; y < MAP_HEIGHT; y++) {
            this.tileSprites[y] = [];
            for (let x = 0; x < MAP_WIDTH; x++) {
                const tile = dungeon.tiles[y][x];
                const px = x * TILE_SIZE;
                const py = y * TILE_SIZE;
                const key = tile === TILE.WALL ? 'tile_wall' : 'tile_floor';
                const sprite = this.add.image(px + TILE_SIZE / 2, py + TILE_SIZE / 2, key).setDepth(0);
                this.tileSprites[y][x] = sprite;
            }
        }

        // Exit tile
        const ex = this.dungeon.exitPoint;
        if (ex) {
            this.exitSprite = this.add.image(
                ex.x * TILE_SIZE + TILE_SIZE / 2,
                ex.y * TILE_SIZE + TILE_SIZE / 2,
                'tile_exit'
            ).setDepth(1);
        }
    }

    _initFog() {
        this.fogState = []; // 0=hidden, 1=explored, 2=visible
        this.fogTiles = [];
        for (let y = 0; y < MAP_HEIGHT; y++) {
            this.fogState[y] = [];
            this.fogTiles[y] = [];
            for (let x = 0; x < MAP_WIDTH; x++) {
                this.fogState[y][x] = 0;
                const rect = this.add.rectangle(
                    x * TILE_SIZE + TILE_SIZE / 2,
                    y * TILE_SIZE + TILE_SIZE / 2,
                    TILE_SIZE, TILE_SIZE,
                    0x000000, 1
                ).setDepth(30);
                this.fogTiles[y][x] = rect;
            }
        }
    }

    updateFog(cx, cy) {
        const sightRadius = 5 + this.player.speed;

        // Reset visible tiles to explored
        for (let y = 0; y < MAP_HEIGHT; y++) {
            for (let x = 0; x < MAP_WIDTH; x++) {
                if (this.fogState[y][x] === 2) {
                    this.fogState[y][x] = 1;
                    this.fogTiles[y][x].setAlpha(0.6);
                }
            }
        }

        // Reveal tiles in sight radius
        for (let dy = -sightRadius; dy <= sightRadius; dy++) {
            for (let dx = -sightRadius; dx <= sightRadius; dx++) {
                const tx = cx + dx;
                const ty = cy + dy;
                if (tx < 0 || ty < 0 || tx >= MAP_WIDTH || ty >= MAP_HEIGHT) continue;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist > sightRadius) continue;

                this.fogState[ty][tx] = 2;
                this.fogTiles[ty][tx].setAlpha(0);
            }
        }
    }

    _spawnEnemies() {
        const floor = this.currentFloor;
        const rooms = this.dungeon.rooms;

        // Skip first room (player spawn)
        const enemyRooms = rooms.slice(1);

        // Enemy count scales with floor
        const baseCount = 3 + floor * 2;
        let spawned = 0;

        for (let i = 0; i < enemyRooms.length && spawned < baseCount; i++) {
            const room = enemyRooms[i];
            const isLastRoom = i === enemyRooms.length - 1;

            // Boss on floor 5 last room
            if (floor === 5 && isLastRoom) {
                const pos = this.dungeon.getRandomFloorTileInRoom(room);
                this.enemies.push(new Enemy(this, 'wraith', pos.x, pos.y));
                spawned++;
                continue;
            }

            const count = 1 + Math.floor(Math.random() * Math.min(3, floor));
            for (let j = 0; j < count && spawned < baseCount; j++) {
                const pos = this.dungeon.getRandomFloorTileInRoom(room);
                // Avoid spawning on same tile
                if (this.getEnemyAt(pos.x, pos.y)) continue;

                let type;
                const r = Math.random();
                if (floor <= 1) {
                    type = 'skeleton';
                } else if (floor <= 3) {
                    type = r < 0.6 ? 'skeleton' : 'zombie';
                } else {
                    type = r < 0.4 ? 'skeleton' : r < 0.8 ? 'zombie' : 'wraith';
                }
                this.enemies.push(new Enemy(this, type, pos.x, pos.y));
                spawned++;
            }
        }
    }

    _spawnItems() {
        // One chest room (random room, not first or last)
        const rooms = this.dungeon.rooms;
        if (rooms.length > 2) {
            const chestRoom = rooms[1 + Math.floor(Math.random() * (rooms.length - 2))];
            this.itemSystem.spawnChestLoot(chestRoom);
        }

        // A big potion on each floor except floor 1
        if (this.currentFloor > 1) {
            const pos = this.dungeon.getRandomFloorTile();
            this.itemSystem.spawnItem(pos.x, pos.y, 'bigPotion');
        }
    }

    _placeExit() {
        const ep = this.dungeon.exitPoint;
        if (!ep) return;
        // Add pulsing ring around exit
        const ring = this.add.graphics().setDepth(2);
        ring.lineStyle(2, 0x4488ff, 0.8);
        ring.strokeCircle(ep.x * TILE_SIZE + TILE_SIZE / 2, ep.y * TILE_SIZE + TILE_SIZE / 2, TILE_SIZE * 0.45);
        this.tweens.add({
            targets: ring,
            alpha: 0.2,
            duration: 1000,
            yoyo: true,
            repeat: -1
        });
    }

    getEnemyAt(tx, ty) {
        return this.enemies.find(e => e.alive && e.tileX === tx && e.tileY === ty) || null;
    }

    onEnemyDied(enemy) {
        this.itemSystem.spawnRandomDrop(enemy.tileX, enemy.tileY);
        this.uiSystem.log(`${enemy.name} dies!`);
        this.uiSystem.updateStats(this.player);

        // Check win condition on floor 5
        if (enemy.type === 'wraith' && this.currentFloor === 5) {
            this.time.delayedCall(1200, () => this._winGame());
        }

        // Remove from array after a short delay (sprite fade is handled in enemy)
        this.time.delayedCall(500, () => {
            const idx = this.enemies.indexOf(enemy);
            if (idx >= 0) {
                this.enemies.splice(idx, 1);
                enemy.destroy();
            }
        });
    }

    playerDied() {
        if (this.gameOver) return;
        this.gameOver = true;
        this.cameras.main.fade(800, 80, 0, 0);
        this.time.delayedCall(900, () => {
            this.scene.start('GameOverScene', { floor: this.currentFloor, win: false });
        });
    }

    _winGame() {
        if (this.gameOver) return;
        this.gameOver = true;
        this.uiSystem.log('The Shadow Wraith crumbles! You have conquered the dungeon!');
        this.cameras.main.flash(500, 100, 50, 200);
        this.cameras.main.fade(1200, 100, 50, 200);
        this.time.delayedCall(1400, () => {
            this.scene.start('GameOverScene', { floor: this.currentFloor, win: true });
        });
    }

    _checkExitTile() {
        const ep = this.dungeon.exitPoint;
        if (!ep) return;
        if (this.player.tileX === ep.x && this.player.tileY === ep.y) {
            this._descend();
        }
    }

    _descend() {
        if (this.gameOver) return;
        if (this.currentFloor >= 5) return; // Must defeat boss on floor 5
        this.gameOver = true; // Prevent duplicate triggers

        const nextFloor = this.currentFloor + 1;
        this.uiSystem.log(`Descending to floor ${nextFloor}...`);
        this.cameras.main.fade(600, 0, 0, 0);

        // Save player stats
        const stats = {
            hp: this.player.hp,
            maxHp: this.player.maxHp,
            atk: this.player.atk,
            def: this.player.def,
            speed: this.player.speed,
            inventory: [...this.player.inventory]
        };

        this.time.delayedCall(700, () => {
            // Clean up enemies and items
            for (const e of this.enemies) e.destroy();
            this.itemSystem.destroy();
            this.scene.start('GameScene', { floor: nextFloor, playerStats: stats });
        });
    }

    _togglePause() {
        this.paused = !this.paused;
        this.uiSystem.showPause(this.paused);
        if (this.paused) {
            this.physics && this.physics.pause();
        } else {
            this.physics && this.physics.resume();
        }
    }

    update(time, delta) {
        if (this.paused || this.gameOver) return;
        if (!this.player || !this.player.alive) return;

        this.player.update(time, delta);

        for (const enemy of this.enemies) {
            if (enemy.alive) enemy.update(time, delta);
        }

        // Check exit
        this._checkExitTile();

        // Update UI stats periodically
        this.uiSystem.updateStats(this.player);
    }
}
