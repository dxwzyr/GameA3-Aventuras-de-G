import type Phaser from 'phaser';
import { bonusPassivos, caminhos, idsCaminhos, skills, type Caminho, type Skill } from '../config/skillTree';
import { efeitoDaTecnica } from '../systems/ClassCombat';
import type { Progress } from '../systems/progress';
import {
  alternarPassiva, aprenderSkill, bloqueioSkill, custoSkill, equiparAtiva, equiparUltimate, hibridaDaArvore,
  marcos, novaArvore, pontosDeSkill, progressoArvore, slotsPassivas, tecnica
} from '../systems/SkillTree';
import { pixelFrame } from './PixelFrame';

type Aba = 'ativa' | 'passiva' | 'ultimate' | 'hibrida';
const abas: [Aba, string][] = [['ativa', 'Ativas'], ['passiva', 'Passivas'], ['ultimate', 'Ultimates'], ['hibrida', 'Híbridas']];
const porPagina = 6;
const gold = 0xd9ad66;
const muted = 0xa0ad97;
const verde = 0xa3d792;
const aviso = 0xffba96;

interface RenderArvore {
  readonly scene: Phaser.Scene;
  open(): Phaser.GameObjects.Container;
  close(): void;
  label(x: number, y: number, text: string, size?: number, color?: number): Phaser.GameObjects.BitmapText;
  button(x: number, y: number, width: number, title: string, run: () => void, primary?: boolean): Phaser.GameObjects.Container;
}

interface HostArvore {
  progress(): Progress;
  canEdit(): boolean;
  reset(): void;
  save(): void;
}

const numero = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
const pct = (n: number) => `${Math.round(100 * n)}%`;

function descricao(skill: Skill, hibrida?: string): string {
  if (skill.grupo === 'passiva') return `${bonusPassivos[skill.bonus]} em ${pct(skill.valor)}.`;
  if (skill.efeito === null) return 'Magias ofensivas do Mago passam a atingir no corpo a corpo e causam +35% de dano.';
  const ativa = tecnica(skill.id);
  if (!ativa) return '';
  const e = efeitoDaTecnica(ativa, hibrida);
  const partes = [`${e.mana} mana · ${numero(e.recarga)} s`];
  if (e.poder) partes.push(`Dano ${numero(e.poder)}× · ${e.alcance ? `até ${e.alcance} casas` : 'ao redor do herói'}`);
  if (e.raio) partes.push(`Área de ${e.raio} ${e.raio === 1 ? 'casa' : 'casas'}`);
  if (e.tipo === 'arco' && e.poder > 0) partes.push('Requer arco ou besta e 1 munição');
  if (e.cura) partes.push(`Cura ${pct(e.cura)} da vida máxima`);
  if (e.escudo) partes.push(`Escudo de ${pct(e.escudo)} da vida por 7 s`);
  if (e.dreno) partes.push(`Recupera ${pct(e.dreno)} do dano causado`);
  if (e.lentidao) partes.push(`Desacelera por ${numero(e.lentidao)} s`);
  if (e.furtividade) partes.push(`Invisível por ${numero(e.furtividade)} s`);
  if (e.forja) partes.push(`Espada em chamas por ${numero(e.forja)} s. +40% ao dano com ela`);
  return partes.join('\n');
}

export class SkillTreePanel {
  private caminho: Caminho = 'guerreiro';
  private aba: Aba = 'ativa';
  private pagina = 0;
  private selecao?: string;
  private confirmando = false;
  private aviso = '';

  constructor(private readonly ui: RenderArvore, private readonly host: HostArvore) {}

  show(): void {
    this.caminho = this.host.progress().arvore.principal ?? 'guerreiro';
    this.aba = 'ativa';
    this.pagina = 0;
    this.selecao = undefined;
    this.confirmando = false;
    this.aviso = '';
    this.draw();
  }

