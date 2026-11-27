// Bundled Fluent assets; normalize visible bounds, not transparent PNG dimensions.
const emojiBounds=new WeakMap();
function visibleEmojiBounds(img){
 if(emojiBounds.has(img))return emojiBounds.get(img);
 const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;
 const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);
 const pixels=g.getImageData(0,0,c.width,c.height).data;
 let left=c.width,top=c.height,right=0,bottom=0;
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(pixels[(y*c.width+x)*4+3]>24){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)}
 const bounds={x:left,y:top,w:right-left+1,h:bottom-top+1};emojiBounds.set(img,bounds);return bounds;
}
function drawCardStudy(w,h,dpr){
 const card=canvas.closest('.card');
 const motionOff=card.dataset.motion==='still'||matchMedia('(prefers-reduced-motion: reduce)').matches;
 const phase=motionOff?0:t*Math.PI/8;
 const motionState=motionOff||paused?'paused':'running';if(card.dataset.motionState!==motionState)card.dataset.motionState=motionState;
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);ctx.filter='none';
 drawMosaicBackdrop(w,h,card,phase);
 if(card.dataset.empty==='true'){
  const question=getEmojiImage('fluent-white_question_mark_3d');
  if(question?.complete&&question.naturalWidth){
   const qb=visibleEmojiBounds(question),side=128;
   if(!question._emptyMosaic){
    const sample=document.createElement('canvas');sample.width=sample.height=side;
    const g=sample.getContext('2d',{willReadFrequently:true});
    const ratio=Math.min((side-4)/qb.w,(side-4)/qb.h);
    g.drawImage(question,qb.x,qb.y,qb.w,qb.h,(side-qb.w*ratio)/2,(side-qb.h*ratio)/2,qb.w*ratio,qb.h*ratio);
    question._emptyMosaic=g.getImageData(0,0,side,side).data;
   }
   const pixels=question._emptyMosaic,step=h*.80/side;
   ctx.save();ctx.translate(w*.5,h*.56);ctx.rotate(-.30);
   // Preserve the emoji's shading; transparent cell gaps expose the card.
   for(let y=0;y<side;y++)for(let x=0;x<side;x++){
    const i=(y*side+x)*4,alpha=pixels[i+3]/255;if(alpha<.1)continue;
    const lum=(pixels[i]*.2126+pixels[i+1]*.7152+pixels[i+2]*.0722)/255;
    // Tonal coverage follows the original 3D shading, rather than a flat grid.
    const tone=Math.max(0,Math.min(1,(lum-.58)/.38));
    const shade=1-tone;
    const gray=Math.round(120+Math.pow(tone,.9)*102);
    const coverage=.87+.07*shade;
    const cell=step*coverage;
    ctx.fillStyle=`rgba(${gray},${gray},${gray},${alpha*(.72+.28*shade)})`;
    ctx.fillRect((x-side/2)*step+(step-cell)/2,(y-side/2)*step+(step-cell)/2,cell,cell);

   }
   ctx.restore();
  }
  return;
 }

 let resolvedMotif=shape;try{resolvedMotif=JSON.parse(card.dataset.compositionPlan||'{}').motif||shape}catch(_){}
 const img=getEmojiImage(resolvedMotif)||getEmojiImage("book");if(!img.complete||!img.naturalWidth)return;
 ctx.filter='none';
 const b=visibleEmojiBounds(img);
 // Equal visible bounding-box area, with caps for narrow/wide objects.
 const scale=Math.min(h*.63/Math.sqrt(b.w*b.h),h*.73/b.h,h*.81/b.w);
 const dw=b.w*scale,dh=b.h*scale;
 ctx.save();ctx.translate(w*.50,h*.58);
 const n=Number(card.dataset.variation||0),mode=card.dataset.motion||'sway';
 const moving=!matchMedia('(prefers-reduced-motion: reduce)').matches;
 const wave=moving&&!motionOff?Math.sin(phase+n*.7):0;
 // Object placement remains fixed; only semantic internal gestures receive wave.
 const theme=card.dataset.resolvedPalette||'rose';
 if(theme.startsWith('dark')){
  drawPixelComposition(ctx,{card,motif:resolvedMotif,img,h,b,dw,dh});ctx.restore();return;
 }
 ctx.rotate(compositionTilt(card));
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.filter='none';
 if(typeof drawCardComposition==='function'&&drawCardComposition(ctx,{motif:resolvedMotif,card,h,wave:['rose','peach','lavender'].includes(theme)&&!motionOff?(1-Math.cos(t*Math.PI/2))*.5:0})){ctx.restore();return}
 ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.shadowOffsetY=0;
 ctx.drawImage(img,b.x,b.y,b.w,b.h,-dw/2,-dh/2,dw,dh);ctx.restore();
}

