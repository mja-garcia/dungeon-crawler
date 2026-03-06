class BootScene extends Phaser.Scene {
    constructor() {
        super({ key: 'BootScene' });
    }

    preload() {
        // All assets are programmatic, nothing to load from disk
    }

    create() {
        // Generate tile textures programmatically
        this._createTileTextures();
        this._createPlayerTexture();
        this.scene.start('MenuScene');
    }

    _createTileTextures() {
        const size = TILE_SIZE;

        // FLOOR tile
        {
            const g = this.make.graphics({ x: 0, y: 0, add: false });
            g.fillStyle(COLORS.FLOOR, 1);
            g.fillRect(0, 0, size, size);
            // Subtle grain
            g.fillStyle(0x2e2418, 0.4);
            g.fillRect(2, 2, 3, 3);
            g.fillRect(size - 5, size - 5, 3, 3);
            g.fillRect(size / 2 - 1, size / 2 - 1, 2, 2);
            // Border
            g.lineStyle(1, 0x2a1e0a, 0.3);
            g.strokeRect(0, 0, size, size);
            g.generateTexture('tile_floor', size, size);
            g.destroy();
        }

        // WALL tile
        {
            const g = this.make.graphics({ x: 0, y: 0, add: false });
            g.fillStyle(COLORS.WALL, 1);
            g.fillRect(0, 0, size, size);
            // Top face (lighter)
            g.fillStyle(COLORS.WALL_TOP, 1);
            g.fillRect(0, 0, size, size / 4);
            // Stone crack details
            g.lineStyle(1, 0x1a1a1a, 0.6);
            g.lineBetween(4, 8, 10, 14);
            g.lineBetween(size - 8, 4, size - 4, 12);
            g.lineBetween(size / 2, size - 10, size / 2 + 4, size - 4);
            g.generateTexture('tile_wall', size, size);
            g.destroy();
        }

        // FLOOR explored (dimmed)
        {
            const g = this.make.graphics({ x: 0, y: 0, add: false });
            g.fillStyle(COLORS.FLOOR_DARK, 1);
            g.fillRect(0, 0, size, size);
            g.lineStyle(1, 0x1a1000, 0.3);
            g.strokeRect(0, 0, size, size);
            g.generateTexture('tile_floor_dim', size, size);
            g.destroy();
        }

        // WALL explored (dimmed)
        {
            const g = this.make.graphics({ x: 0, y: 0, add: false });
            g.fillStyle(0x111111, 1);
            g.fillRect(0, 0, size, size);
            g.generateTexture('tile_wall_dim', size, size);
            g.destroy();
        }

        // Exit marker (stairs down)
        {
            const g = this.make.graphics({ x: 0, y: 0, add: false });
            g.fillStyle(COLORS.FLOOR, 1);
            g.fillRect(0, 0, size, size);
            g.fillStyle(0x223366, 1);
            g.fillRect(4, 4, size - 8, size - 8);
            g.lineStyle(2, 0x4488ff, 1);
            // Stairs symbol
            for (let i = 0; i < 4; i++) {
                const sx = 6 + i * 4;
                const sy = 8 + i * 4;
                g.lineBetween(sx, sy, sx + 4, sy);
                g.lineBetween(sx + 4, sy, sx + 4, sy + 4);
            }
            g.generateTexture('tile_exit', size, size);
            g.destroy();
        }
    }

    _createPlayerTexture() {
        // Create a simple player sprite texture
        const size = TILE_SIZE;
        const g = this.make.graphics({ x: 0, y: 0, add: false });
        // Body
        g.fillStyle(COLORS.PLAYER, 1);
        g.fillRect(size * 0.2, size * 0.3, size * 0.6, size * 0.55);
        // Head
        g.fillStyle(COLORS.PLAYER_DETAIL, 1);
        g.fillCircle(size / 2, size * 0.28, size * 0.18);
        // Eyes
        g.fillStyle(0xffffff, 1);
        g.fillRect(size / 2 - size * 0.1, size * 0.22, size * 0.06, size * 0.06);
        g.fillRect(size / 2 + size * 0.04, size * 0.22, size * 0.06, size * 0.06);
        g.generateTexture('player', size, size);
        g.destroy();
    }
}
