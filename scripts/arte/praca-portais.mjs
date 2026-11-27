// Coordenadas locais em pixels. A caixa também posiciona as imagens no Phaser.
import sharp from 'sharp';
import { readFileSync, writeFileSync } from 'node:fs';
const caixa = { x:1280, y:0, largura:800, altura:512 };
const {largura:w, altura:h} = caixa;
const arte = 'public/assets/arte/';
const mapa = JSON.parse(readFileSync('public/assets/maps/cidade.json'));
const camada = nome => mapa.layers.find(l => l.name === nome);
const paleta = readFileSync('public/assets/paleta.hex','utf8').trim().split(/\s+/).map(s=>Buffer.from(s.slice(1),'hex'));
const atlas = await sharp('public/assets/tiles/adriel.png').ensureAlpha().raw().toBuffer();
const novo = () => Buffer.alloc(w*h*4);
const chao=novo(), frente=novo(), copas=novo();
let semente=98317;
const sorte = n => ((semente=(Math.imul(semente,1664525)+1013904223)>>>0)/4294967296)*n;
function ponto(buf,x,y,cor){
  x=Math.floor(x); y=Math.floor(y);
  if(x<0||y<0||x>=w||y>=h)return;
  const i=(y*w+x)*4;
  paleta[cor].copy(buf,i); buf[i+3]=255;
}
function linha(buf,x,y,dx,dy,cor){
  const n=Math.max(Math.abs(dx),Math.abs(dy),1);
  for(let i=0;i<=n;i++)ponto(buf,x+dx*i/n,y+dy*i/n,cor);
}
function forma(buf,x,y,vertices,cor){
  const altura=Math.max(...vertices.map(p=>p[1]));
  for(let j=Math.min(...vertices.map(p=>p[1]));j<=altura;j++){
    const cortes=[];
    vertices.forEach(([a,b],i)=>{
      const [c,d]=vertices[(i+1)%vertices.length];
      if((b<=j&&d>j)||(d<=j&&b>j))cortes.push(a+(j-b)*(c-a)/(d-b));
    });
    cortes.sort((a,b)=>a-b);
    for(let k=0;k<cortes.length;k+=2)linha(buf,x+Math.ceil(cortes[k]),y+j,Math.floor(cortes[k+1])-Math.ceil(cortes[k]),0,cor);
  }
}
const ondula=(x,y)=>Math.sin(x/29+Math.sin(y/17))*3+Math.sin(y/8+x/14)*2;
function caminho(x,y){
  const centros=[[208,288],[368,288],[592,320]];
  let d=Infinity;
  for(const [cx,cy] of centros){
    const t=Math.min(1,Math.max(0,((x-365)*(cx-365)+(y-393)*(cy-393))/((cx-365)**2+(cy-393)**2)));
    d=Math.min(d,Math.hypot(x-365-(cx-365)*t,(y-393-(cy-393)*t)*1.15)-25,
      Math.hypot((x-cx)*.59,(y-cy)*1.15)-36);
  }
  return d+ondula(x,y);
}
// Lajes de Voronoi achatadas. O segundo vizinho determina a junta e o bisel iluminado.
const centros=new Map();
for(let j=-2;j<52;j++)for(let i=-2;i<40;i++)centros.set(i+','+j,[i*24+sorte(20),j*12+sorte(9),sorte(1)]);
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const tile=camadaChao(x,y);
  if(tile>=76&&tile<=79 || x<10+ondula(x,y)*2 || y>488+ondula(x,y)*3)continue;
  const faixa=caminho(x,y);
  let cor=ondula(x*.7,y*.8)>1?26:25;
  if(faixa<0){
    let primeiro=Infinity,segundo=Infinity,centro;
    for(let j=Math.floor(y/12)-1;j<=Math.floor(y/12)+1;j++)for(let i=Math.floor(x/24)-1;i<=Math.floor(x/24)+1;i++){
      const p=centros.get(i+','+j), d=(x-p[0])**2+3*(y-p[1])**2;
      if(d<primeiro){segundo=primeiro;primeiro=d;centro=p;}else segundo=Math.min(segundo,d);
    }
    const junta=Math.sqrt(segundo)-Math.sqrt(primeiro), luz=y<centro[1]||x<centro[0]-4;
    cor=junta<1.3?16:junta<3?(luz?7:21):centro[2]<.36?6:centro[2]<.75?22:54;
    if(faixa>-6&&junta<4)cor=26;
  }
  ponto(chao,x,y,cor);
}
function camadaChao(x,y){return camada('chao').data[(Math.floor(y/32)*mapa.width)+Math.floor((caixa.x+x)/32)];}
for(let i=0;i<9500;i++){
  const x=sorte(w),y=sorte(h);
  if(!chao[(Math.floor(y)*w+Math.floor(x))*4+3]||caminho(x,y)<-2)continue;
  for(let j=0;j<2+sorte(5);j++){
    const dx=sorte(9),alt=1+Math.floor(sorte(5));
    linha(chao,x+dx,y+Math.sin(dx),dx/4-1,-alt,26);
    linha(chao,x+dx,y,dx/3-2,-alt+1,sorte(1)<.09?28:27);
  }
}
async function salvar(){
  for(const [nome,buf] of [['chao',chao],['frente',frente],['copas',copas]])
    await sharp(buf,{raw:{width:w,height:h,channels:4}}).png({palette:true,dither:0}).toFile(arte+'praca-'+nome+'.png');
  writeFileSync('public/assets/maps/praca-ambiente.json',JSON.stringify({caixa,luzes})+'\n');
}
const luzes=[];
// Ombreiras, troncos e mastro projetam sombras quebradas para sudeste.
function sombra(x,y,r){
  forma(chao,x,y,[[-r,-3],[r,-3],[r+12,3],[r+8,6],[2,8],[-r+6,4]],21);
  forma(chao,x,y,[[-r,-2],[r,0],[r+4,3],[4,4],[-r,1]],16);
}
for(const [x,y] of [[208,288],[368,288],[592,320]])sombra(x,y,44);
for(const [x,y] of [[64,222],[448,222],[672,255],[32,319],[736,351],[305,277]])sombra(x,y,11);
function cristal(x,y,h){
  sombra(x,y,5);
  forma(frente,x,y,[[-5,-5],[-2,-h],[2,-h-4],[5,-8],[2,0]],48);
  forma(frente,x,y,[[-4,-6],[-2,-h],[1,-h-2],[0,-5]],50);
  linha(frente,x-2,y-h+1,2,-3,51);
}
for(const [x,y,h] of [[311,285,14],[319,286,7],[416,292,16],[423,293,8]])cristal(x,y,h);
for(let i=0;i<19;i++){
  const x=153+sorte(108),y=293+sorte(18);
  let xx=x,yy=y;
  for(let j=0;j<4;j++){
    const dx=2+Math.floor(sorte(6)),dy=Math.floor(sorte(5))-2;
    linha(chao,xx,yy,dx,dy,35);linha(chao,xx,yy+1,dx-1,dy,j===1?38:36);
    xx+=dx; yy+=dy;
  }
}
for(let i=0;i<55;i++){
  const a=i*Math.PI/44;
  ponto(chao,368+11*Math.cos(a),306+6*Math.sin(a),49);
  ponto(chao,371+8*Math.cos(a),305+6*Math.sin(a),49);
}
for(const [x,y] of [[541,317],[552,321],[642,318],[635,314]]){
  linha(frente,x,y,0,-5,44);
  forma(frente,x,y,[[-5,-4],[-3,-8],[1,-9],[4,-6],[5,-4]],27);
  linha(frente,x-3,y-7,3,-1,34);
}
for(let i=0;i<24;i++){
  const x=537+sorte(109),y=325+sorte(17);
  linha(chao,x,y,5,-2,27);linha(chao,x+4,y-2,4,1,26);
}
// Reúso dos seis quadrantes do pinheiro de Adriel em planos atmosféricos.
function pinheiro(x,pé,escala,fundo){
  for(let dy=0;dy<96*escala;dy++)for(let dx=0;dx<64*escala;dx++){
    const u=Math.floor(dx/escala),v=Math.floor(dy/escala);
    const id=144-74+(v>>5)*2+(u>>5);
    const i=((Math.floor(id/16)*32+(v%32))*512+(id%16)*32+(u%32))*4;
    if(atlas[i+3]<128)continue;
    const valor=(atlas[i]+atlas[i+1]*2+atlas[i+2])/4;
    const rampa=fundo?[52,5,6,53,54]:[16,5,6,54,7];
    ponto(chao,x+dx,pé-96*escala+dy,rampa[Math.min(4,Math.floor(valor/40))]);
  }
}
for(let y=0;y<128;y++)for(let x=0;x<w;x++)ponto(chao,x,y,y<65?52:53);
for(let x=-20;x<w;x+=16+sorte(14))pinheiro(x,75+sorte(22),.55+sorte(.28),true);
for(let x=-24;x<w;x+=23+sorte(19))pinheiro(x,124+sorte(12),.8+sorte(.42),false);
// Muralha baixa com coroamento interrompido, líquen e juntas desencontradas.
for(let j=0;j<3;j++)for(let x=-12*j;x<w;){
  const largura=13+Math.floor(sorte(18)),y=132-j*5;
  if(j!==2||sorte(1)>.18){
    forma(copas,x,y,[[1,-4],[largura-2,-5],[largura,0],[largura-2,2],[0,1]],j%2?6:22);
    linha(copas,x+2,y-4,largura-5,0,sorte(1)<.25?27:7);
  }
  x+=largura;
}
function lapide(x,y){
  sombra(x,y,7);
  forma(frente,x,y,[[-7,0],[-5,-17],[0,-22],[7,-19],[9,-16],[6,1]],21);
  forma(frente,x,y,[[-6,-1],[-4,-16],[1,-20],[6,-18],[4,-1]],7);
  linha(frente,x,y-15,0,8,6);linha(frente,x-3,y-12,6,0,6);
  linha(frente,x-6,y-1,10,-1,27);
}
lapide(540,282); lapide(643,299);
sombra(145,277,7);
forma(frente,145,277,[[-6,0],[-3,-4],[-2,-12],[-8,-16],[-9,-20],[9,-20],[7,-15],[2,-12],[3,-4],[7,0]],21);
linha(frente,137,257,15,0,7);
forma(frente,145,257,[[-6,0],[-4,-8],[-1,-6],[2,-15],[3,-6],[6,-8],[5,0]],38);
forma(frente,145,257,[[-3,0],[0,-7],[2,-3],[3,0]],39);
for(const [x,y] of [[145,277],[540,282],[643,299],[320,132]]){
  if(!camada('objetos').data[(Math.floor(y/32))*mapa.width+Math.floor((caixa.x+x)/32)])throw Error('Adereço sem colisão');
}
const origem=camada('spawns').objects[0];
const indice=o=>Math.floor(o.y/32)*mapa.width+Math.floor(o.x/32);
const fila=[indice(origem)],visitados=new Set(fila);
for(let i=0;i<fila.length;i++)for(const passo of [-1,1,-mapa.width,mapa.width]){
  const p=fila[i]+passo;
  if(p>=0&&p<mapa.width*mapa.height&&!visitados.has(p)&&!camada('objetos').data[p]){
    visitados.add(p);fila.push(p);
  }
}
for(const p of [...camada('portais').objects.filter(o=>o.name.startsWith('praca-')).map(indice),12*mapa.width+50])
  if(!visitados.has(p))throw Error('Entrada bloqueada');