function compositionTilt(card){
 let kind='single';try{kind=JSON.parse(card.dataset.compositionPlan||'{}').kind||kind}catch(_){}
 const degrees={single:-12,'still-life':-10,polaroid:-9,letter:-11,'floating-accent':-9,'plated-food':-8};
 return (degrees[kind]||-10)*Math.PI/180;
}

// Pixelize the whole composed object so frames, plates and emoji share one material.
const pixelCompositionCache=new Map();
function drawPixelComposition(target,{card,motif,img,h,b,dw,dh,wave=0}){
 const plan=card.dataset.compositionPlan||'',theme=card.dataset.resolvedPalette;
 const stopped=card.dataset.motion==='still'||matchMedia('(prefers-reduced-motion: reduce)').matches;
 const pulse=stopped?0:Math.round((1-Math.cos(t*Math.PI/2))*.5*24)/24;
 const sourceCard={dataset:{...card.dataset,resolvedPalette:'rose'}};
 const key=[plan,motif,h,theme,card.dataset.composition,pulse].join('|');
 let tile=pixelCompositionCache.get(key);
 if(!tile){
  const size=h*1.25,source=document.createElement('canvas');source.width=source.height=Math.ceil(size*2);
  const g=source.getContext('2d');g.scale(2,2);g.translate(size/2,size/2);g.rotate(compositionTilt(card));
  if(!drawCardComposition(g,{motif,card:sourceCard,h,wave:pulse}))g.drawImage(img,b.x,b.y,b.w,b.h,-dw/2,-dh/2,dw,dh);
  // Match comparison 02: a 256px source sampled at 2.8 * .58px,
  // not a resized 192px bitmap. Keep its subpixel placement and coverage.
  const resolution=256;
  const sampleCanvas=document.createElement('canvas');sampleCanvas.width=sampleCanvas.height=resolution;
  const p=sampleCanvas.getContext('2d');p.drawImage(source,0,0,resolution,resolution);
  const pixels=p.getImageData(0,0,resolution,resolution).data;
  tile=document.createElement('canvas');tile.width=tile.height=720;
  const ink=tile.getContext('2d');
  const matrix=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
  const smoothstep=(a,b,v)=>{v=Math.max(0,Math.min(1,(v-a)/(b-a)));return v*v*(3-2*v)};
  const grain=256*1.35/size,unit=720/256,dot=grain*.84*unit;
  tile._dots=[];
  for(let y=0,j=0;y<256;y+=grain,j++)for(let x=0,i=0;x<256;x+=grain,i++){
   const k=(Math.min(255,Math.round(y))*256+Math.min(255,Math.round(x)))*4;
   const alpha=pixels[k+3]/255;if(alpha<.12)continue;
   const lum=(pixels[k]*.2126+pixels[k+1]*.7152+pixels[k+2]*.0722)/255;
   const tone=smoothstep(.17,.91,(lum-.5)*1.05+.5);
   const fade=1-.78*smoothstep(.78,1.32,x/256*.65+y/256*.75);
   if(tone*fade<(matrix[j%4][i%4]+.5)/16)continue;
   tile._dots.push([x/256,y/256,alpha*.92]);
   ink.fillStyle=`rgba(233,231,237,${alpha*.92})`;
   ink.fillRect(x*unit-dot/2,y*unit-dot/2,dot,dot);
  }
  let assets=[];try{assets=JSON.parse(plan).assets||[]}catch(_){}
  if(assets.every(k=>{const a=getEmojiImage(k);return a&&a.complete&&a.naturalWidth})){if(pixelCompositionCache.size>60)pixelCompositionCache.clear();pixelCompositionCache.set(key,tile)}
 }
 target.save();
 // No extra light sweep: it changed the tone of the selected comparison.
 for(const [x,y,a] of tile._dots){target.fillStyle=`rgba(233,231,237,${a})`;target.fillRect((x-.5)*h*1.25,(y-.5)*h*1.25,1.35*.84,1.35*.84)}
 target.restore();
}

