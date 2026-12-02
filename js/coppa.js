/* Winter Kebab Cup — classifiche gironi e tabellone della fase finale. */
(() => {
  'use strict';
  const C = window.HVCoppaCore;
  if (!C) return;
  const esc = C.esc;
  function standings(data, girone) {
    const teams=data.gironi[girone] || [];
    const rows=teams.map(nome=>({nome,p:0,giocate:0,v:0,n:0,s:0,gf:0,gs:0,fanta:0}));
    const map=new Map(rows.map(r=>[r.nome,r]));
    const games=(data.faseGironi||[]).filter(m=>m.girone===girone && m.giocata && C.intero(m.golCasa) && C.intero(m.golTrasferta));
    games.forEach(m=>{
      const a=map.get(m.casa),b=map.get(m.trasferta);if(!a||!b)return;
      const ga=+m.golCasa, gb=+m.golTrasferta;
      [[a,ga,gb,m.puntiCasa],[b,gb,ga,m.puntiTrasferta]].forEach(([r,f,g,pt])=>{
        r.giocate++;r.gf+=f;r.gs+=g;if(C.numero(pt)) r.fanta+=+pt;
      });
      if(ga>gb){a.p+=3;a.v++;b.s++;}else if(gb>ga){b.p+=3;b.v++;a.s++;}else{a.p++;b.p++;a.n++;b.n++;}
    });
    const primary=(a,b)=>b.p-a.p || b.fanta-a.fanta || b.gf-a.gf || ((b.gf-b.gs)-(a.gf-a.gs)) || a.gs-b.gs;
    rows.sort((a,b)=>primary(a,b)||a.nome.localeCompare(b.nome,'it'));
    // In caso di perfetta parità nei criteri principali, classifica avulsa
    // con i soli incontri tra le squadre appaiate.
    for (let i=0;i<rows.length;) {
      let j=i+1;while(j<rows.length && primary(rows[i],rows[j])===0)j++;
      if(j-i>1){
        const names=new Set(rows.slice(i,j).map(r=>r.nome));
        const h2h=new Map([...names].map(nome=>[nome,{p:0,gf:0,gs:0}]));
        games.filter(m=>names.has(m.casa)&&names.has(m.trasferta)).forEach(m=>{
          const a=h2h.get(m.casa),b=h2h.get(m.trasferta),ga=+m.golCasa,gb=+m.golTrasferta;
          a.gf+=ga;a.gs+=gb;b.gf+=gb;b.gs+=ga;
          if(ga>gb)a.p+=3;else if(gb>ga)b.p+=3;else{a.p++;b.p++;}
        });
        const subset=rows.slice(i,j).sort((a,b)=>{
          const x=h2h.get(a.nome),y=h2h.get(b.nome);
          return y.p-x.p || (y.gf-y.gs)-(x.gf-x.gs) || y.gf-x.gf || a.nome.localeCompare(b.nome,'it');
        });
        rows.splice(i,j-i,...subset);
      }
      i=j;
    }
    return rows;
  }
  function garaRiga(m,indice,t){
    const home=indice===0?t.squadra1:t.squadra2;
    const away=indice===0?t.squadra2:t.squadra1;
    const title=t.numeroGare===1?'Finale secca':indice===0?'Andata':'Ritorno';
    const score=m.giocata && C.intero(m.golCasa) && C.intero(m.golTrasferta)?`${m.golCasa} – ${m.golTrasferta}`:'Da giocare';
    return `<div class="hv-cup-ko-fixture"><span class="hv-cup-ko-game-label">${title}${m.giornataSerieA ? ' · Serie A '+m.giornataSerieA+'ª' : ''}</span><div class="hv-cup-ko-game-row"><span>${esc(home||'Da definire')} <span class="hv-cup-ko-vs">vs</span> ${esc(away||'Da definire')}</span><strong>${esc(score)}</strong></div></div>`;
  }
  function scheda(t) {
    const e=t.esito;
    const home=t.squadra1 || (t.da?.[0] ? 'Vincente '+t.da[0] : 'Da definire');
    const away=t.squadra2 || (t.da?.[1] ? 'Vincente '+t.da[1] : 'Da definire');
    const result=e.vincitrice ? `<span class="hv-cup-ko-qualified">✓ ${esc(e.vincitrice)}</span>` :
      e.necessitaSpareggio ? '<span class="hv-cup-ko-pending">Parità da risolvere</span>' :
      `<span class="hv-cup-ko-pending">${e.gareDisputate ? 'In corso' : 'Da giocare'}</span>`;
    const total=e.complete && t.numeroGare===2 ? `<div class="hv-cup-ko-total">Aggregato: ${e.gol.join(' – ')}${e.fanta?' · Punti fanta: '+e.fanta.join(' – '):''}</div>` : '';
    return `<article class="hv-cup-ko-card"><div class="hv-cup-ko-top"><span class="hv-cup-ko-code">${esc(t.id)}</span>${result}</div>`+
      `<div class="hv-cup-ko-teams-label">${esc(home)} <span>—</span> ${esc(away)}</div>`+
      t.gare.map((m,i)=>garaRiga(m,i,t)).join('')+total+
      (e.vincitrice && e.criterio!=='Risultato complessivo'?`<small class="hv-cup-muted">Qualificazione: ${esc(e.criterio)}</small>`:'')+'</article>';
  }
  function faseFinale(data) {
    const r=C.risolviFase(data);
    if (!r.perFase.quarti.length) return '<p class="hv-cup-muted">Il tabellone non è ancora stato configurato.</p>';
    return `<div class="hv-cup-ko-structure">${C.coppie.map(([key,title])=>
      `<section class="hv-cup-ko-round"><h4>${esc(title)}</h4><div class="hv-cup-ko-round-grid">${r.perFase[key].map(scheda).join('')}</div></section>`).join('')}`+
      (r.campione?`<div class="hv-cup-ko-champion">🏆 Vincitrice Winter Kebab Cup: <strong>${esc(r.campione)}</strong></div>`:'')+'</div>';
  }
  window.HVCoppa={standings,esc,risolviFase:C.risolviFase};
  async function init(){
    const wrap=document.getElementById('coppa-wrap');if(!wrap)return;
    try{
      const response=await fetch('data/coppa.json',{cache:'no-store'});
      if(!response.ok)throw Error('File della Coppa non disponibile');
      const data=await response.json();const groups=Object.keys(data.gironi||{});
      const completeGroups=(data.faseGironi||[]).filter(m=>m.giocata).length === (data.faseGironi||[]).length;
      const knockout=faseFinale(data);
      const render=(group)=>{
        const rows=standings(data,group), matches=(data.faseGironi||[]).filter(m=>m.girone===group);
        wrap.innerHTML='<div class="hv-cup-tabs" role="group" aria-label="Seleziona girone">'+groups.map(g=>`<button type="button" data-cup-group="${esc(g)}" aria-pressed="${g===group}">Girone ${esc(g)}</button>`).join('')+'</div>'+
          `<div class="hv-cup-muted">Girone ${esc(group)} · ${rows.reduce((n,r)=>n+r.giocate,0)/2} incontri disputati${completeGroups?' · Fase a gironi conclusa':''}</div>`+
          '<table class="hv-cup-table"><thead><tr><th>#</th><th>Squadra</th><th>Pt</th><th>G</th><th>GF</th><th>GS</th></tr></thead><tbody>'+
          rows.map((s,i)=>`<tr><td>${i+1}</td><td>${esc(s.nome)}${completeGroups&&i<2?' <span class="hv-cup-qualified-tag" title="Qualificata alla fase finale">Q</span>':''}</td><td><strong>${s.p}</strong></td><td>${s.giocate}</td><td>${s.gf}</td><td>${s.gs}</td></tr>`).join('')+'</tbody></table>'+
          '<details class="hv-cup-card"><summary>Calendario e risultati del girone</summary>'+matches.map(m=>`<div class="hv-cup-row"><span><small>${m.giornata}ª · Serie A ${m.giornataSerieA}ª</small> ${esc(m.casa)} – ${esc(m.trasferta)}</span><strong>${m.giocata?esc(m.golCasa)+' – '+esc(m.golTrasferta):'Da giocare'}</strong></div>`).join('')+'</details>'+
          `<details class="hv-cup-card hv-cup-knockout" open><summary>🏆 Fase finale — quarti, semifinali e finale</summary>${knockout}</details>`;
        wrap.querySelectorAll('[data-cup-group]').forEach(btn=>btn.addEventListener('click',()=>render(btn.dataset.cupGroup)));
      };
      if(groups.length)render(groups[0]);else wrap.textContent='Gironi non ancora configurati.';
    } catch(e){wrap.textContent='Classifica Coppa non disponibile: '+e.message;}
  }
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',init):init();
})();
