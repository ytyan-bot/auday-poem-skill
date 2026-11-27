/* Fluent compositions: objects interact through scale, overlap and support.
 * A plan is deterministic data; rendering never invokes a model or a network API.
 */
(function (root) {
 'use strict';
 let stampGesture=0;
 function resolveCardComposition(input) {
  const data = input || {}, motif = String(data.motif || '');
  if (typeof root.planCardComposition === 'function') {
   return root.planCardComposition(data, typeof emojiCatalog !== 'undefined' ? emojiCatalog : []);
  }
  return { version: 1, kind: 'single', motif, secondary: null, assets: motif ? [motif] : [], reason: '未加载组合规划器，保留单一主体。' };
 }
 function ready(key) {
  const img = getEmojiImage(key);
  return img && img.complete && img.naturalWidth ? img : null;
 }
 function box(img, maxWidth, maxHeight) {
  const bounds = visibleEmojiBounds(img);
  const scale = Math.min(maxWidth / bounds.w, maxHeight / bounds.h);
  return { bounds, width: bounds.w * scale, height: bounds.h * scale };
 }
 function stamp(ctx, img, x, y, maxWidth, maxHeight, rotation = 0) {
  const b = box(img, maxWidth, maxHeight);
  ctx.save();ctx.translate(x, y);ctx.rotate(rotation);
  ctx.drawImage(img, b.bounds.x, b.bounds.y, b.bounds.w, b.bounds.h, -b.width / 2, -b.height / 2, b.width, b.height);
  if(typeof root.paintEmojiGesture==='function')root.paintEmojiGesture(ctx,img,b.width,b.height,stampGesture);
  ctx.restore();return b;
 }
 function shadow(ctx, h, strength = .12) {
  ctx.shadowColor = 'rgba(85,58,72,' + strength + ')';ctx.shadowBlur = h * .045;ctx.shadowOffsetY = h * .025;
 }
 function clearShadow(ctx) { ctx.shadowColor = 'transparent';ctx.shadowBlur = 0;ctx.shadowOffsetY = 0; }
 function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.fillStyle = fill;ctx.beginPath();ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);ctx.fill();
 }
 function polaroid(ctx, img, h) {
  const s = h * .65;
  shadow(ctx, h, .14);
  ctx.fillStyle = '#fffdfa';ctx.beginPath();ctx.roundRect(-s * .5, -s * .51, s, s * 1.03, h * .019);ctx.fill();clearShadow(ctx);
  const g = ctx.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2);
  g.addColorStop(0, '#e7dff2');g.addColorStop(1, '#f4e3e9');
  ctx.fillStyle = g;ctx.fillRect(-s * .44, -s * .45, s * .88, s * .76);
  stamp(ctx, img, 0, -s * .065, s * .66, s * .65);
  ctx.fillStyle = '#c9b4bf';ctx.fillRect(-s * .11, s * .41, s * .22, h * .004);
 }
 function drawCardComposition(ctx, options) {
  const { motif, card, h, wave=0 } = options || {};
  if (!h || !card || card.dataset.composition === 'plain') return false;
  let plan;
  if (card.dataset.composition === 'frame') plan = { kind: 'polaroid', motif };
  else {
   try { plan = JSON.parse(card.dataset.compositionPlan || 'null'); } catch (_) { plan = null; }
   if (!plan) plan = resolveCardComposition({ motif });
  }
  if(plan?.kind==='layer-recipe'&&root.drawLayerRecipe)return root.drawLayerRecipe(ctx,plan,h);
  // A plan can promote a contextual object into the principal subject.
  const img = ready(plan && plan.motif || motif);
  if (!img || !plan || plan.kind === 'single') return false;
  const kind = plan.kind;
  const supported = ['polaroid', 'still-life', 'letter', 'floating-accent', 'plated-food'];
  if (!supported.includes(kind)) return false;
  const needsSecondary = ['still-life', 'letter', 'floating-accent'].includes(kind);
  const accessory = needsSecondary ? plan.secondary : null;
  if (needsSecondary && !accessory) return false;
  const extra = accessory ? ready(accessory) : null;
  if (accessory && !extra) return false;
  const cute=['rose','peach','lavender'].includes(card.dataset.resolvedPalette);
  const gesture=cute?Math.max(0,wave):0;stampGesture=gesture;
  ctx.save();
  if (kind === 'polaroid') {
   polaroid(ctx, img, h);
  } else if (kind === 'still-life') {
   // Keep the principal subject whole; place the smaller object beside its lower edge.
   const bounds = visibleEmojiBounds(img);
   const scale = Math.min(h * .63 / Math.sqrt(bounds.w * bounds.h), h * .73 / bounds.h, h * .81 / bounds.w) * .86;
   shadow(ctx, h, .11);stamp(ctx, img, -h * .10, -h * .025, bounds.w * scale, bounds.h * scale, 0);
   clearShadow(ctx);shadow(ctx, h, .08);
   stamp(ctx, extra, h * .16, h * .14, h * .23, h * .23, -.14);
   if(cute&&accessory==='coffee'){
    clearShadow(ctx);ctx.save();ctx.globalAlpha=gesture*.50;ctx.strokeStyle='#ffffff';ctx.lineWidth=h*.010;
    ctx.beginPath();ctx.moveTo(h*.22,h*.03-gesture*h*.035);ctx.bezierCurveTo(h*.17,-h*.02,h*.27,-h*.04,h*.22,-h*.09);ctx.stroke();ctx.restore();
   }
  } else if (kind === 'floating-accent') {
   const behind=/moon|sun|cloud/i.test(accessory);
   if(behind){clearShadow(ctx);stamp(ctx,extra,-h*.13,-h*.15,h*.32,h*.32,-.08);shadow(ctx,h,.08);stamp(ctx,img,h*.045,h*.095,h*.64,h*.58);clearShadow(ctx);ctx.restore();return true;}
   shadow(ctx, h, .12);stamp(ctx, img, 0, h * .11, h * .67, h * .47);
   clearShadow(ctx);
   ctx.save();if((card.dataset.resolvedPalette||'').startsWith('dark'))ctx.filter='brightness(2.1) drop-shadow(0 0 2px rgba(215,224,255,.22))';
   stamp(ctx, extra, -h * .035, -h * (.25+gesture*.065), h * .24, h * .24, -.06);ctx.restore();
  } else if (kind === 'letter') {
   // A raised back flap, tucked letter, and the opaque envelope front make depth explicit.
   ctx.fillStyle = '#ded4e9';ctx.beginPath();ctx.moveTo(-h * .275, h * .02);ctx.lineTo(0, -h * .33);ctx.lineTo(h * .275, h * .02);ctx.closePath();ctx.fill();
   shadow(ctx, h, .08);stamp(ctx, extra, -h * .006, -h * (.12+Math.max(0,wave)*.09), h * .36, h * .48, .025);
   clearShadow(ctx);shadow(ctx, h, .12);stamp(ctx, img, 0, h * .12, h * .64, h * .43);
  } else if (kind === 'plated-food') {
   if(cute&&motif.includes('birthday_cake')){
    const glow=ctx.createRadialGradient(0,-h*.22,0,0,-h*.22,h*.22);glow.addColorStop(0,`rgba(255,219,134,${gesture*.35})`);glow.addColorStop(1,'#ffdb8600');ellipse(ctx,0,-h*.22,h*.22,h*.22,glow);
   }
   ellipse(ctx, 0, h * .252, h * .34, h * .055, '#80627313');
   const glaze = ctx.createLinearGradient(0, h * .18, 0, h * .30);
   glaze.addColorStop(0, '#ffffff');glaze.addColorStop(1, '#ddd5de');
   ellipse(ctx, 0, h * .23, h * .37, h * .09, glaze);
   ellipse(ctx, 0, h * .216, h * .30, h * .058, '#faf8f7');
   // Anchor the visible food bounds to the plate, even for wide or tall assets.
   const food = box(img, h * .64, h * .52);
   shadow(ctx, h, .10);stamp(ctx, img, 0, h * .222 - food.height / 2, food.width, food.height, -.025);
  }
  ctx.restore();stampGesture=0;return true;
 }
 root.resolveCardComposition = resolveCardComposition;
 root.drawCardComposition = drawCardComposition;
})(typeof window !== 'undefined' ? window : globalThis);