function formatCardPoem(text){const value=String(text).trim();if(value.includes('\n'))return value;const parts=value.split('，');if(parts.length===3&&parts[1].length<=3&&parts[0].length<=12)return parts[0]+'，\n'+parts.slice(1).join('，');return parts.length===2&&parts.every(p=>p.length<=20)?parts.join('，\n'):value}
function fitCardPoem(){
 const card=document.querySelector('.card'),poem=card?.querySelector('.poem'),foot=card?.querySelector('.foot');
 if(!poem||!foot||!card.clientWidth)return;
 const base=card.clientWidth*.071,limit=card.clientWidth*.043;
 poem.style.fontSize=base+'px';
 for(let size=base;size>=limit;size-=.5){
  poem.style.fontSize=size+'px';
  const r=document.createRange();r.selectNodeContents(poem);
  if(r.getBoundingClientRect().bottom<=foot.getBoundingClientRect().top-10)break;
 }
}
new ResizeObserver(()=>fitCardPoem()).observe(document.querySelector('.card'));


// Resolve a small, local composition plan whenever the content changes.
function setCardCompositionContext(input={}){
 const card=canvas.closest('.card');card._compositionInput=input;syncCardComposition(shape);
}
function syncCardComposition(motif){
 const card=canvas.closest('.card');
 if(typeof resolveCardComposition==='function')card.dataset.compositionPlan=JSON.stringify(resolveCardComposition({...card._compositionInput,motif}));
}

