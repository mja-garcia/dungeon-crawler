class BSPNode {
    constructor(x, y, w, h) {
        this.x = x; this.y = y; this.w = w; this.h = h;
        this.left = null; this.right = null;
        this.room = null;
    }
}

class DungeonGenerator {
    constructor(width, height, minRoomSize = 6, maxRoomSize = 14) {
        this.width = width;
        this.height = height;
        this.minRoomSize = minRoomSize;
        this.maxRoomSize = maxRoomSize;
        this.tiles = [];
        this.rooms = [];
        this.doors = [];
        this.spawnPoint = null;
        this.exitPoint = null;
    }

    generate(floor = 1) {
        // Init all walls
        this.tiles = [];
        this.rooms = [];
        this.doors = [];
        for (let y = 0; y < this.height; y++) {
            this.tiles[y] = [];
            for (let x = 0; x < this.width; x++) {
                this.tiles[y][x] = TILE.WALL;
            }
        }

        const root = new BSPNode(1, 1, this.width - 2, this.height - 2);
        const minSplit = this.minRoomSize + 4;
        this._split(root, minSplit, 6 + floor);
        this._createRooms(root);
        this._connectRooms(root);

        // Place spawn in first room, exit in last room
        if (this.rooms.length > 0) {
            const first = this.rooms[0];
            this.spawnPoint = {
                x: Math.floor(first.x + first.w / 2),
                y: Math.floor(first.y + first.h / 2)
            };
            const last = this.rooms[this.rooms.length - 1];
            this.exitPoint = {
                x: Math.floor(last.x + last.w / 2),
                y: Math.floor(last.y + last.h / 2)
            };
        }

        return this;
    }

    _split(node, minSplit, depth) {
        if (depth <= 0) return;
        if (node.w < minSplit * 2 && node.h < minSplit * 2) return;

        let splitH = false;
        if (node.w >= minSplit * 2 && node.h >= minSplit * 2) {
            splitH = Math.random() > 0.5;
        } else if (node.w >= minSplit * 2) {
            splitH = false;
        } else {
            splitH = true;
        }

        if (splitH) {
            const splitY = minSplit + Math.floor(Math.random() * (node.h - minSplit * 2));
            node.left = new BSPNode(node.x, node.y, node.w, splitY);
            node.right = new BSPNode(node.x, node.y + splitY, node.w, node.h - splitY);
        } else {
            const splitX = minSplit + Math.floor(Math.random() * (node.w - minSplit * 2));
            node.left = new BSPNode(node.x, node.y, splitX, node.h);
            node.right = new BSPNode(node.x + splitX, node.y, node.w - splitX, node.h);
        }

        this._split(node.left, minSplit, depth - 1);
        this._split(node.right, minSplit, depth - 1);
    }

    _createRooms(node) {
        if (!node.left && !node.right) {
            // Leaf: carve a room
            const padding = 2;
            const maxW = Math.min(this.maxRoomSize, node.w - padding * 2);
            const maxH = Math.min(this.maxRoomSize, node.h - padding * 2);
            const w = this.minRoomSize + Math.floor(Math.random() * Math.max(1, maxW - this.minRoomSize));
            const h = this.minRoomSize + Math.floor(Math.random() * Math.max(1, maxH - this.minRoomSize));
            const x = node.x + padding + Math.floor(Math.random() * Math.max(1, node.w - w - padding * 2));
            const y = node.y + padding + Math.floor(Math.random() * Math.max(1, node.h - h - padding * 2));

            node.room = { x, y, w, h };
            this.rooms.push(node.room);

            for (let row = y; row < y + h; row++) {
                for (let col = x; col < x + w; col++) {
                    if (row >= 0 && row < this.height && col >= 0 && col < this.width) {
                        this.tiles[row][col] = TILE.FLOOR;
                    }
                }
            }
        } else {
            if (node.left) this._createRooms(node.left);
            if (node.right) this._createRooms(node.right);
        }
    }

    _getLeafRoom(node) {
        if (!node) return null;
        if (node.room) return node.room;
        const left = this._getLeafRoom(node.left);
        const right = this._getLeafRoom(node.right);
        if (!left) return right;
        if (!right) return left;
        return Math.random() > 0.5 ? left : right;
    }

    _connectRooms(node) {
        if (!node.left || !node.right) return;
        this._connectRooms(node.left);
        this._connectRooms(node.right);

        const roomA = this._getLeafRoom(node.left);
        const roomB = this._getLeafRoom(node.right);
        if (!roomA || !roomB) return;

        const ax = Math.floor(roomA.x + roomA.w / 2);
        const ay = Math.floor(roomA.y + roomA.h / 2);
        const bx = Math.floor(roomB.x + roomB.w / 2);
        const by = Math.floor(roomB.y + roomB.h / 2);

        // L-shaped corridor
        if (Math.random() > 0.5) {
            this._hCorridor(ax, bx, ay);
            this._vCorridor(ay, by, bx);
        } else {
            this._vCorridor(ay, by, ax);
            this._hCorridor(ax, bx, by);
        }
    }

    _hCorridor(x1, x2, y) {
        const minX = Math.min(x1, x2);
        const maxX = Math.max(x1, x2);
        for (let x = minX; x <= maxX; x++) {
            if (y >= 0 && y < this.height && x >= 0 && x < this.width) {
                this.tiles[y][x] = TILE.FLOOR;
                // Widen corridor slightly
                if (y + 1 < this.height) this.tiles[y + 1][x] = TILE.FLOOR;
            }
        }
    }

    _vCorridor(y1, y2, x) {
        const minY = Math.min(y1, y2);
        const maxY = Math.max(y1, y2);
        for (let y = minY; y <= maxY; y++) {
            if (y >= 0 && y < this.height && x >= 0 && x < this.width) {
                this.tiles[y][x] = TILE.FLOOR;
                if (x + 1 < this.width) this.tiles[y][x + 1] = TILE.FLOOR;
            }
        }
    }

    isWalkable(x, y) {
        if (x < 0 || y < 0 || x >= this.width || y >= this.height) return false;
        return this.tiles[y][x] !== TILE.WALL;
    }

    getRandomFloorTile() {
        let attempts = 0;
        while (attempts < 1000) {
            const x = 1 + Math.floor(Math.random() * (this.width - 2));
            const y = 1 + Math.floor(Math.random() * (this.height - 2));
            if (this.tiles[y][x] === TILE.FLOOR) return { x, y };
            attempts++;
        }
        return this.spawnPoint;
    }

    getRandomFloorTileInRoom(room) {
        return {
            x: room.x + 1 + Math.floor(Math.random() * (room.w - 2)),
            y: room.y + 1 + Math.floor(Math.random() * (room.h - 2))
        };
    }

    // BFS pathfinding
    findPath(startX, startY, endX, endY, maxDist = 30) {
        const queue = [[startX, startY, []]];
        const visited = new Set();
        visited.add(`${startX},${startY}`);
        const dirs = [[0,-1],[0,1],[-1,0],[1,0]];

        while (queue.length > 0) {
            const [cx, cy, path] = queue.shift();
            if (cx === endX && cy === endY) return path;
            if (path.length >= maxDist) continue;
            for (const [dx, dy] of dirs) {
                const nx = cx + dx;
                const ny = cy + dy;
                const key = `${nx},${ny}`;
                if (!visited.has(key) && this.isWalkable(nx, ny)) {
                    visited.add(key);
                    queue.push([nx, ny, [...path, { x: nx, y: ny }]]);
                }
            }
        }
        return [];
    }
}
