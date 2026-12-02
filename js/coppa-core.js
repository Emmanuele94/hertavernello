/* Winter Kebab Cup: regole condivise tra Home e Admin per la fase finale. */
(() => {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const intero = v => v !== null && v !== undefined && v !== '' && Number.isInteger(Number(v)) && Number(v) >= 0;
  const numero = v => v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v)) && Number(v) >= 0;
  const coppie = [ ['quarti', 'Quarti di finale', 2], ['semifinali', 'Semifinali', 2], ['finale', 'Finale', 1] ];
  function tutteSquadre(data) { return [...new Set(Object.values(data.gironi || {}).flat())].sort((a,b) => a.localeCompare(b, 'it')); }
  function statoSfida(tie, squadra1, squadra2) {
    const gare = Array.isArray(tie.gare) ? tie.gare : [];
    const richieste = tie.id && String(tie.id).startsWith('F') ? 1 : 2;
    const pronte = Boolean(squadra1 && squadra2 && squadra1 !== squadra2);
    const complete = pronte && gare.length === richieste && gare.every(g => g.giocata && intero(g.golCasa) && intero(g.golTrasferta));
    const gol = [0, 0], fanta = [0, 0];
    const fantaCompleti = complete && gare.every(g => numero(g.puntiCasa) && numero(g.puntiTrasferta));
    if (complete) gare.forEach((g, i) => {
      gol[0] += Number(i === 0 ? g.golCasa : g.golTrasferta);
      gol[1] += Number(i === 0 ? g.golTrasferta : g.golCasa);
      if (fantaCompleti) {
        fanta[0] += Number(i === 0 ? g.puntiCasa : g.puntiTrasferta);
        fanta[1] += Number(i === 0 ? g.puntiTrasferta : g.puntiCasa);
      }
    });
    let vincitrice = null, criterio = '';
    if (complete) {
      if (gol[0] !== gol[1]) { vincitrice = gol[0] > gol[1] ? squadra1 : squadra2; criterio = 'Risultato complessivo'; }
      else if (fantaCompleti && Math.abs(fanta[0] - fanta[1]) > 0.00001) {
        vincitrice = fanta[0] > fanta[1] ? squadra1 : squadra2; criterio = 'Somma punti fantacalcio';
      } else if ((tie.vincitriceManuale === squadra1 || tie.vincitriceManuale === squadra2) && tie.criterioSpareggio) {
        vincitrice = tie.vincitriceManuale;
        criterio = String(tie.criterioSpareggio);
      }
    }
    return { complete, gol, fanta: fantaCompleti ? fanta : null, vincitrice, criterio,
      necessitaSpareggio: Boolean(complete && !vincitrice), gareDisputate: gare.filter(g => g.giocata && intero(g.golCasa) && intero(g.golTrasferta)).length };
  }
  function risolviFase(data) {
    const finali = data.faseFinale || {};
    const risolti = {}, perFase = {};
    for (const [fase, titolo, numeroGare] of coppie) {
      perFase[fase] = (finali[fase] || []).map(t => {
        const fonti = Array.isArray(t.da) ? t.da : [];
        const automatici = fonti.map(id => risolti[id]?.esito.vincitrice || null);
        const squadra1 = automatici[0] || t.squadra1 || null;
        const squadra2 = automatici[1] || t.squadra2 || null;
        const esito = statoSfida(t, squadra1, squadra2);
        const r = { ...t, fase, titolo, numeroGare, squadra1, squadra2, automatici, esito,
          incoerente: fonti.some((id,i) => automatici[i] && t['squadra' + (i+1)] && t['squadra' + (i+1)] !== automatici[i]) };
        risolti[t.id] = r;
        return r;
      });
    }
    return {perFase, risolti, campione: perFase.finale[0]?.esito.vincitrice || null};
  }
  window.HVCoppaCore = Object.freeze({esc, intero, numero, coppie, tutteSquadre, statoSfida, risolviFase});
})();
