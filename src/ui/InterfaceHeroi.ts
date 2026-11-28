import Phaser from 'phaser';
import type { GameScene } from '../scenes/GameScene';
import { resumo } from '../systems/stats';

const escalaBarra = 0.65;
const escalaMapa = 0.72;
const barraX = (x: number) => 240 + (x - 240) * escalaBarra;
const barraY = (y: number) => 270 + (y - 270) * escalaBarra;
const ouroX = barraX(38);
const ouroY = barraY(181);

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
  private readonly mapaX = 480 - 43 * escalaMapa;
  private readonly mapaY = 40 * escalaMapa;
  private escalaOuro = escalaBarra;
  private readonly raio = 32 * escalaMapa;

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

    imagem(240, barraY(226.5), 'barra', 480 * escalaBarra, 87 * escalaBarra);
    this.placaOuro = imagem(ouroX, ouroY, 'ouro', 70 * escalaBarra, 22 * escalaBarra);
    this.ouro = texto(barraX(47), ouroY, 12).setScale(escalaBarra);
    acao(barraX(37), barraY(231), 72 * escalaBarra, 74 * escalaBarra, mochila);
    for (const [i, y] of [223, 244].entries()) {
      this.recursos.push(imagem(barraX(80), barraY(y), 'recurso-' + i, 110 * escalaBarra, 8 * escalaBarra).setOrigin(0, 0.5));
      this.valores.push(texto(barraX(134), barraY(y), 12).setScale(escalaBarra));
    }
    const centros = [226, 267, 308, 349, 392, 443];
    centros.forEach((x, i) => {
      const icone = scene.add.image(barraX(x), barraY(235), 'habilidades').setVisible(false);
      this.habilidades.push(icone);
      acao(icone.x, icone.y, (i < 4 ? 40 : 46) * escalaBarra, 56 * escalaBarra, () => {
        if (i === 5) arvore();
        else if (icone.visible) {
          if (i < 4) mundo.useAbility(i);
          else mundo.useClassAbility('ultimate');
        }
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
    const aro = imagem(this.mapaX, this.mapaY, 'aro', 80 * escalaMapa, 80 * escalaMapa);
    const placa = scene.add.rectangle(this.mapaX, 81 * escalaMapa, 85 * escalaMapa, 12 * escalaMapa, 0x151319, 0.94).setStrokeStyle(1, 0x655849);
    const nome = texto(this.mapaX, 81 * escalaMapa, 11, mundo.location);
    nome.setScale(escalaMapa * Math.min(1, 81 / nome.width));
    const zona = acao(this.mapaX, 44 * escalaMapa, 85 * escalaMapa, 88 * escalaMapa, mapa);
    this.elementosMapa = [fundo, this.mini, this.pontos, aro, placa, nome, zona];
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { recorte.destroy(); mascara.destroy(); });
  }

  mostrarMochila(aberta: boolean): void {
    this.escalaOuro = aberta ? 1 : escalaBarra;
    const x = aberta ? 138 : ouroX;
    const y = aberta ? 26 : ouroY;
    this.placaOuro.setPosition(x, y).setDisplaySize(70 * this.escalaOuro, 22 * this.escalaOuro).setDepth(aberta ? 21 : 0);
    this.ouro.setPosition(x + 9 * this.escalaOuro, y).setDepth(aberta ? 21 : 0);
    this.ajustarTextoOuro();
    this.elementosMapa.forEach(elemento => elemento.setVisible(!aberta));
  }

  atualizarHabilidades(): void {
    const { ativas, ultimate, passivas } = this.mundo.progress.arvore;
    const ids = [ativas[0], ativas[1], ativas[2], ativas[3], ultimate, passivas[0]];
    this.habilidades.forEach((icone, i) => {
      const id = ids[i];
      icone.setVisible(Boolean(id));
      if (id) icone.setFrame(id).setDisplaySize((i < 4 ? 33 : 37) * escalaBarra, 40 * escalaBarra);
    });
  }

  private ajustarTextoOuro(): void {
    this.ouro.setScale(this.escalaOuro * Math.min(1, 42 / this.ouro.width));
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
        if (!icone.visible) continue;
        this.recarga.fillRect(icone.x - icone.displayWidth / 2, icone.y - icone.displayHeight / 2,
          icone.displayWidth, icone.displayHeight * (1 - ataque.progress));
      }
    }
    this.ouro.setText(this.formatoOuro.format(progresso.ouro));
    this.ajustarTextoOuro();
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
        this.pontos.fillStyle(0xf8df97).fillTriangle(px, py - 3 * escalaMapa, px - 2 * escalaMapa, py + 2 * escalaMapa,
          px + 2 * escalaMapa, py + 2 * escalaMapa);
      } else this.pontos.fillStyle(color).fillCircle(px, py, 1.3 * escalaMapa);
    }
  }
}