// Translucent pearl mosaic: the texture stays fixed, light placement varies by content.
const backdropCache=new Map();
const pearlPalettes={
 darkviolet:[[30,25,41],[67,46,81],[51,46,77],[76,59,69]],
 darkteal:[[20,31,35],[38,69,75],[41,59,74],[65,69,63]],
 sage:[[239,245,239],[207,225,213],[216,232,229],[249,246,228]],
 blue:[[231,241,250],[186,212,239],[200,218,242],[245,245,235]],
 paper:[[247,241,228],[226,214,194],[229,222,209],[255,247,227]],
 dark:[[23,29,41],[44,55,79],[41,65,88],[66,61,78]],
 rose:[[253,232,239],[248,203,224],[221,210,247],[255,236,210]],
 peach:[[255,239,229],[252,213,223],[232,218,248],[255,229,192]],
 lavender:[[245,238,255],[233,207,244],[208,222,253],[255,234,222]],
 mint:[[240,246,255],[220,227,253],[237,214,249],[255,238,215]]
};
function drawMosaicBackdrop(w,h,card,phase){
 const input=card._compositionInput||{};
 let plan={};try{plan=JSON.parse(card.dataset.compositionPlan||'{}')}catch(_){}
 const identity=String(input.date||'')+'|'+String(input.text||plan.motif||shape);
 let contentSeed=2166136261;for(const c of identity){contentSeed^=c.charCodeAt(0);contentSeed=Math.imul(contentSeed,16777619)}
 contentSeed=contentSeed>>>0;
 const variant=Number(card.dataset.variation||0),paper=card.dataset.finish==='paper';
 const backgrounds=['cross','arc','slit','halo'];
 const background=backgrounds.includes(input.visual?.background)?input.visual.background:backgrounds[contentSeed%4];
 const context=[input.text,input.source,input.keywords].flat().filter(Boolean).join(' ');
 const requestedPalette=input.visual?.palette;
 const autoPalette=pearlPalettes[requestedPalette]?requestedPalette:
  /生日|烛光|庆祝|咖啡|晚饭|洗碗|birthday|coffee|dinner/i.test(context)?'peach':
  /信封|写信|邮件|月光|月亮|夜晚|水母|letter|moon|night/i.test(context)?'lavender':'rose';
 const palette=card.dataset.empty==='true'?'rose':card.dataset.palette&&card.dataset.palette!=='auto'?card.dataset.palette:autoPalette;
 const colors=pearlPalettes[palette]||pearlPalettes.rose;
 const dark=palette.startsWith('dark');
 if(card.dataset.resolvedPalette!==palette)card.dataset.resolvedPalette=palette;
 const key=[w,h,palette,variant,paper,contentSeed,background].join(':');let layers=backdropCache.get(key);
 if(!layers){
  const fract=v=>v-Math.floor(v),hash=(x,y)=>fract(Math.sin(x*127.1+y*311.7+variant*31.7+(contentSeed%997))*43758.5453);
  const noise=(x,y)=>{
   const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);
   return (hash(ix,iy)*(1-sx)+hash(ix+1,iy)*sx)*(1-sy)+(hash(ix,iy+1)*(1-sx)+hash(ix+1,iy+1)*sx)*sy;
  };
  layers=[0,1].map(frame=>{
   const layer=document.createElement('canvas');layer.width=Math.ceil(w*2);layer.height=Math.ceil(h*2);const g=layer.getContext('2d');g.scale(2,2);
   const gauss=(u,v,cx,cy,sx,sy)=>Math.exp(-((u-cx)**2/sx+(v-cy)**2/sy));
   const offset=(hash(3,7)-.5)*.22,drift=frame*.028;
   // Choose a quiet side for light, then arrange haze around it as one composition.
   const lightSide=hash(17,3)>.5?1:0;
   const lightX=lightSide?.74+hash(8,2)*.10:.16+hash(8,2)*.12;
   const lightY=.22+hash(1,9)*.38;
   const cloudX=.22+hash(4,11)*.48,cloudY=.18+hash(9,4)*.46;
   const warmX=hash(6,14)*.25,warmY=hash(2,13)*.25;
   const clearX=.46+(hash(18,5)-.5)*.10,clearY=.52+hash(11,6)*.22;
   const colorAt=(u,v)=>{
    let c=[...colors[0]];const blend=(tone,a)=>{c=c.map((n,k)=>n*(1-a)+tone[k]*a)};
    blend(colors[3],gauss(u,v,warmX,warmY,.11,.30)*.65);
    blend(colors[2],gauss(u,v,cloudX+drift,cloudY,.11,.32)*.72);
    blend(colors[1],gauss(u,v,.88-offset,.15+hash(12,2)*.35+drift,.15,.30)*.78);
    // A broad, luminous opening around the subject keeps the field translucent.
    blend(dark?[65,79,101]:[255,249,244],gauss(u,v,clearX,clearY,.032,.17)*.54);
    blend(dark?[30,39,54]:[255,246,233],gauss(u,v,.60,.98,.20,.09)*.48);
    if(paper)blend([254,244,237],.15);
    return c;
   };
   const field=document.createElement('canvas');field.width=80;field.height=40;
   const f=field.getContext('2d'),data=f.createImageData(80,40);
   for(let y=0;y<40;y++)for(let x=0;x<80;x++){
    const c=colorAt(x/79,y/39),i=(y*80+x)*4;data.data[i]=c[0];data.data[i+1]=c[1];data.data[i+2]=c[2];data.data[i+3]=255;
   }
   f.putImageData(data,0,0);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(field,0,0,w,h);
   const step=w/44;
   for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step){
    const u=(x+step/2)/w,v=(y+step/2)/h,cloud=noise(u*4.1,v*2.6),detail=noise(u*12+2,v*6+4);
    const mask=Math.pow(Math.max(0,Math.sin(Math.PI*u)),.45)*Math.pow(Math.max(0,1-v),.5);
    const density=Math.min(.78,Math.max(0,(cloud-.14)*1.5)*mask)*(paper?.72:1);
    if(density<.06)continue;
    const c=colorAt(u,v).map(n=>Math.round(Math.min(255,n+(detail-.40)*20)));
    const gap=.4+(1-density)*.3;
    g.fillStyle=`rgba(${c.join(',')},${density})`;g.fillRect(x,y,step-gap,step-gap);
    g.fillStyle=`rgba(255,255,255,${density*(dark?.10:.34)})`;g.fillRect(x,y,step-gap,.65);g.fillRect(x,y,.55,step-gap);
    if(detail>.6){g.fillStyle=`rgba(${colors[2].join(',')},${density*.15})`;g.fillRect(x+step-.6,y,.4,step-gap)}
   }
   // Light emerges inside the mosaic cells, with broken, feathered arms.
   const cx=w*lightX,cy=h*lightY;
   const bloom=g.createRadialGradient(cx,cy,0,cx,cy,w*.13);
   bloom.addColorStop(0,dark?'#aac9ff12':'#fffdf630');bloom.addColorStop(.4,dark?'#aac9ff08':'#fffdf610');bloom.addColorStop(1,'#fffdf600');
   g.fillStyle=bloom;g.fillRect(0,0,w,h);
   for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step){
    const dx=(x+step/2-cx)/w+(noise(x/w*5,y/h*3)-.5)*.055,dy=(y+step/2-cy)/h+(noise(x/w*4+9,y/h*4)-.5)*.10;
    const horizontal=Math.exp(-(dx*dx/.009+dy*dy/.0018));
    const vertical=Math.exp(-(dx*dx/.00030+dy*dy/.055));
    const broken=.30+.70*noise(x/step*.65+2,y/step*.65+5);
    let field=Math.exp(-(dx*dx/.016+dy*dy/.025))*(.25+.75*noise(dx*12+7,dy*9+4));
    if(background==='arc'){
     const radius=Math.sqrt(((dx+.02)*1.0)**2+((dy+.06)*.44)**2);
     field=Math.exp(-((radius-.15)**2)/.00055)*Math.exp(-(dx*dx+dy*dy*.12)/.055);
    }else if(background==='slit'){
     const axis=dx*.75+dy*.32;
     field=Math.exp(-(axis*axis)/.00065)*Math.exp(-(dx*dx+dy*dy*.14)/.045);
    }else if(background==='halo'){
     field=Math.exp(-(dx*dx/.008+dy*dy/.045))*.65;
    }
    const strength=field*broken*(.35+.65*noise(x/w*7+3,y/h*5+9));
    if(strength<.045)continue;
    g.fillStyle=`rgba(255,255,252,${strength*(dark?.12:.38)})`;
    g.fillRect(x+.3,y+.3,step-.8,step-.8);
   }
   const fade=g.createLinearGradient(0,0,0,h);fade.addColorStop(0,'#000');fade.addColorStop(.65,'#000');fade.addColorStop(1,'#0000');
   g.globalCompositeOperation='destination-in';g.fillStyle=fade;g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over';
   return layer;
  });
  if(backdropCache.size>18)backdropCache.clear();backdropCache.set(key,layers);
 }
 ctx.save();ctx.drawImage(layers[0],0,0,w,h);ctx.globalAlpha=(1+Math.sin(phase*.75))*.5;ctx.drawImage(layers[1],0,0,w,h);
 // Slow, local brightness variation inside the mosaic, independent from icon float.
 const step=w/44;
 for(let y=0;y<h;y+=step*2)for(let x=0;x<w;x+=step*2){
  const u=x/w,v=y/h,cluster=Math.max(0,Math.sin(u*8+v*4+contentSeed%13));
  const pulse=(1+Math.sin(phase*.8+u*7-v*5))*.5;
  ctx.globalAlpha=cluster*pulse*(dark?.028:.13)*(1-v);ctx.fillStyle=dark?'#b7d3ff':'#fffdf6';ctx.fillRect(x,y,step-.5,step-.5);
 }
 if(!dark&&!['blue','paper','sage'].includes(palette)){
  const lightX=w*(.5+.34*Math.sin(phase*.55)),lightY=h*(.35+.12*Math.cos(phase*.43));
  const glow=ctx.createRadialGradient(lightX,lightY,0,lightX,lightY,w*.32);
  glow.addColorStop(0,'rgba(255,252,235,.24)');glow.addColorStop(.45,'rgba(255,240,250,.10)');glow.addColorStop(1,'rgba(255,240,250,0)');
  ctx.globalAlpha=1;ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
 }
 ctx.restore();
}
