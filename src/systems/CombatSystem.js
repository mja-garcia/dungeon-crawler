class CombatSystem {
    constructor(scene) {
        this.scene = scene;
    }

    _randBetween(a, b) {
        return a + Math.floor(Math.random() * (b - a + 1));
    }

    _calcDamage(attacker, defender) {
        const base = attacker.atk - defender.def + this._randBetween(-2, 2);
        return Math.max(1, base);
    }

    playerAttack(player, enemy) {
        const dmg = this._calcDamage(player, enemy);
        const actual = enemy.takeDamage(dmg);
        this.scene.uiSystem.log(`You hit ${enemy.name} for ${actual} dmg.`);
        this._showDamageNumber(enemy.pixelX, enemy.pixelY, actual, 0xffff44);
    }

    enemyAttack(enemy, player) {
        const dmg = this._calcDamage(enemy, player);
        const actual = player.takeDamage(dmg);
        this.scene.uiSystem.log(`${enemy.name} hits you for ${actual} dmg!`);
        this._showDamageNumber(player.pixelX, player.pixelY, actual, 0xff4444);
        this.scene.uiSystem.updateHp(player.hp, player.maxHp);
    }

    _showDamageNumber(x, y, amount, color) {
        const text = this.scene.add.text(x, y - 10, `-${amount}`, {
            fontSize: '13px',
            fontFamily: 'monospace',
            color: Phaser.Display.Color.IntegerToColor(color).rgba,
            stroke: '#000000',
            strokeThickness: 3
        }).setDepth(50).setOrigin(0.5, 1);

        this.scene.tweens.add({
            targets: text,
            y: y - 35,
            alpha: 0,
            duration: 700,
            ease: 'Cubic.easeOut',
            onComplete: () => text.destroy()
        });
    }
}
