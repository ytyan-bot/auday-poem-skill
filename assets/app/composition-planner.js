/* Local semantic composition planning. No dates, user records, network, or model calls.
 * Public API: window.planCardComposition(input, catalog).
 * Explicit visual metadata is supplied alongside the poem, never inferred as fact.
 */
(function (root) {
  'use strict';
  const caches = new WeakMap();
  const relationKinds = Object.freeze({
    keepsake: 'polaroid', pair: 'still-life', correspondence: 'letter',
    accompaniment: 'floating-accent', serving: 'plated-food', single: 'single'
  });
  const norm = value => String(value == null ? '' : value).normalize('NFKC').trim().toLowerCase();
  const words = value => Array.isArray(value) ? value.flatMap(words) :
    value && typeof value === 'object' ? Object.values(value).flatMap(words) :
    typeof value === 'string' ? [value] : [];

  function indexFor(catalog) {
    if (!Array.isArray(catalog)) catalog = [];
    if (caches.has(catalog)) return caches.get(catalog);
    const items = catalog.filter(item => item && typeof item.key === 'string' && item.key.trim());
    const keys = new Map(), names = new Map();
    function add(name, item, priority) {
      name = norm(name); if (!name) return;
      const previous = names.get(name);
      if (!previous || priority > previous.priority) names.set(name, { item, priority });
    }
    for (const item of items) {
      keys.set(item.key, item);
      add(item.label, item, 3);
      for (const name of words(item.cn)) add(name, item, 3);
      // Source names provide precise distinctions, e.g. Birthday cake vs Cupcake.
      const sourceName = typeof item.source === 'string' ? item.source.match(/^assets\/([^/]+)\//)?.[1] : '';
      add(sourceName, item, 4);
      for (const name of words(item.aliases)) add(name, item, 2);
    }
    const index = { items, keys, names };
    caches.set(catalog, index); return index;
  }
  function exact(value, index) {
    if (typeof value !== 'string') return null;
    return index.keys.get(value) || index.names.get(norm(value))?.item || null;
  }
  function pick(index, ...names) {
    for (const name of names) { const item = exact(name, index); if (item) return item; }
    return null;
  }
  function matchText(text, index) {
    text = norm(text); if (!text) return null;
    const direct = exact(text, index); if (direct) return direct;
    let best = null, score = -1;
    for (const [name, entry] of index.names) {
      if (name.length < 2) continue; // Single-character tags in prose overmatch.
      let hit;
      if (/^[\x00-\x7f]+$/.test(name)) {
        const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        hit = new RegExp('(?:^|[^a-z0-9])' + escaped + '(?:$|[^a-z0-9])', 'i').test(text);
      } else hit = text.includes(name);
      const current = name.length * 10 + entry.priority;
      if (hit && current > score) { best = entry.item; score = current; }
    }
    return best;
  }
  function result(kind, subject, secondary, reason) {
    if (!subject) return { version: 1, kind: 'single', motif: null, secondary: null, assets: [], reason };
    if (secondary?.key === subject.key) secondary = null;
    return {
      version: 1, kind, motif: subject.key, secondary: secondary?.key || null,
      assets: [subject.key, ...(secondary ? [secondary.key] : [])], reason
    };
  }

  function planCardComposition(input, catalog) {
    input = input && typeof input === 'object' ? input : {};
    const index = indexFor(catalog);
    const fallback = () => exact(input.motif, index) || pick(index, 'book', 'Open book', '书') || index.items[0] || null;
    const single = reason => result('single', fallback(), null, reason);
    const visual = input.visual;
    if (visual?.recipe?.layers && Array.isArray(visual.recipe.layers)) {
      const layers=visual.recipe.layers;
      const assets=[...new Set(layers.filter(l=>l.asset).map(l=>l.asset))];
      if (assets.length && assets.every(k=>exact(k,index)) && layers.length<=24) {
        return {version:2,kind:'layer-recipe',motif:assets[0],assets,recipe:visual.recipe,reason:'agent-designed layer recipe'};
      }
    }

    if (visual && typeof visual === 'object') {
      const relation = norm(visual.relation || 'single');
      const kind = relationKinds[relation];
      if (!kind) return result('single', exact(visual.subject, index) || fallback(), null, 'fallback: unsupported visual relation; kept a valid single asset');
      const subject = exact(visual.subject, index);
      if (!subject) return single('fallback: visual subject has no exact catalog match');
      if (relation === 'keepsake') {
        const photoEvidence = norm(visual.photoEvidence);
        const graduation = /graduation|毕业/.test(norm(subject.key+' '+subject.label));
        if (!graduation && !/照片|相片|合影|拍照|摄影|photo|portrait/.test(photoEvidence)) {
          return result('single', subject, null, 'fallback: a photo frame requires photo evidence');
        }
      }
      if (relation === 'single') return result('single', subject, null, 'explicit: single subject');
      const suppliedSecondary = typeof visual.secondary === 'string' && visual.secondary.trim();
      const secondary = suppliedSecondary ? exact(visual.secondary, index) : null;
      if (suppliedSecondary && !secondary) return result('single', subject, null, 'fallback: secondary has no exact catalog match');
      if (['pair', 'accompaniment'].includes(relation) && (!secondary || secondary.key === subject.key)) {
        return result('single', subject, null, 'fallback: two distinct resolved assets are required');
      }
      if (relation === 'correspondence') {
        // The letter renderer layers a real paper asset inside a real envelope.
        // Unlike generic pairs, this relationship has physical type constraints.
        const hasType = (item, names) => {
          if (!item) return false;
          const sourceName = typeof item.source === 'string' ? item.source.match(/^assets\/([^/]+)\//)?.[1] : '';
          const identifiers = sourceName ? [sourceName] : [item.label, ...words(item.cn), ...words(item.aliases)];
          return identifiers.some(value => names.includes(norm(value)));
        };
        if (!hasType(subject, ['envelope', '信封'])) {
          return result('single', subject, null, 'fallback: correspondence requires an envelope subject');
        }
        const paper = secondary || pick(index, 'Page facing up', '纸张');
        if (!hasType(paper, ['page facing up', 'page with curl', 'memo', 'scroll', '文件', '纸张', '卷边的页面', '备忘录', '卷轴'])) {
          return result('single', subject, null, 'fallback: correspondence requires an available paper-page secondary');
        }
        return result('letter', subject, paper, 'explicit: correspondence with resolved envelope and paper');
      }
      // Frames and plates may be drawn locally by the renderer.
      return result(kind, subject, secondary, 'explicit: ' + relation);
    }

    const keywordList = words(input.keywords).flatMap(value => value.split(/[、,，;；\n]+/)).map(norm).filter(Boolean);
    const text = norm([input.text, ...keywordList, ...words(input.source)].filter(Boolean).join(' '));
    const has = expression => expression.test(text);
    const motif = exact(input.motif, index);
    const choose = (...names) => pick(index, ...names);
    const graduation = has(/毕业|graduation|graduate/);
    const photograph = has(/照片|相片|相册|合影|拍照|photograph|photo\b|snapshot/);
    if (graduation) {
      const subject = choose('Graduation cap', '毕业帽', 'photo');
      if (subject) return result('polaroid', subject, null, 'inferred: graduation keepsake');
    }
    if (photograph) {
      // Use an actual mentioned subject in a photo frame, not an invented one.
      const subject = motif || choose('Camera', '相机', 'camera');
      if (subject) return result('polaroid', subject, null, 'inferred: photograph keepsake');
    }
    if (has(/邮件|信封|草稿|写信|email|envelope|letter\b/)) {
      const subject = choose('Envelope', '信封');
      const paper = choose('Page facing up', '纸张');
      if (subject && paper) return result('letter', subject, paper, 'inferred: correspondence');
      if (subject) return result('single', subject, null, 'fallback: correspondence has no paper asset');
    }

    const pet = has(/仓鼠|hamster/) ? choose('Hamster', '仓鼠') : has(/猫|\bcat\b/) ? choose('Cat face', '猫') : has(/狗|\bdog\b/) ? choose('Dog face', '狗') : null;
    const foodTerms = [
      [/生日蛋糕|birthday cake/, ['Birthday cake', '生日蛋糕']],
      [/枣糕/, []], // No exact Fluent asset; do not silently turn it into a cupcake.
      [/蛋糕|\bcake\b/, ['Shortcake', '蛋糕']],
      [/寿司|sushi/, ['Sushi', '寿司']],
      [/牛角包|可颂|croissant/, ['Croissant', '牛角面包']],
      [/面包|\bbread\b/, ['Bread', '面包']],
      [/生菜|青菜|蔬菜|lettuce|leafy green/, ['Leafy green', '绿叶蔬菜']],
      [/鱼|\bfish\b/, ['Fish', '鱼']],
      [/苹果|apple/, ['Red apple', '红苹果']],
      [/饼干|cookie/, ['Cookie', '饼干']],
      [/米饭|\brice\b/, ['Cooked rice', '米饭']]
    ];
    let food = null;
    for (const [pattern, candidates] of foodTerms) {
      if (has(pattern)) { food = candidates.length ? choose(...candidates) : null; break; }
    }
    if (pet && food) return result('still-life', pet, food, 'inferred: pet and explicitly mentioned food');
    const reading = has(/读书|看书|阅读|书本|书页|书和|书与|翻书|\bbook\b|reading/) || keywordList.includes('书');
    const book = reading ? choose('Open book', 'book', '书') : null;
    if (book && has(/咖啡|coffee/)) {
      const coffee = choose('Hot beverage', 'coffee', '咖啡');
      if (coffee) return result('still-life', book, coffee, 'inferred: reading with coffee');
    }
    if (book && has(/月亮|月光|月色|\bmoon\b/)) {
      const moon = choose('Crescent moon', 'moon', '月亮');
      if (moon) return result('floating-accent', book, moon, 'inferred: book with moonlight');
    }
    if (has(/音乐|听歌|唱歌|\bmusic\b|\bsong\b/) && (food || has(/洗碗|吃饭|做饭|晚饭|午饭|dishes|dinner|meal/))) {
      const bowl = choose('Bowl with spoon', '碗勺'), notes = choose('Musical notes', 'notes', '音乐');
      if (bowl && notes) return result('floating-accent', bowl, notes, 'inferred: meal or dishes accompanied by music');
    }
    if (food && !has(/枣糕/)) return result('plated-food', food, null, 'inferred: serving explicitly mentioned food');
    // Rainy commutes do not automatically create a new two-object story.
    const keywordSubject = keywordList.map(word => exact(word, index)).find(Boolean);
    const subject = motif || keywordSubject || matchText(input.text, index) || matchText(text, index);
    if (subject) return result('single', subject, null, 'fallback: no reliable composition relation; retained matched subject');
    return single('fallback: no reliable keyword match; used a valid catalog default');
  }
  root.planCardComposition = planCardComposition;
  if (typeof module !== 'undefined' && module.exports) module.exports = { planCardComposition };
})(typeof window !== 'undefined' ? window : globalThis);
