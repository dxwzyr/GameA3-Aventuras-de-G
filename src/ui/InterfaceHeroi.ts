import Phaser from 'phaser';
import type { GameScene } from '../scenes/GameScene';
import { resumo } from '../systems/stats';

const largura = 480;
const altura = 270;
const escalaBarra = 0.65;
const escalaMapa = 0.72;
const barraX = (x: number) => largura / 2 + (x - largura / 2) * escalaBarra;
const barraY = (y: number) => altura + (y - altura) * escalaBarra;
const centros = [226, 267, 308, 349, 392, 443];
const larguraIcone = (i: number) => i < 4 ? 33 : 37;
const mapaX = largura - 43 * escalaMapa;
const mapaY = 40 * escalaMapa;
const raio = 32 * escalaMapa;
const formatoOuro = new Intl.NumberFormat('pt-BR');

/** Desenha a HUD na resolução da tela; as áreas de clique continuam nas coordenadas do Phaser. */
export class InterfaceHeroi {
  private readonly canvas = document.createElement('canvas');
  private readonly ctx = this.canvas.getContext('2d')!;
  private readonly radar: Phaser.Textures.Frame;
  private readonly barra: Phaser.Textures.Frame;
  private readonly placaOuro: Phaser.Textures.Frame;
  private readonly aro: Phaser.Textures.Frame;
  private readonly recursos: Phaser.Textures.Frame[];
  private readonly icones: (Phaser.Textures.Frame | null)[] = [];
  private mochilaAberta = false;

  constructor(scene: Phaser.Scene, private readonly mundo: GameScene,
    mochila: () => void, mapa: () => void, arvore: () => void, private readonly bloqueada: () => boolean) {
    this.radar = scene.textures.getFrame('radar-' + mundo.progress.mapa);
    this.barra = scene.textures.getFrame('interface', 'barra');
    this.placaOuro = scene.textures.getFrame('interface', 'ouro');
    this.aro = scene.textures.getFrame('interface', 'aro');
    this.recursos = [0, 1].map(i => scene.textures.getFrame('interface', 'recurso-' + i));

    const camada = document.createElement('div');
    camada.className = 'hud-heroi';
    camada.setAttribute('aria-hidden', 'true');
    camada.append(this.canvas);
    scene.game.canvas.parentElement!.append(camada);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => camada.remove());

