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
await salvar();
