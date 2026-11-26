import Phaser from 'phaser';
import { getGameEventBus } from '../systems/GameEventBus';

export interface DadosDaMorte { xpPerdido: number; ouroPerdido: number; jaTinhaMarca: boolean }
type Botao = (x: number, y: number, width: number, title: string, run: () => void, primary?: boolean) => Phaser.GameObjects.Container;

const ivory = 0xf3e5c3;
const vermelho = 0xc8102e;
const escuro = 0x1a0508;
const profundidade = 100;

/** Letreiro "VOCÊ MORREU" com a perda da penalidade; só desenha, a regra e o save são do Back. */
export class DeathBanner {
  private camada?: Phaser.GameObjects.Container;
  private fechando = false;
  private pronto = false;
  private avisar = false;

  constructor(private readonly scene: Phaser.Scene, private readonly botao: Botao) {
    const bus = getGameEventBus(scene.game);
    bus.on('heroi-morreu', this.mostrar, this);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      bus.off('heroi-morreu', this.mostrar, this);
      this.camada?.destroy();
      this.camada = undefined;
      scene.input.keyboard?.off('keydown', this.tecla, this);
    });
  }

  get aberto(): boolean { return Boolean(this.camada); }

  mostrar = (dados: DadosDaMorte, avisar = true): void => {
    if (this.camada) return;
    const s = this.scene;
    this.fechando = false;
    this.pronto = false;
    this.avisar = avisar;
    const veu = s.add.rectangle(0, 0, 480, 270, 0x0a0305, 0.8).setOrigin(0).setAlpha(0).setInteractive();
    const titulo = s.add.container(240, 104).setScale(3.2).setAlpha(0);
    // Contorno grosso: cópias escuras deslocadas em volta do texto vermelho.
    const letreiro = (dx: number, dy: number, cor: number) => s.add.bitmapText(dx, dy, 'pixel', 'VOCÊ MORREU', 32).setOrigin(0.5).setTint(cor);
    for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-2, -2], [2, -2], [-2, 2], [2, 2]]) titulo.add(letreiro(dx, dy, escuro));
    titulo.add(letreiro(3, 4, 0x000000));
    titulo.add(letreiro(0, 0, vermelho));

    const partes: string[] = [];
    if (dados.xpPerdido > 0) partes.push(`${dados.xpPerdido} XP`);
    if (dados.ouroPerdido > 0) partes.push(`${dados.ouroPerdido} ouro`);
    const perda = partes.length ? s.add.bitmapText(240, 148, 'pixel-9', `Perdeu ${partes.join(' e ')}`, 9).setTint(ivory).setOrigin(0.5) : undefined;
    const marca = s.add.bitmapText(240, 162, 'pixel-8', dados.jaTinhaMarca ? 'A Marca da Queda continua em você.' : 'Você recebeu a Marca da Queda.', 8)
      .setTint(0xa0ad97).setOrigin(0.5);
    const voltar = this.botao(189, 182, 102, 'Voltar à vila', () => this.fechar(), true);
    const extras = [perda, marca, voltar].filter(Boolean) as Phaser.GameObjects.Container[];
    extras.forEach(o => o.setAlpha(0));

    this.camada = s.add.container(0, 0, [veu, titulo, ...extras]).setDepth(profundidade);
    s.tweens.add({ targets: veu, alpha: 0.8, duration: 300 });
    s.tweens.add({
      targets: titulo, scale: 1, alpha: 1, duration: 420, ease: 'Back.easeOut',
      onComplete: () => {
        s.cameras.main.shake(180, 0.004);
        s.tweens.add({ targets: titulo, scale: 1.05, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        s.tweens.add({ targets: titulo, x: 241, duration: 45, yoyo: true, repeat: 5, onComplete: () => titulo.setX(240) });
      }
    });
    s.tweens.add({ targets: extras, alpha: 1, duration: 350, delay: 1200, onComplete: () => { this.pronto = true; } });
    s.input.keyboard?.on('keydown', this.tecla, this);
  };

  private tecla(evento: KeyboardEvent): void {
    if (evento.code === 'Enter' || evento.code === 'Space' || evento.code === 'NumpadEnter') this.fechar();
  }

  private fechar(): void {
    const camada = this.camada;
    if (!camada || this.fechando || !this.pronto) return;
    this.fechando = true;
    this.scene.input.keyboard?.off('keydown', this.tecla, this);
    // Avisa o Back (uma vez): só agora a volta à vila acontece. A troca de cena destrói o painel, por isso o fade é curto.
    if (this.avisar) getGameEventBus(this.scene.game).emit('morte-confirmada', undefined);
    this.scene.tweens.add({
      targets: camada, alpha: 0, duration: 250,
      onComplete: () => { camada.destroy(); if (this.camada === camada) this.camada = undefined; }
    });
  }
}
