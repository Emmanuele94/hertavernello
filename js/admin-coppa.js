/* Winter Kebab Cup — Admin: gironi, quarti, semifinali e finale. */
(() => {
  'use strict';
  let data = null, config = null, loaded = false;
  const C = window.HVCoppaCore;
  const el = id => document.getElementById(id);
  const esc = C.esc;
  const status = text => { const node = el('admin-coppa-status'); if (node) node.textContent = text; };
  const n = value => value == null ? '' : String(value);
  const inputsMatch = (idx, m) => {
    const input = (field, label, value, step) => `<label>${label}<input type="number" min="0" step="${step}" data-group-idx="${idx}" data-field="${field}" value="${esc(n(value))}" placeholder="—"></label>`;
    return `<div class="hv-cup-admin-match"><strong>Girone ${esc(m.girone)} · ${esc(m.casa)} – ${esc(m.trasferta)}</strong>` +
      input('golCasa', 'Gol casa', m.giocata ? m.golCasa : null, 1) +
      input('golTrasferta', 'Gol ospiti', m.giocata ? m.golTrasferta : null, 1) +
      input('puntiCasa', 'Punti casa', m.giocata ? m.puntiCasa : null, 'any') +
      input('puntiTrasferta', 'Punti ospiti', m.giocata ? m.puntiTrasferta : null, 'any') + '</div>';
  };
  function selectSquadra(tie, side, auto, squadre) {
    const value = tie['squadra' + side] || '';
    const origine = tie.da?.[side - 1];
    const disabled = Boolean(auto);
    const options = ['', ...squadre].map(team => `<option value="${esc(team)}" ${team === (disabled ? auto : value) ? 'selected' : ''}>${esc(team || (origine ? `Attendi ${origine} (automatico)` : 'Seleziona squadra'))}</option>`).join('');
    return `<label class="hv-cup-ko-label">${side === 1 ? 'Squadra 1' : 'Squadra 2'}`+
      (auto ? `<span class="hv-cup-help">Qualificata ${esc(origine)}: <strong>${esc(auto)}</strong></span>` : '')+
      `<select data-tie="${esc(tie.id)}" data-side="${side}" ${disabled ? 'disabled' : ''}>${options}</select></label>`;
  }
  function inputGara(tie, index, gara, nomeCasa, nomeTrasferta) {
    const cell = (field, label, val, step, min = 0) => `<label>${label}<input type="number" data-tie="${esc(tie.id)}" data-gara="${index}" data-field="${field}" min="${min}" step="${step}" value="${esc(n(val))}" placeholder="—"></label>`;
    const leg = tie.numeroGare === 1 ? 'Gara unica' : index === 0 ? 'Andata' : 'Ritorno';
    return `<div class="hv-cup-ko-leg"><div class="hv-cup-ko-leg-title"><strong>${leg}</strong><span>${esc(nomeCasa || 'Da definire')} <span aria-hidden="true">–</span> ${esc(nomeTrasferta || 'Da definire')}</span></div>` +
      '<div class="hv-cup-ko-fields">' + cell('giornataSerieA', 'Giornata Serie A', gara.giornataSerieA, 1, 1) +
      cell('golCasa', 'Gol casa', gara.giocata ? gara.golCasa : null, 1) +
      cell('golTrasferta', 'Gol ospiti', gara.giocata ? gara.golTrasferta : null, 1) +
      cell('puntiCasa', 'Punti casa', gara.giocata ? gara.puntiCasa : null, 'any') +
      cell('puntiTrasferta', 'Punti ospiti', gara.giocata ? gara.puntiTrasferta : null, 'any') + '</div></div>';
  }
  function matchKnockout(t, squadre) {
    const e = t.esito;
    const stato = e.vincitrice ? `✅ Qualificata: ${e.vincitrice} (${e.criterio})` : e.necessitaSpareggio ?
      '⚠️ Parità: indica la vincitrice e il criterio di spareggio' : e.gareDisputate ?
      '⏳ In attesa delle altre gare' : 'Da giocare';
    const fonte = t.da ? `<p class="hv-cup-help">Provenienza: ${t.da.map(esc).join(' / ')}. Le squadre vengono inserite automaticamente dopo la qualificazione; in alternativa puoi impostarle manualmente.</p>` : '';
    const winnerOptions = ['', t.squadra1, t.squadra2].filter((v,i,a) => i===0 || (v && a.indexOf(v)===i));
    const winners = winnerOptions.map(team => `<option value="${esc(team)}" ${team === (t.vincitriceManuale || '') ? 'selected' : ''}>${esc(team || 'Automatico / non definito')}</option>`).join('');
    const criteri = [ ['', 'Nessuno'], ['supplementari', 'Supplementari'], ['rigori', 'Rigori'], ['gol-fuori-casa', 'Gol fuori casa'], ['decisione-lega', 'Decisione della lega'] ];
    return `<article class="hv-cup-ko-admin-card"><header><h4>${esc(t.id)} · ${esc(t.squadra1 || t.da?.[0] && 'Vincente ' + t.da[0] || 'Da definire')} — ${esc(t.squadra2 || t.da?.[1] && 'Vincente ' + t.da[1] || 'Da definire')}</h4><small>${esc(stato)}</small></header>` + fonte +
      `<div class="hv-cup-ko-teams">${selectSquadra(t,1,t.automatici[0],squadre)}${selectSquadra(t,2,t.automatici[1],squadre)}</div>`+
      t.gare.map((g,i) => inputGara(t,i,g,i===1?t.squadra2:t.squadra1,i===1?t.squadra1:t.squadra2)).join('')+
      '<div class="hv-cup-ko-spareggio"><label>Vincitrice in caso di parità<select data-tie="' + esc(t.id) + '" data-winner>' + winners + '</select></label>' +
      '<label>Criterio di spareggio<select data-tie="' + esc(t.id) + '" data-tiebreak>' +
      criteri.map(([v,label])=>`<option value="${v}" ${v === (t.criterioSpareggio || '') ? 'selected' : ''}>${label}</option>`).join('') +
      '</select></label></div>' + (e.complete ? `<p class="hv-cup-help">${t.numeroGare===1?'Risultato':'Totale'}: ${e.gol.join(' – ')}${e.fanta?' · Punti fanta: '+e.fanta.join(' – '):''}</p>` : '') + '</article>';
  }
  function render() {
    const target = el('admin-coppa-editor'); if (!target || !data || !C) return;
    const avanzamento = C.risolviFase(data), squadre = C.tutteSquadre(data);
    const giocati = data.faseGironi.filter(m => m.giocata).length;
    const groups = [1,2,3,4,5,6].map(day => {
      const entries = data.faseGironi.map((m,i)=>({...m,idx:i})).filter(m=>m.giornata === day);
      return `<details ${day===6?'open':''}><summary><strong>${day}ª giornata Coppa — ${entries[0]?.giornataSerieA||''}ª Serie A</strong></summary>` +
        entries.map(m => inputsMatch(m.idx,m)).join('') + '</details>';
    }).join('');
    const stages = C.coppie.map(([key,title])=>{
      const matches = avanzamento.perFase[key];
      return `<details class="hv-cup-ko-stage" ${key==='semifinali'?'open':''}><summary><strong>${esc(title)}</strong> <span class="hv-cup-muted">${matches.filter(m=>m.esito.vincitrice).length} / ${matches.length} qualificate</span></summary>` +
        `<div class="hv-cup-ko-admin-grid">${matches.map(m=>matchKnockout(m,squadre)).join('')}</div></details>`;
    }).join('');
    target.innerHTML=`<div class="hv-cup-admin-overview"><strong>Fase a gironi: ${giocati}/${data.faseGironi.length} incontri disputati</strong><span>Quarti, semifinali e finale condividono lo stesso salvataggio: <code>data/coppa.json</code>.</span></div>`+
      '<details class="hv-cup-ko-stage"><summary><strong>Fase a gironi — calendario e risultati</strong></summary>' + groups + '</details>'+
      '<h3 class="hv-cup-ko-section-title">🏆 Fase finale</h3>' +
      '<p class="hv-cup-help">Quarti: andata e ritorno alla 14ª e 15ª di Serie A. Per semifinali e finale inserisci la giornata Serie A quando confermata. Non assegnare risultati fittizi. A parità di gol complessivi, prevale la somma dei punti fantacalcio (se presenti); per le altre parità indica esplicitamente vincitrice e criterio.</p>' + stages;
  }
  function draft() {
    const next = structuredClone(data);
    const groups = new Map();
    el('admin-coppa-editor').querySelectorAll('input[data-group-idx]').forEach(input=>{
      const idx = Number(input.dataset.groupIdx);
      if (!groups.has(idx)) groups.set(idx, {});
      groups.get(idx)[input.dataset.field] = input.value.trim();
    });
    for (const [idx,row] of groups) {
      const m = next.faseGironi[idx];
      if ((row.golCasa === '') !== (row.golTrasferta === '')) throw Error(`Inserisci entrambi i gol: ${m.casa} – ${m.trasferta}`);
      if (row.golCasa === '') { m.giocata = false; m.golCasa = m.golTrasferta = m.puntiCasa = m.puntiTrasferta = null; continue; }
      if (!C.intero(row.golCasa) || !C.intero(row.golTrasferta)) throw Error('I gol dei gironi devono essere interi non negativi.');
      if ([row.puntiCasa,row.puntiTrasferta].some(v=>v!==''&&!C.numero(v))) throw Error('Punti fantacalcio non validi nei gironi.');
      m.giocata = true; m.golCasa = +row.golCasa; m.golTrasferta = +row.golTrasferta;
      m.puntiCasa = row.puntiCasa===''?null:+row.puntiCasa;
      m.puntiTrasferta = row.puntiTrasferta===''?null:+row.puntiTrasferta;
    }
    const ties = Object.values(next.faseFinale).flat();
    const byId = new Map(ties.map(t=>[t.id,t]));
    el('admin-coppa-editor').querySelectorAll('[data-tie]').forEach(input=>{
      const t = byId.get(input.dataset.tie); if (!t || input.disabled) return;
      const value = input.value.trim();
      if (input.hasAttribute('data-side')) t['squadra'+input.dataset.side] = value || null;
      else if (input.hasAttribute('data-winner')) t.vincitriceManuale = value || null;
      else if (input.hasAttribute('data-tiebreak')) t.criterioSpareggio = value;
      else if (input.hasAttribute('data-gara')) {
        const g=t.gare[+input.dataset.gara];
        if (!g) throw Error('Gara della fase finale non trovata.');
        if (!g._form) g._form={};
        g._form[input.dataset.field]=value;
      }
    });
    const options = C.tutteSquadre(next);
    for (const t of ties) {
      for (const g of t.gare) {
        const row=g._form || {}, day=row.giornataSerieA ?? '';
        if (day !== '' && (!C.intero(day) || Number(day) < 1 || Number(day) > 38)) throw Error(`${t.id}: giornata Serie A non valida (1–38).`);
        g.giornataSerieA = day === '' ? null : +day;
        if ((row.golCasa === '') !== (row.golTrasferta === '')) throw Error(`${t.id}: inserisci entrambi i gol della stessa gara.`);
        if (row.golCasa === '') {
          g.giocata=false; g.golCasa=g.golTrasferta=g.puntiCasa=g.puntiTrasferta=null;
        } else {
          if (!C.intero(row.golCasa) || !C.intero(row.golTrasferta)) throw Error(`${t.id}: i gol devono essere interi non negativi.`);
          if ([row.puntiCasa,row.puntiTrasferta].some(v=>v!==''&&!C.numero(v))) throw Error(`${t.id}: punti fantacalcio non validi.`);
          g.giocata=true;g.golCasa=+row.golCasa;g.golTrasferta=+row.golTrasferta;
          g.puntiCasa=row.puntiCasa===''?null:+row.puntiCasa;
          g.puntiTrasferta=row.puntiTrasferta===''?null:+row.puntiTrasferta;
        }
        delete g._form;
      }
      if (t.squadra1 && !options.includes(t.squadra1) || t.squadra2 && !options.includes(t.squadra2)) throw Error(`${t.id}: squadra non riconosciuta.`);
    }
    // Se un partecipante era stato scelto manualmente prima dei quarti,
    // il verdetto ufficiale del turno precedente prevale e rimuove il vecchio override.
    let resolved = C.risolviFase(next);
    for (const r of Object.values(resolved.risolti)) {
      for (let side=1; side<=2; side++) {
        const automatico=r.automatici[side-1];
        if (automatico && byId.get(r.id)['squadra'+side] && byId.get(r.id)['squadra'+side] !== automatico) {
          if (r.gare.some(g=>g.giocata)) throw Error(`${r.id}: la qualificata è cambiata. Svuota prima i risultati di questo turno per non attribuirli alla squadra sbagliata.`);
          byId.get(r.id)['squadra'+side]=null;
        }
      }
    }
    resolved = C.risolviFase(next);
    for (const r of Object.values(resolved.risolti)) {
      if (r.squadra1 && r.squadra1 === r.squadra2) throw Error(`${r.id}: una squadra non può affrontare se stessa.`);
      if (r.esito.gareDisputate && (!r.squadra1 || !r.squadra2)) throw Error(`${r.id}: inserisci entrambe le squadre prima del risultato.`);
      if (r.vincitriceManuale && (![r.squadra1,r.squadra2].includes(r.vincitriceManuale))) throw Error(`${r.id}: vincitrice manuale non valida.`);
      if (r.vincitriceManuale && !r.criterioSpareggio) throw Error(`${r.id}: specifica il criterio dello spareggio.`);
      if (r.vincitriceManuale && (!r.esito.complete || ['Risultato complessivo','Somma punti fantacalcio'].includes(r.esito.criterio))) throw Error(`${r.id}: puoi scegliere la vincitrice manualmente solo dopo una parità non risolta automaticamente.`);
      if (!r.vincitriceManuale && r.criterioSpareggio) throw Error(`${r.id}: seleziona la vincitrice per il criterio di spareggio.`);
    }
    return next;
  }
  async function save() {
    let next;
    try { next=draft(); } catch (e) { status('Controlla i dati: ' + e.message); return; }
    const btn=el('admin-coppa-salva');btn.disabled=true;status('Salvataggio GitHub in corso…');
    try {
      await hv_ghSalvaJSON('data/coppa.json', next, 'Aggiorna Winter Kebab Cup: gironi e fase finale', config);
      data=next;render();status('Winter Kebab Cup salvata su GitHub. Aggiorna la Home dopo la pubblicazione.');
    } catch (e) { status('Errore salvataggio: '+e.message); } finally { btn.disabled=false; }
  }
  async function init() {
    if (loaded) return;
    const node=el('admin-coppa-status');if (!node) return;
    loaded=true;
    if (!C) {status('Modulo Coppa non caricato: manca js/coppa-core.js.');return;}
    try {
      const [r,c] = await Promise.all([fetch('data/coppa.json',{cache:'no-store'}),fetch('data/config.json',{cache:'no-store'})]);
      if (!r.ok || !c.ok) throw Error('Impossibile caricare dati Coppa o configurazione.');
      data=await r.json();config=await c.json();
      if (!data.faseFinale?.quarti?.length) throw Error('Fase finale non configurata in data/coppa.json.');
      render();el('admin-coppa-salva').addEventListener('click',save);
      el('admin-coppa-anteprima')?.addEventListener('click',()=>{
        try {
          const next=draft(), res=C.risolviFase(next);
          status('Anteprima: '+C.coppie.map(([key,title])=>`${title}: ${res.perFase[key].filter(t=>t.esito.vincitrice).length} qualificate`).join(' · ') + (res.campione ? ` · Campione: ${res.campione}` : ' · Qualificazioni ancora aperte.'));
        } catch(e) { status('Controlla i dati: '+e.message); }
      });
      status('Dati caricati: modifica i campi e salva per aggiornare la Coppa.');
    } catch(e) {loaded=false;status('Errore Coppa: '+e.message);}
  }
  window.hv_initAdminCoppa=init;
})();