  private draw(): void {
    const { arvore, nivel } = this.host.progress();
    const { principal } = arvore;
    const { base, ativas } = progressoArvore(arvore);
    const pontos = pontosDeSkill(arvore, nivel);
    const layer = this.ui.open();
    const dados = caminhos[this.caminho];
    const evoluiu = base >= marcos.evolucao;
    const titulo = principal && evoluiu ? caminhos[principal].evolucao : principal ? caminhos[principal].nome : 'Escolha seu caminho';
    layer.add([
      pixelFrame(this.ui.scene, 11, 6, 458, 258).setAlpha(.98),
      this.ui.label(22, 12, 'ÁRVORE DE HABILIDADES', 14, gold),
      this.ui.button(435, 11, 23, 'X', () => this.ui.close()),
      this.ui.label(23, 33, titulo, 9, principal ? caminhos[principal].cor : muted),
      this.ui.label(426, 33, `${ativas}/10 ativas · ${pontos} ${pontos === 1 ? 'ponto' : 'pontos'}`, 9, gold).setOrigin(1, 0)
    ]);

    idsCaminhos.forEach((id, i) => {
      layer.add(this.ui.button(23 + i * 73, 46, 69, caminhos[id].nome, () => {
        this.caminho = id;
        this.trocarAba(this.aba);
      }, id === this.caminho));
    });
    abas.forEach(([aba, nome], i) => {
      layer.add(this.ui.button(23 + i * 77, 72, 72, nome, () => this.trocarAba(aba), this.aba === aba));
    });
    if (!principal) {
      layer.add(this.ui.button(334, 72, 124, 'Escolher caminho', () => this.mudar(() => {
        this.host.progress().arvore = novaArvore(this.caminho);
      }), true));
    } else {
      const subtitulo = this.caminho === principal ? dados.evolucao : 'Outro caminho';
      layer.add(this.ui.label(453, 79, subtitulo, 8, dados.cor).setOrigin(1, 0));
    }

    const hibrida = hibridaDaArvore(arvore);
    const lista = skills.filter(skill => {
      if (this.aba === 'hibrida') {
        return skill.grupo === 'hibrida' && (this.caminho === (principal ?? this.caminho)
          ? skill.caminho === this.caminho
          : skill.caminho === principal && skill.origem === this.caminho);
      }
      if (skill.caminho !== this.caminho) return false;
      return this.aba === 'ativa' ? skill.grupo === 'base' || skill.grupo === 'evolucao' : skill.grupo === this.aba;
    });
    const visiveis = lista.slice(this.pagina * porPagina, (this.pagina + 1) * porPagina);
    const selecionada = visiveis.find(skill => skill.id === this.selecao) ?? visiveis[0];
    visiveis.forEach((skill, i) => {
      const comprada = arvore.aprendidas.includes(skill.id);
      const texto = comprada ? `+ ${skill.nome}` : skill.nome;
      const selecionar = () => {
        this.selecao = skill.id;
        this.aviso = '';
        this.draw();
      };
      const linha = this.ui.button(44, 100 + i * 21, 183, texto, selecionar, selecionada === skill).setScale(1, .91);
      layer.add([
        linha,
        this.ui.scene.add.image(33, 110 + i * 21, 'habilidades', skill.id).setDisplaySize(19, 19)
          .setInteractive({ useHandCursor: true }).on('pointerdown', selecionar)
      ]);
    });
    if (lista.length > porPagina) {
      layer.add([
        this.ui.button(23, 231, 31, '<', () => this.mudarPagina(-1, lista.length)),
        this.ui.label(65, 238, `${this.pagina + 1}/${Math.ceil(lista.length / porPagina)}`, 8, muted),
        this.ui.button(93, 231, 31, '>', () => this.mudarPagina(1, lista.length))
      ]);
    }
    if (principal) {
      const texto = this.confirmando ? 'Confirmar reset' : 'Resetar árvore';
      layer.add(this.ui.button(127, 231, 100, texto, () => {
        if (this.confirmando) this.mudar(() => this.host.reset());
        else {
          this.confirmando = true;
          this.aviso = 'Devolve os pontos da árvore e permite trocar de caminho.';
          this.draw();
        }
      }, this.confirmando));
    }

    const detalhe = this.ui.scene.add.rectangle(235, 100, 223, 153, 0x201715, .95).setOrigin(0).setStrokeStyle(1, 0x6e523b);
    layer.add(detalhe);
    if (selecionada) this.detalhe(layer, selecionada, hibrida?.id);
    else layer.add(this.ui.label(244, 109, 'Sem habilidades disponíveis.', 9, muted));
  }

