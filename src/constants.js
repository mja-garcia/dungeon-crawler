const TILE_SIZE = 32;
const MAP_WIDTH = 50;
const MAP_HEIGHT = 38;

const TILE = {
    WALL: 0,
    FLOOR: 1,
    DOOR: 2
};

const COLORS = {
    BG: 0x0d0d0d,
    WALL: 0x2a2a2a,
    WALL_TOP: 0x3a3a3a,
    FLOOR: 0x3d3224,
    FLOOR_DARK: 0x1e190f,
    DOOR: 0x5a4a2a,
    PLAYER: 0x4a6fa5,
    PLAYER_DETAIL: 0x8ab4f8,
    ENEMY_SKELETON: 0xb8b8b8,
    ENEMY_ZOMBIE: 0x4a7a4a,
    ENEMY_WRAITH: 0x6a0a8a,
    EYE_GLOW: 0xff2222,
    BLOOD: 0x8b0000,
    ITEM_POTION: 0xdd2244,
    ITEM_SWORD: 0xaaaacc,
    ITEM_SHIELD: 0xaaaa55,
    ITEM_RUNE: 0x22dddd,
    CHEST: 0xc8a000,
    FOG_HIDDEN: 0x000000,
    FOG_EXPLORED: 0x000000
};
