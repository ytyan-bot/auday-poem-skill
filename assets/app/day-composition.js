/* A day's composition is chosen once from its source; poems never re-plan it. */
function dayComposition(date,{saved,designs=[],row={},versions=[]}={}){
 if(saved?.subject)return {motif:row.motif||'book',visual:saved};
 const known=designs.find(d=>d.date?.replaceAll('–','-')===date);
 const explicit=versions.find(v=>v.date===date&&v.visual);
 const storageKey='poem.day-composition.v1:'+date;
 if(known?.visual){const plan={motif:known.motif,visual:known.visual};localStorage.setItem(storageKey,JSON.stringify(plan));return plan}
 if(explicit?.visual){const plan={motif:explicit.motif||row.motif||'book',visual:explicit.visual};localStorage.setItem(storageKey,JSON.stringify(plan));return plan}
 try{const saved=JSON.parse(localStorage.getItem(storageKey));if(saved?.visual)return saved}catch(_){}
 const motif=row.motif||versions.find(v=>v.date===date&&v.motif)?.motif||'book';
 const subjects={hamster:'Hamster',photo:'Graduation cap',jellyfish:'Jellyfish',book:'Open book',moon:'Crescent moon',train:'High-speed train',notes:'Musical notes'};
 const visual={subject:subjects[motif]||motif,relation:motif==='photo'?'keepsake':'single',background:'arc'};
 const plan={motif,visual};localStorage.setItem(storageKey,JSON.stringify(plan));return plan;
}
