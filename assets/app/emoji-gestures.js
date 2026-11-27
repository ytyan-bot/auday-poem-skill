/* Small, bounded gestures for recognized asset families. Unknown artwork stays still. */
(function(root){
 const familyCache=new WeakMap();
 function family(img){
  if(familyCache.has(img))return familyCache.get(img);
  const file=decodeURIComponent(img.src).split('/').pop();
  const name=/^(hamster|fluent-hamster_3d)\.png$/.test(file)?'blink':/^(book|fluent-open_book_3d)\.png$/.test(file)?'page':/birthday_cake_3d/.test(file)?'candle':null;
  familyCache.set(img,name);return name;
 }
 root.paintEmojiGesture=function(ctx,img,w,h,phase){
  const action=family(img);if(!action||phase<=0)return;
  ctx.save();ctx.shadowColor='transparent';ctx.shadowBlur=0;
  if(action==='blink'){
   const shut=Math.max(0,(phase-.965)/.035);if(!shut){ctx.restore();return}
   for(const [x,skin] of [[-.143,'#f4b57c'],[.145,'#ffca87']]){
    ctx.fillStyle=skin;ctx.beginPath();ctx.ellipse(w*x,h*.10,w*.036,h*.067,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#654a49';ctx.lineWidth=w*.024;ctx.lineCap='round';ctx.beginPath();
    ctx.moveTo(w*x,h*(.10-.038*(1-shut)));ctx.lineTo(w*x,h*(.10+.038*(1-shut)));ctx.stroke();
    if(shut>.6){ctx.beginPath();ctx.moveTo(w*(x-.022),h*.11);ctx.quadraticCurveTo(w*x,h*.125,w*(x+.022),h*.11);ctx.stroke()}
   }
  }else if(action==='page'){
   const bend=Math.sin(phase*Math.PI)*w*.29;
   if(bend>w*.012){
    ctx.fillStyle='rgba(255,255,255,.76)';ctx.strokeStyle='rgba(157,146,179,.32)';ctx.lineWidth=Math.max(.5,w*.005);
    ctx.beginPath();ctx.moveTo(0,-h*.39);ctx.bezierCurveTo(bend,-h*.46,bend,h*.25,0,h*.35);ctx.quadraticCurveTo(w*.10,h*.18,0,-h*.39);ctx.fill();ctx.stroke();
   }
  }else if(action==='candle'){
   ctx.globalAlpha=.22+.30*phase;
   for(const x of [-.21,0,.21]){
    ctx.fillStyle='#fff1b8';ctx.beginPath();ctx.ellipse(w*x,-h*.43,w*.017,h*(.025+.025*phase),-.12+phase*.24,0,Math.PI*2);ctx.fill();
   }
  }
  ctx.restore();
 };
 root.emojiGestureFamily=family;
})(globalThis);
