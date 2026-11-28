import Phaser from 'phaser';
import type { GameScene } from '../scenes/GameScene';
import { resumo } from '../systems/stats';

/** Interface fixa em coordenadas da cena UI (480 × 270). */
export class InterfaceHeroi {
  private readonly recursos: Phaser.GameObjects.Image[] = [];
  private readonly valores: Phaser.GameObjects.Text[] = [];
  private readonly habilidades: Phaser.GameObjects.Image[] = [];
  private readonly recarga: Phaser.GameObjects.Graphics;
  private readonly ouro: Phaser.GameObjects.Text;
  private readonly placaOuro: Phaser.GameObjects.Image;
  private readonly elementosMapa: Phaser.GameObjects.Components.Visible[];
  private readonly mini: Phaser.GameObjects.Image;
  private readonly pontos: Phaser.GameObjects.Graphics;
  private readonly formatoOuro = new Intl.NumberFormat('pt-BR');
  private readonly mapaX = 437;
  private readonly mapaY = 40;
  private readonly raio = 32;

  constructor(scene: Phaser.Scene, private readonly mundo: GameScene,
    mochila: () => void, mapa: () => void, arvore: () => void, bloqueada: () => boolean) {
    const imagem = (x: number, y: number, frame: string, w: number, h: number) =>
      scene.add.image(x, y, 'interface', frame).setDisplaySize(w, h);
    const texto = (x: number, y: number, size: number, value = '') =>
      scene.add.text(x, y, value, { fontFamily: 'Grenze, Georgia, serif', fontSize: size + 'px',
        color: '#fff0cd', stroke: '#170f0b', strokeThickness: 1.5, resolution: 2 }).setOrigin(0.5);
    const acao = (x: number, y: number, w: number, h: number, usar: () => void) =>
      scene.add.zone(x, y, w, h).setInteractive({ useHandCursor: true })
        .on('pointerdown', (p: Phaser.Input.Pointer) => { if (p.leftButtonDown() && !bloqueada()) usar(); });

    imagem(240, 226.5, 'barra', 480, 87);
    this.placaOuro = imagem(38, 181, 'ouro', 70, 22);
    this.ouro = texto(47, 181, 12);
    acao(37, 231, 72, 74, mochila);
    for (const [i, y] of [223, 244].entries()) {
      this.recursos.push(imagem(80, y, 'recurso-' + i, 110, 8).setOrigin(0, 0.5));
      this.valores.push(texto(134, y, 12));
    }
    const centros = [226, 267, 308, 349, 392, 443];
    centros.forEach((x, i) => {
      this.habilidades.push(imagem(x, 235, 'skill-' + i, i < 4 ? 33 : 37, 40));
      acao(x, 235, i < 4 ? 40 : 46, 56, () => {
        if (i < 4) mundo.useAbility(i);
        else if (i === 4) mundo.useClassAbility('ultimate');
        else arvore();
      });
    });
    this.recarga = scene.add.graphics();
    this.atualizarHabilidades();

    const { mapa: regiao } = mundo.progress;
    const mascara = scene.make.graphics({}).fillStyle(0xffffff).fillCircle(this.mapaX, this.mapaY, this.raio);
    const recorte = mascara.createGeometryMask();
    const fundo = scene.add.circle(this.mapaX, this.mapaY, this.raio, 0x17171b);
    this.mini = scene.add.image(0, 0, 'radar-' + regiao).setOrigin(0).setMask(recorte);
    this.pontos = scene.add.graphics().setMask(recorte);
    const aro = imagem(this.mapaX, this.mapaY, 'aro', 80, 80);
    const placa = scene.add.rectangle(this.mapaX, 81, 85, 12, 0x151319, 0.94).setStrokeStyle(1, 0x655849);
    const nome = texto(this.mapaX, 81, 11, mundo.location);
    nome.setScale(Math.min(1, 81 / nome.width));
    const zona = acao(this.mapaX, 44, 85, 88, mapa);
    this.elementosMapa = [fundo, this.mini, this.pontos, aro, placa, nome, zona];
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { recorte.destroy(); mascara.destroy(); });
  }

  mostrarMochila(aberta: boolean): void {
    const x = aberta ? 138 : 38;
    const y = aberta ? 26 : 181;
    this.placaOuro.setPosition(x, y).setDepth(aberta ? 21 : 0);
    this.ouro.setPosition(x + 9, y).setDepth(aberta ? 21 : 0);
    this.elementosMapa.forEach(elemento => elemento.setVisible(!aberta));
  }

  atualizarHabilidades(): void {
    const { ativas, ultimate, passivas } = this.mundo.progress.arvore;
    const ids = [...ativas, ultimate, passivas[0]];
    this.habilidades.forEach((icone, i) => {
      const id = ids[i];
      icone.setTexture(id ? 'habilidades' : 'interface', id || 'skill-' + i)
        .setDisplaySize(i < 4 ? 33 : 37, 40).setAlpha(id || i < 4 ? 1 : 0.4);
    });
  }

  atualizar(): void {
    const progresso = this.mundo.progress;
    const stats = resumo(progresso);
    const maximos = [stats.vidaMax, stats.manaMax];
    [progresso.vida, progresso.mana].forEach((valor, i) => {
      const fill = this.recursos[i];
      const fracao = Phaser.Math.Clamp(valor / maximos[i], 0, 1);
      fill.setCrop(0, 0, Math.round(fill.width * fracao), fill.height);
      this.valores[i].setText(valor + '/' + maximos[i]);
    });
    this.recarga.clear();
    const ataque = this.mundo.attackCooldown;
    if (ataque.remaining > 0) {
      this.recarga.fillStyle(0x100e13, 0.65);
      for (const icone of this.habilidades.slice(0, 4)) {
        this.recarga.fillRect(icone.x - icone.displayWidth / 2, icone.y - 20,
          icone.displayWidth, 40 * (1 - ataque.progress));
      }
    }
    this.ouro.setText(this.formatoOuro.format(progresso.ouro));
    this.ouro.setScale(Math.min(1, 42 / this.ouro.width));
    const { width, height, markers } = this.mundo.minimap;
    const heroi = this.mundo.position;
    const escala = this.raio / 11;
    const x = this.mapaX - (heroi.x + 0.5) * escala;
    const y = this.mapaY - (heroi.y + 0.5) * escala;
    this.mini.setPosition(x, y).setDisplaySize(width * escala, height * escala);
    this.pontos.clear();
    for (const { tile, color } of markers) {
      const px = x + (tile.x + 0.5) * escala;
      const py = y + (tile.y + 0.5) * escala;
      if (color === 0xfaf8e0) {
        this.pontos.fillStyle(0xf8df97).fillTriangle(px, py - 3, px - 2, py + 2, px + 2, py + 2);
      } else this.pontos.fillStyle(color).fillCircle(px, py, 1.3);
    }
  }
}
