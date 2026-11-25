import type Phaser from 'phaser';
import { Direction } from 'grid-engine';
import { getItem } from '../config/items';
import type { Progress } from '../systems/progress';

const handPositions = [
  [25, 32], [25, 31], [19, 33], [25, 32], [24, 29], [22, 34],
  [27, 33], [27, 33], [30, 36], [28, 33], [28, 35], [30, 36],
  [29, 35], [30, 35], [30, 35], [29, 35], [32, 35], [31, 36],
  [42, 33], [38, 34], [38, 35], [42, 33], [36, 36], [37, 35]
] as const;

const weaponSizes: Record<string, number> = {
  arco: 29, besta: 27, azagaia: 30, lanca: 31, alabarda: 34, brasa: 35, 'adaga-sonho': 20
};

export function heroBaseSkin(weapon?: string): string {
  return weapon === 'espada' ? 'cavaleiro' : 'cavaleiro-sem-arma';
}

export class HeroEquipment {
  private readonly armor: Phaser.GameObjects.Graphics;
  private readonly weapon: Phaser.GameObjects.Image;
  private readonly shield: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene) {
    this.armor = scene.add.graphics();
    this.shield = scene.add.image(0, 0, 'items').setVisible(false);
    this.weapon = scene.add.image(0, 0, 'items').setVisible(false);
  }

  update(player: Phaser.GameObjects.Sprite, equipment: Progress['equipamento'], direction: Direction): void {
    const x = Math.floor(player.x) - player.displayOriginX;
    const y = Math.floor(player.y) - player.displayOriginY;
    const angle = player.anims.isPlaying ? player.anims.currentFrame?.index ?? 1 : 1;
    const daggerSwing = player.texture.key === 'velak-adaga-ataque';
    const back = direction === Direction.UP;
    const left = direction === Direction.LEFT;
    const front = direction === Direction.DOWN;
    const row = front ? 0 : left ? 1 : back ? 3 : 2;
    const step = Number(player.frame.name) % (daggerSwing ? 3 : 6);
    const [handX, handY] = handPositions[row * 6 + step];
    const depth = player.depth + 0.01;
    const weapon = equipment.arma ? getItem(equipment.arma) : undefined;
    const showWeapon = Boolean(weapon && weapon.id !== 'espada' && !daggerSwing);

    this.armor.setPosition(x, y).setDepth(depth).setAlpha(player.alpha).clear();
    this.drawArmor(equipment, front, left, back, step);

    this.weapon.setVisible(showWeapon);
    if (weapon && showWeapon) {
      const side = left || front ? -1 : 1;
      const size = weaponSizes[weapon.id] ?? 25;
      this.weapon.setFrame(weapon.icone).setDisplaySize(size, size)
        .setPosition(x + handX + side * 6, y + handY - 4)
        .setFlipX(side < 0).setRotation(side * (angle - 1) * 0.15).setDepth(depth + 0.02).setAlpha(player.alpha);
    }

    const shield = equipment.escudo ? getItem(equipment.escudo) : undefined;
    this.shield.setVisible(Boolean(shield));
    if (shield) {
      const shieldX = front ? 45 : left ? 40 : back ? 22 : 36;
      this.shield.setFrame(shield.icone).setDisplaySize(18, 18)
        .setPosition(x + shieldX, y + 30 + (step % 3 === 1 ? 1 : 0)).setDepth(depth + 0.01).setAlpha(player.alpha);
    }
  }

  private drawArmor(equipment: Progress['equipamento'], front: boolean, left: boolean, back: boolean, step: number): void {
    const headX = front ? 35 : left ? 33 : back ? 33 : 30;
    const bob = step % 3 === 1 ? 1 : 0;
    if (equipment.elmo) {
      this.armor.fillStyle(0x29364c).fillRect(headX - 5, 10 + bob, 11, 8);
      this.armor.fillStyle(0xb68c56).fillRect(headX - 4, 11 + bob, 9, 3);
      this.armor.fillStyle(0xf7e3bc).fillRect(headX - 3, 10 + bob, 7, 1);
      this.armor.fillStyle(0x91a9b7).fillRect(headX - 3, 14 + bob, 7, 3);
    }
    if (equipment.armadura) {
      const chestX = headX - (front || back ? 6 : 4);
      const width = front || back ? 12 : 9;
      this.armor.fillStyle(0x29364c).fillRect(chestX - 1, 21 + bob, width + 2, 13);
      this.armor.fillStyle(0x536a80).fillRect(chestX, 22 + bob, width, 10);
      this.armor.fillStyle(0xdce6e9).fillRect(chestX + 1, 23 + bob, width - 2, 2);
      this.armor.fillStyle(0x29364c).fillRect(chestX + 1, 29 + bob, width - 2, 3);
    }
    if (equipment.calças) {
      const leg = front || back ? headX - 5 : headX - 3;
      this.armor.fillStyle(0x754236).fillRect(leg, 37 + bob, 4, 7).fillRect(leg + 7, 38 - bob, 4, 6);
      this.armor.fillStyle(0xa66c48).fillRect(leg, 38 + bob, 2, 4).fillRect(leg + 7, 39 - bob, 2, 3);
    }
    if (equipment.botas) {
      const foot = front || back ? headX - 6 : headX - 3;
      this.armor.fillStyle(0x51382b).fillRect(foot, 45 + bob, 5, 4).fillRect(foot + 8, 45 - bob, 5, 4);
      this.armor.fillStyle(0xdca76b).fillRect(foot, 45 + bob, 4, 1).fillRect(foot + 8, 45 - bob, 4, 1);
    }
  }
}