luzes.push({x:145,y:253,cor:0xffad57},{x:416,y:274,cor:0xd8c7ff},{x:541,y:310,cor:0x91d5c1},{x:195,y:300,cor:0xeb6940});
await salvar();
// Miniatura da mesma composição; preserve os pixels da vila fora do recorte.
const miniPath=arte+'cidade-mini.png';
const mini=await sharp(miniPath).ensureAlpha().raw().toBuffer({resolveWithObject:true});
const recorte={left:caixa.x,top:caixa.y,width:w,height:h};
const vila=await sharp(arte+'vila-chao.png').extract(recorte).ensureAlpha().raw().toBuffer();
const sobre=(dest,src,i)=>{if(src[i+3])src.copy(dest,i,i,i+4);};
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*4;
  sobre(vila,chao,i);sobre(vila,frente,i);
  const gid=camada('vila').data[Math.floor(y/32)*mapa.width+Math.floor((caixa.x+x)/32)];
  if(gid){
    const id=gid-74;
    const k=((Math.floor(id/16)*32+y%32)*512+id%16*32+x%32)*4;
    if(atlas[k+3]>127)atlas.copy(vila,i,k,k+4);
  }
}
for(const nome of ['frente','copas']){
  const detalhe=await sharp(arte+'vila-'+nome+'.png').extract(recorte).ensureAlpha().raw().toBuffer();
  for(let i=0;i<vila.length;i+=4)sobre(vila,detalhe,i);
}
for(let i=0;i<vila.length;i+=4)sobre(vila,copas,i);
const esquerda=Math.round(caixa.x*mini.info.width/(mapa.width*32));
const largura=mini.info.width-esquerda, altura=Math.round(h*mini.info.height/(mapa.height*32));
const pixels=await sharp(vila,{raw:{width:w,height:h,channels:4}}).resize(largura,altura,{fit:'fill'}).raw().toBuffer();
for(let y=0;y<altura;y++)pixels.copy(mini.data,(y*mini.info.width+esquerda)*4,y*largura*4,(y+1)*largura*4);
await sharp(mini.data,{raw:mini.info}).png().toFile(miniPath);