  private detalhe(layer: Phaser.GameObjects.Container, skill: Skill, hibrida?: string): void {
    const { arvore, nivel } = this.host.progress();
    const aprendeu = arvore.aprendidas.includes(skill.id);
    const subtitulo = skill.grupo === 'evolucao' ? caminhos[skill.caminho].evolucao :
      skill.grupo === 'hibrida' ? `Origem · ${caminhos[skill.origem].nome}` :
      skill.grupo === 'base' ? 'Ativa base' : caminhos[skill.caminho].evolucao;
    layer.add([
      this.ui.scene.add.image(260, 120, 'habilidades', skill.id).setDisplaySize(32, 32),
      this.ui.label(281, 105, skill.nome, 10, gold).setMaxWidth(173),
      this.ui.label(281, 129, subtitulo, 8, muted),
      this.ui.label(244, 144, descricao(skill, hibrida), 8).setMaxWidth(203)
    ]);
    if (this.aviso) {
      layer.add(this.ui.label(244, 204, this.aviso, 8, aviso).setMaxWidth(206));
      if (this.confirmando) return;
    }
    if (!aprendeu) {
      const bloqueio = bloqueioSkill(arvore, nivel, skill);
      if (bloqueio) layer.add(this.ui.label(244, 229, bloqueio, 8, aviso).setMaxWidth(202));
      else {
        const custo = custoSkill(skill);
        layer.add(this.ui.button(244, 225, 155, `Aprender · ${custo} ${custo === 1 ? 'ponto' : 'pontos'}`,
          () => this.mudar(() => aprenderSkill(arvore, nivel, skill)), true));
      }
      return;
    }
    switch (skill.grupo) {
      case 'base':
      case 'evolucao':
        layer.add(this.ui.label(244, 213, 'Equipar nas teclas 1–4', 8, muted));
        arvore.ativas.forEach((id, i) => {
          layer.add(this.ui.button(244 + i * 32, 225, 27, String(i + 1), () => this.mudar(() => {
            equiparAtiva(arvore, id === skill.id ? null : skill.id, i);
          }), id === skill.id));
        });
        break;
      case 'passiva': {
        const ativa = arvore.passivas.includes(skill.id);
        layer.add([
          this.ui.label(244, 213, `${arvore.passivas.length}/${slotsPassivas} passivas ativas`, 8, muted),
          this.ui.button(244, 225, 124, ativa ? 'Desativar' : 'Ativar', () => this.mudar(() =>
            alternarPassiva(arvore, skill.id) ? null : 'Desative uma passiva primeiro.'), ativa)
        ]);
        break;
      }
      case 'ultimate':
        layer.add(this.ui.button(244, 225, 124, arvore.ultimate === skill.id ? 'Retirar de U' : 'Equipar em U',
          () => this.mudar(() => { equiparUltimate(arvore, arvore.ultimate === skill.id ? null : skill.id); }), arvore.ultimate === skill.id));
        break;
      case 'hibrida':
        layer.add(this.ui.label(244, 231, skill.efeito ? 'Equipada na tecla H' : 'Modificador permanente da árvore', 8, verde));
    }
  }

  private mudar(acao: () => string | null | void): void {
    const retorno = this.host.canEdit() ? acao() : 'Espere terminar o combate para mudar a árvore.';
    this.aviso = retorno ?? '';
    if (!retorno) {
      this.confirmando = false;
      this.host.save();
    }
    this.draw();
  }

  private trocarAba(aba: Aba): void {
    this.aba = aba;
    this.pagina = 0;
    this.selecao = undefined;
    this.confirmando = false;
    this.aviso = '';
    this.draw();
  }

  private mudarPagina(delta: number, total: number): void {
    this.pagina = Math.max(0, Math.min(this.pagina + delta, Math.ceil(total / porPagina) - 1));
    this.selecao = undefined;
    this.aviso = '';
    this.draw();
  }
}
