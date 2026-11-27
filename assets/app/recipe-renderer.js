/* Agent-authored, data-only layer recipes. Coordinates are relative to art height. */
(function(root){
 root.drawLayerRecipe=function(ctx,plan,h){
  const layers=plan.recipe?.layers;if(!Array.isArray(layers))return false;
  const assets=new Map();for(const l of layers){if(l.asset){const im=getEmojiImage(l.asset);if(!im?.complete||!im.naturalWidth)return true;assets.set(l.asset,im)}}
  ctx.save();ctx.scale(h,h);
  for(const l of layers){ctx.save();
   if(l.clip)ctx.clip(new Path2D(l.clip),l.clipRule||'nonzero');
   ctx.globalAlpha=l.opacity??1;
   if(l.transform)ctx.transform(...l.transform);
   ctx.translate(l.x||0,l.y||0);ctx.rotate((l.rotate||0)*Math.PI/180);
   if(l.shadow){ctx.shadowColor=l.shadow.color||'#5f42662b';ctx.shadowBlur=h*(l.shadow.blur||.025);ctx.shadowOffsetY=h*(l.shadow.y||.012)}
   if(l.filter)ctx.filter=l.filter;
   if(l.asset){const im=assets.get(l.asset),b=visibleEmojiBounds(im),s=Math.min((l.w||.6)/b.w,(l.h||.6)/b.h);ctx.drawImage(im,b.x,b.y,b.w,b.h,-b.w*s/2,-b.h*s/2,b.w*s,b.h*s)}
   else if(l.path){const path=new Path2D(l.path);if(l.fill){if(Array.isArray(l.fill)){const g=ctx.createLinearGradient(-.3,-.3,.3,.3);l.fill.forEach((c,i)=>g.addColorStop(i/(l.fill.length-1),c));ctx.fillStyle=g}else ctx.fillStyle=l.fill;ctx.fill(path)}if(l.stroke){ctx.strokeStyle=l.stroke;ctx.lineWidth=l.lineWidth||.012;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke(path)}}
   ctx.restore();
  }ctx.restore();return true;
 };
})(window);
