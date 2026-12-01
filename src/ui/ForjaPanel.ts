import type Phaser from 'phaser';
import { getItem } from '../config/items';
import { espadaForjavel } from '../config/forja';
import { melhorarEspada, melhoriaDisponivel, possuiEspadaForjavel } from '../systems/ArmaForjavel';
import type { Progress } from '../systems/progress';

interface ForjaUi {
  open(): Phaser.GameObjects.Container;
  close(): void;
  label(x: number, y: number, text: string, size: number, color: number): Phaser.GameObjects.BitmapText;
  box(x: number, y: number, width: number, height: number): Phaser.GameObjects.Rectangle;
  button(x: number, y: number, width: number, title: string, run: () => void, primary?: boolean): Phaser.GameObjects.Container;
}

interface ForjaHost {
  progress(): Progress;
  podeUsar(): boolean;
  save(): void;
}

export class ForjaPanel {
  constructor(private readonly ui: ForjaUi, private readonly host: ForjaHost) {}

  show(): void {
    if (!this.host.podeUsar()) return;
    const progresso = this.host.progress();
    const { nivel, atual, proximo, erro } = melhoriaDisponivel(progresso);
    const item = getItem(espadaForjavel)!;
    const layer = this.ui.open();
    const title = 0xf7d391, text = 0xe6ddc7, muted = 0xb4bfae;
    const label = (y: number, value: string, size = 10, cor = text) => this.ui.label(118, y, value, size, cor);
    layer.add([
      this.ui.box(99, 45, 282, 175),
      label(61, 'Forja de Bram', 15, title),
      label(86, item.nome, 11),
      label(148, `Suas moedas: ${progresso.ouro}`, 9, muted),
      this.ui.button(294, 184, 66, 'Fechar', () => this.ui.close())
    ]);
    if (!possuiEspadaForjavel(progresso)) {
      layer.add(label(112, 'Recolha a espada de um inimigo na Cripta.', 9, muted));
      return;
    }
    layer.add(label(108, `Nível atual: ${nivel}  ·  Ataque da arma: ${item.ataque + atual.bonus}`));
    if (proximo) {
      layer.add([
        label(123, `Próximo: nível ${nivel + 1}  ·  +${proximo.bonus - atual.bonus} de ataque`),
        label(136, `Custo: ${proximo.custo} moedas`, 9)
      ]);
    }
    if (erro) layer.add(label(164, erro, 9, title));
    else layer.add(this.ui.button(118, 184, 150, 'Confirmar melhoria', () => this.confirmar(nivel), true));
  }

  private confirmar(nivelExibido: number): void {
    if (!this.host.podeUsar()) {
      this.ui.close();
      return;
    }
    if (melhorarEspada(this.host.progress(), nivelExibido)) this.host.save();
    this.show();
  }
}
