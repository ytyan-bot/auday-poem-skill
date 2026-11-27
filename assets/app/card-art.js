
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
let shape='jellyfish',paused=matchMedia('(prefers-reduced-motion: reduce)').matches,t=0,last=0;
const palette=['#d7dec4','#b6c7a6','#8aa58b','#e4e4c8','#688e78','#c5d3b5'];

const seed=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)};
function inside(x,y,points){let yes=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if(((a[1]>y)!=(b[1]>y))&&(x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]))yes=!yes}return yes}
function draw(){
 const dpr=Math.max(3,Math.min(devicePixelRatio||1,4)),w=canvas.clientWidth,h=canvas.clientHeight;
 if(!w||!h)return;
 if(canvas.width!==w*dpr||canvas.height!==h*dpr){canvas.width=w*dpr;canvas.height=h*dpr}
 if(document.body.dataset.study==='true'&&typeof drawCardStudy==='function'){drawCardStudy(w,h,dpr);return}
 if(document.body.dataset.theme==='pink'&&typeof drawPink==='function'){drawPink(w,h,dpr);return}
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#050505';ctx.fillRect(0,0,w,h);
 const scale=Math.min(w/530,h/250);ctx.save();ctx.translate(w/2,h*.52);ctx.scale(scale,scale);
 const flap=Math.sin(t*.65)*5;
 const bird=[
 [[-15,15],[-161,-27],[-66,-46]],
 [[-15,15],[-66,-46],[-52,-124-flap]],
 [[-15,15],[-52,-124-flap],[26,-45]],
 [[-15,15],[26,-45],[159,-72+flap]],
 [[-15,15],[159,-72+flap],[68,19]],
 [[-15,15],[68,19],[31,67]],
 [[31,67],[68,19],[104,41]],
 [[68,19],[82,-14],[104,41]],
 [[82,-14],[112,0],[90,8]],
 [[-15,15],[-119,58],[-45,56]]];
 const mountains=[
 [[-177,72],[-89,-42],[-8,72]],
 [[-89,-42],[-47,72],[-8,72]],
 [[-112,72],[13,-103],[136,72]],
 [[13,-103],[36,72],[136,72]],
 [[13,-103],[-6,-36],[39,-61]],
 [[58,72],[122,-18],[188,72]]];
 const extraColors={book:[[193,182,164],[151,163,166],[219,203,177],[156,145,159]],hamster:[[204,181,155],[168,139,117],[231,213,185],[108,91,83]],cake:[[189,145,101],[151,105,77],[218,179,129],[94,69,66]],photo:[[202,211,204],[146,170,151],[224,220,206],[112,131,128]]};
 const colors=extraColors[shape]|| (shape==='jellyfish'?[[154,183,193],[127,157,179],[180,196,205],[136,145,178]]:shape==='bird'?[[211,183,166],[181,151,147],[235,208,178],[172,150,158]]:
 shape==='boat'?[[143,184,204],[179,203,213],[112,148,179],[193,207,215]]:
 [[177,192,164],[137,166,150],[207,207,176],[150,169,165]]);
 const step=5.2;
 for(let row=-30;row<27;row++)for(let col=-40;col<41;col++){
 const x=col*step,y=row*step,r=seed(col,row);
 let facet=-1,density=0;
 if(shape==='jellyfish'){
 const phase=t*Math.PI/4;
 const pulse=Math.sin(phase);
 const cx=Math.sin(phase)*7;
 const cy=-38+Math.cos(phase)*5;
 const radius=108+pulse*6;
 const u=(x-cx)/radius;
 const v=(y-cy)/48;
 if(u*u+v*v<1&&y<cy+11+Math.cos(u*Math.PI*5)*3){
   const edge=Math.sqrt(u*u+v*v);
   const ribs=Math.abs(Math.sin(Math.atan2(v,u)*5));
   facet=edge>.82?2:ribs>.65?0:1;
   density=.64+edge*.16+ribs*.14;
 }
 if(y>=cy+10&&y<105){
   const length=(y-cy-10)/133;
   for(let strand=0;strand<8;strand++){
     const base=(strand-3.5)*16;
     const sway=Math.sin(length*5+phase+strand*.42)*(9+length*14);
     const path=cx+base*(1-length*.3)+sway;
     const width=strand===3||strand===4?5.5:2.7;
     if(Math.abs(x-path)<width&&length<.8+seed(strand,4)*.2){
       facet=strand%4;density=.75-length*.22;
     }
   }
 }
 }else if(shape==='book'){
 const phase=t*Math.PI/4;
 const yy=y-Math.sin(phase)*2;
 const xx=x;
 const pages=[
 [[-8,61],[-155,8],[-128,-64],[-3,-12]],
 [[-8,61],[-3,-12],[119,-69],[156,6]],
 [[-8,61],[156,6],[149,21],[-8,76]],
 [[-155,8],[-8,61],[-8,76],[-158,21]],
 [[-3,-12],[32,-99-Math.sin(phase)*7],[82,-73],[12,9]]
 ];
 pages.forEach((p,i)=>{if(inside(xx,yy,p)){
 facet=i;density=i===4?.82:.62;
 if(i<2){const line=(yy+(xx<0?-xx*.34:xx*.38)+70)%18;if(line<4){facet=2;density=.91}}
 }});
 const gutter=Math.abs(xx+6)<4&&yy>-8&&yy<76;
 if(gutter){facet=1;density=.92}
 }else if(shape==='hamster'){
 const phase=t*Math.PI/4, yy=y-Math.sin(phase)*2;
 const ellipse=(cx,cy,rx,ry)=>((x-cx)/rx)**2+((yy-cy)/ry)**2<1;
 if(ellipse(-46,-55,24,26)||ellipse(43,-55,24,26)){facet=1;density=.9}
 if(ellipse(-46,-55,13,17)||ellipse(43,-55,13,17)){facet=0;density=.8}
 if(ellipse(0,9,85,72)){facet=0;density=.88}
 if(ellipse(0,32,58,48)){facet=2;density=.85}
 if(ellipse(-42,4,27,24)||ellipse(40,4,27,24)){facet=2;density=.92}
 if(ellipse(-30,-16,7,8)||ellipse(28,-16,7,8)){facet=-1}
 if(ellipse(0,6,6,4)){facet=3;density=1}
 const nibble=Math.sin(phase*4)*2;
 if(ellipse(-15,41+nibble,14,10)||ellipse(17,41+nibble,14,10)){facet=1;density=.96}
 if(inside(x,yy,[[0,23+nibble],[-9,40+nibble],[0,60+nibble],[9,40+nibble]])){facet=3;density=.98}
 }else if(shape==='cake'){
 const yy=y-Math.sin(t*Math.PI/4)*2;
 if(inside(x,yy,[[-99,-29],[36,-66],[108,-25],[-26,17]])){facet=2;density=.91}
 if(inside(x,yy,[[-99,-29],[-26,17],[-26,82],[-99,33]])){facet=1;density=.9}
 if(inside(x,yy,[[-26,17],[108,-25],[108,39],[-26,82]])){facet=0;density=.9}
 if(facet>=0&&seed(Math.floor((x+5)/22),Math.floor(yy/20))>.77&&r>.42){facet=3;density=.95}
 }else if(shape==='photo'){
 const angle=Math.sin(t*Math.PI/4)*.035;
 const xx=x*Math.cos(angle)-y*Math.sin(angle), yy=x*Math.sin(angle)+y*Math.cos(angle);
 if(Math.abs(xx)<87&&yy>-91&&yy<90){facet=2;density=.95}
 if(Math.abs(xx)<72&&yy>-77&&yy<56){facet=0;density=.72}
 if(((xx+1)/20)**2+((yy+29)/24)**2<1){facet=2;density=.95}
 if(inside(xx,yy,[[-18,-8],[19,-8],[42,56],[-40,56]])){facet=1;density=.94}
 if(Math.abs(xx)<33&&yy>70&&yy<74){facet=3;density=.84}
 }else if(shape==='boat'){
 const angle=Math.atan2(y*.99,x),radius=Math.hypot(x,y*1.55);
 for(let ring=0;ring<3;ring++){
 const target=58+ring*46+Math.sin(angle*2+t*.22)*5;
 if(Math.abs(radius-target)<9&&!(angle>.3&&angle<1.02)){facet=ring;density=.75}
 }
 }else{
 const polys=shape==='bird'?bird:mountains;
 polys.forEach((p,i)=>{if(inside(x,y,p)){facet=i;density=.8}});
 }
 if(facet<0||r>density+Math.sin(x*.025+y*.03+(["jellyfish","hamster","cake","photo","book"].includes(shape)?t*Math.PI/4:t*.35))*.08)continue;
 const c=colors[facet%colors.length];
 const light=.8+seed(col+81,row-24)*.28;
 const breath=Math.sin((["jellyfish","hamster","cake","photo","book"].includes(shape)?t*Math.PI/4:t*.5)+col*.07+row*.04);
 const size=3.4+seed(col-8,row+6)*.65;
 const dx=["jellyfish","hamster","cake","photo","book"].includes(shape)?0:Math.sin(t*.38+row*.14)*1.1;
 ctx.fillStyle='rgba('+c.map(v=>Math.min(255,Math.round(v*light))).join(',')+','+(.62+r*.32+breath*.05)+')';
 ctx.fillRect(x+dx,y+Math.sin(["jellyfish","hamster","cake","photo","book"].includes(shape)?t*Math.PI/4:t*.3)*2,size,size);
 }
 ctx.restore();
}
function frame(now){if(!paused)t+=Math.min((now-last)/1000,.04);last=now;draw();requestAnimationFrame(frame)}requestAnimationFrame(frame);
const pause=document.querySelector('#pause');pause.textContent=paused?'播放动效':'暂停动效';
pause.onclick=()=>{paused=!paused;pause.textContent=paused?'播放动效':'暂停动效'};
function setShape(next){
 shape=next;
 if(typeof syncCardComposition==='function')syncCardComposition(next);
 document.querySelectorAll('[data-shape]').forEach(button=>button.classList.toggle('active',button.dataset.shape===next));
 const names={jellyfish:'水母',bird:'纸鸟',boat:'涟漪',mountain:'折山',hamster:'仓鼠',cake:'枣糕',photo:'毕业照',book:'翻页'};
 document.querySelector('#kind').textContent=(typeof emojiCatalog!=='undefined'?emojiCatalog.find(item=>item.key===next)?.label:null)||names[next]||next;
}
document.querySelectorAll('[data-shape]').forEach(button=>button.onclick=()=>setShape(button.dataset.shape));
document.querySelector('#save').onclick=()=>{draw();const a=document.createElement('a');a.download='folded-'+shape+'.png';a.href=canvas.toDataURL('image/png');a.click()};