    const acao = (x: number, y: number, w: number, h: number, usar: () => void) =>
      scene.add.zone(x, y, w, h).setInteractive({ useHandCursor: true })
        .on('pointerdown', (p: Phaser.Input.Pointer) => { if (p.leftButtonDown() && !bloqueada()) usar(); });
    acao(barraX(37), barraY(231), 72 * escalaBarra, 74 * escalaBarra, mochila);
    centros.forEach((x, i) => {
      acao(barraX(x), barraY(235), (i < 4 ? 40 : 46) * escalaBarra, 56 * escalaBarra, () => {
        if (i === 5) arvore();
        else if (this.icones[i]) {
          if (i < 4) mundo.useAbility(i);
          else mundo.useClassAbility('ultimate');
        }
      });
    });
    acao(mapaX, 44 * escalaMapa, 85 * escalaMapa, 88 * escalaMapa, mapa);
    this.atualizarHabilidades();
  }

  mostrarMochila(aberta: boolean): void {
    this.mochilaAberta = aberta;
  }

  atualizarHabilidades(): void {
    const { ativas, ultimate, passivas } = this.mundo.progress.arvore;
    for (const [i, id] of [...ativas, ultimate, passivas[0]].entries()) {
      this.icones[i] = id ? this.mundo.textures.getFrame('habilidades', id) : null;
    }
  }

  private imagem(frame: Phaser.Textures.Frame, x: number, y: number, w: number, h: number, fracao = 1): void {
    if (fracao <= 0) return;
    this.ctx.drawImage(frame.source.image as HTMLImageElement, frame.cutX, frame.cutY,
      frame.cutWidth * fracao, frame.cutHeight, x, y, w * fracao, h);
  }

  private texto(texto: string, x: number, y: number, tamanho: number, maximo: number, gotico = false): void {
    const ctx = this.ctx;
    ctx.font = gotico ? `${tamanho}px Grenze, Georgia, serif` : `bold ${tamanho}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = '#170f0b';
    ctx.lineWidth = 1.4;
    ctx.lineJoin = 'round';
    ctx.strokeText(texto, x, y, maximo);
    ctx.fillStyle = '#fff0cd';
    ctx.fillText(texto, x, y, maximo);
  }

  atualizar(): void {
    const canvas = this.canvas;
    canvas.hidden = this.bloqueada() && !this.mochilaAberta;
    if (canvas.hidden) return;
    const jogo = this.mundo.game.canvas;
    const densidade = Math.min(window.devicePixelRatio || 1, 2);
    const pixelsX = Math.max(1, Math.round(jogo.clientWidth * densidade));
    const pixelsY = Math.max(1, Math.round(jogo.clientHeight * densidade));
    if (canvas.width !== pixelsX) canvas.width = pixelsX;
    if (canvas.height !== pixelsY) canvas.height = pixelsY;
    const ctx = this.ctx;
    ctx.setTransform(pixelsX / largura, 0, 0, pixelsY / altura, 0, 0);
    ctx.clearRect(0, 0, largura, altura);
    ctx.imageSmoothingEnabled = false;

    const progresso = this.mundo.progress;
    const stats = resumo(progresso);
    const maximos = [stats.vidaMax, stats.manaMax];
    this.imagem(this.barra, barraX(0), barraY(183), largura * escalaBarra, 87 * escalaBarra);
    for (const [i, valor] of [progresso.vida, progresso.mana].entries()) {
      const y = i === 0 ? 223 : 244;
      const fracao = Phaser.Math.Clamp(valor / maximos[i], 0, 1);
      this.imagem(this.recursos[i], barraX(80), barraY(y - 4), 110 * escalaBarra, 8 * escalaBarra, fracao);
      this.texto(valor + '/' + maximos[i], barraX(134), barraY(y), 12, 104 * escalaBarra, true);
    }

    const ataque = this.mundo.attackCooldown;
    for (const [i, centro] of centros.entries()) {
      const icone = this.icones[i];
      if (!icone) continue;
      const w = larguraIcone(i);
      const x = barraX(centro - w / 2);
      const y = barraY(215);
      this.imagem(icone, x, y, w * escalaBarra, 40 * escalaBarra);
      if (i < 4 && ataque.remaining > 0) {
        ctx.fillStyle = 'rgba(16, 14, 19, 0.65)';
        ctx.fillRect(x, y, w * escalaBarra, 40 * escalaBarra * (1 - ataque.progress));
      }
    }

    const escalaOuro = this.mochilaAberta ? 1 : escalaBarra;
    const x = this.mochilaAberta ? 138 : barraX(38);
    const y = this.mochilaAberta ? 26 : barraY(181);
    this.imagem(this.placaOuro, x - 35 * escalaOuro, y - 11 * escalaOuro, 70 * escalaOuro, 22 * escalaOuro);
    this.texto(formatoOuro.format(progresso.ouro), x + 9 * escalaOuro, y, 14 * escalaOuro, 42 * escalaOuro, true);

    if (!this.mochilaAberta) this.desenharMapa();
  }

  private desenharMapa(): void {
    const ctx = this.ctx;
    const { width, height, markers } = this.mundo.minimap;
    const heroi = this.mundo.position;
    const escala = raio / 11;
    const x = mapaX - (heroi.x + 0.5) * escala;
    const y = mapaY - (heroi.y + 0.5) * escala;

    ctx.save();
    ctx.beginPath();
    ctx.arc(mapaX, mapaY, raio, 0, 2 * Math.PI);
    ctx.clip();
    ctx.fillStyle = '#17171b';
    ctx.fillRect(mapaX - raio, mapaY - raio, 2 * raio, 2 * raio);
    this.imagem(this.radar, x, y, width * escala, height * escala);
    for (const { tile, color } of markers) {
      const px = x + (tile.x + 0.5) * escala;
      const py = y + (tile.y + 0.5) * escala;
      ctx.beginPath();
      if (color === 0xfaf8e0) {
        ctx.fillStyle = '#f8df97';
        ctx.moveTo(px, py - 3 * escalaMapa);
        ctx.lineTo(px - 2 * escalaMapa, py + 2 * escalaMapa);
        ctx.lineTo(px + 2 * escalaMapa, py + 2 * escalaMapa);
      } else {
        ctx.fillStyle = '#' + color.toString(16).padStart(6, '0');
        ctx.arc(px, py, 1.3 * escalaMapa, 0, 2 * Math.PI);
      }
      ctx.fill();
    }
    ctx.restore();

    this.imagem(this.aro, mapaX - 40 * escalaMapa, 0, 80 * escalaMapa, 80 * escalaMapa);
    const placaX = mapaX - 42.5 * escalaMapa;
    ctx.fillStyle = 'rgba(21, 19, 25, 0.94)';
    ctx.strokeStyle = '#655849';
    ctx.lineWidth = escalaMapa;
    ctx.fillRect(placaX, 75 * escalaMapa, 85 * escalaMapa, 12 * escalaMapa);
    ctx.strokeRect(placaX, 75 * escalaMapa, 85 * escalaMapa, 12 * escalaMapa);
    this.texto(this.mundo.location, mapaX, 81 * escalaMapa, 10 * escalaMapa, 81 * escalaMapa);
  }
}
