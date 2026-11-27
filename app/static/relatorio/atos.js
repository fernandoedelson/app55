/* ===== +55 Design · a reunião em atos (versão da aplicação) ==========================
   Camada de REORGANIZAÇÃO, como o atos.js do Kit: não calcula nada e não desenha nada.
   As seções são desenhadas normalmente (DESENHO[sec]) num palco escondido e os BLOCOS são
   MOVIDOS para dentro dos atos — mover preserva os listeners, então detalhamento, ordenação
   de tabela, zoom e destaques continuam funcionando.

   Diferença para o Kit: lá um MutationObserver precisava repor os blocos que os filtros
   recriavam; aqui a própria página avisa (ctx.remarcar), porque é ela quem redesenha a seção.

   Um bloco negado ao perfil simplesmente não existe no palco: o slot fica vazio e a montagem
   segue. Ato que acabou sem nenhum conteúdo é marcado pelo servidor como restrito.
   =================================================================================== */
'use strict';
(function (G) {

  const filhos = el => (el ? Array.prototype.slice.call(el.children) : []);

  /* Os elementos que pertencem a um bloco (data-blk-of vem do marcarEm do kit.js).
     A corrida de um bloco quase nunca está na raiz da seção: o desenho embrulha tudo num
     "#<sec>-body", e o marcarEm marca esse embrulho com data-blkbox e desce um nível. Então a
     busca desce por caixa, e nunca para dentro de um elemento que já é do bloco (senão o mesmo
     conteúdo viria duas vezes, pai e filho). */
  function corrida(sec, teste) {
    const out = [];
    (function visitar(el) {
      filhos(el).forEach(ch => {
        if (ch.dataset.blkOf !== undefined) { if (teste(ch)) out.push(ch); return; }
        if (ch.dataset.blkbox) visitar(ch);
      });
    })(sec);
    return out;
  }

  function doBloco(sec, blk) {
    return corrida(sec, el => el.dataset.blkOf === blk);
  }

  function daAbertura(sec, semHead, semFiltro) {
    return corrida(sec, el => {
      if (el.dataset.blkOf !== '__abre') return false;
      if (semHead && el.classList.contains('sec-head')) return false;
      if (semFiltro && el.classList.contains('filterbar')) return false;
      return true;
    });
  }

  /* o que cada slot pede, na ordem em que foi escrito no roteiro */
  function paraOSlot(slot, palco) {
    const sec = palco.querySelector('#' + slot.dataset.sec);
    if (!sec) return [];
    if (slot.dataset.blk) return doBloco(sec, slot.dataset.blk);
    if (slot.dataset.filtroSel) {
      const el = sec.querySelector(slot.dataset.filtroSel.replace(/^#[^ ]+/, '#' + slot.dataset.sec + '-body'));
      return el ? [el] : [];
    }
    if (slot.dataset.filtro !== undefined) {
      const el = sec.querySelector('.filterbar');
      return el ? [el] : [];
    }
    if (slot.dataset.abre !== undefined) {
      return daAbertura(sec, slot.dataset.semHead !== undefined, slot.dataset.semFiltro !== undefined);
    }
    return [];
  }

  /* move o conteúdo do palco para os atos. Roda depois de cada desenho de seção. */
  function distribuir(raiz) {
    const palco = document.getElementById('palco');
    if (!palco) return;
    document.querySelectorAll('[data-slot]').forEach(slot => {
      if (slot.dataset.afPular) return;              /* filtro de seção que o filtro do ato substitui */
      const novos = paraOSlot(slot, palco);
      /* a seção foi redesenhada (filtro): o que chega substitui a cópia anterior, senão o quadro duplicaria */
      if (novos.length) while (slot.firstChild) slot.removeChild(slot.firstChild);
      novos.forEach(el => slot.appendChild(el));
      slot.classList.toggle('vazio', slot.children.length === 0);
    });
    marcarSlots();
    /* o zoom de tabela embrulha cada .tw num .twz NOVO, por observador (setTimeout 0) — e a caixa
       nasce sem dono. Sem esta segunda passada o botão ⤢ fica fora do bloco a que pertence. */
    setTimeout(marcarSlots, 30);
    if (raiz !== false) marcarVazios();
  }

  /* dentro do ato o bloco não está mais sob a seção: quem carimba o dono aqui é o slot */
  function marcarSlots() {
    if (typeof marcarEm !== 'function') return;
    document.querySelectorAll('[data-slot]').forEach(slot => {
      marcarEm(slot, { k: slot.dataset.blk || '__abre' });
    });
  }

  function marcarVazios() {
    document.querySelectorAll('section.ato').forEach(ato => {
      const temConteudo = ato.querySelector('[data-slot] > *');
      ato.classList.toggle('sem-conteudo', !temConteudo && !ato.dataset.restrito);
    });
  }

  /* ---------- modo Apresentar: um ato por vez, em tela cheia ---------- */
  function apresentar(ligar) {
    const body = document.body;
    body.classList.toggle('modo-apresentar', ligar);
    if (ligar) {
      if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
      irPara(atoAtual());
    } else if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }

  const atos = () => Array.prototype.slice.call(document.querySelectorAll('section.ato'));
  function atoAtual() {
    const a = atos().find(s => s.classList.contains('ato-ativo'));
    return a ? atos().indexOf(a) : 0;
  }
  function irPara(i) {
    const lista = atos();
    if (!lista.length) return;
    const n = Math.max(0, Math.min(lista.length - 1, i));
    lista.forEach((s, k) => s.classList.toggle('ato-ativo', k === n));
    const passo = document.getElementById('ato-passo');
    if (passo) passo.textContent = (n + 1) + ' / ' + lista.length;
    if (!document.body.classList.contains('modo-apresentar')) lista[n].scrollIntoView({ behavior: 'smooth' });
  }

  document.addEventListener('keydown', ev => {
    if (!document.body.classList.contains('modo-apresentar')) return;
    if (ev.key === 'ArrowRight' || ev.key === 'PageDown') { irPara(atoAtual() + 1); ev.preventDefault(); }
    if (ev.key === 'ArrowLeft' || ev.key === 'PageUp') { irPara(atoAtual() - 1); ev.preventDefault(); }
    if (ev.key === 'Escape') apresentar(false);
  });

  /* ---------- o filtro do ato ----------
     Mesma regra da reunião completa (app/apresentacao/atos_app.js): um ato que junta seções ganha UM filtro
     no cabeçalho — mês de referência; visão (só o mês | ano até o mês | 12 meses); entidade; janela — e ele
     comanda todos os gráficos e tabelas do ato. Aqui cada seção pede os números ao servidor
     (REUNIAO.secoes[sid].redesenhar, montado pela página). As barras próprias das seções não entram no ato. */
  const AF_VIS = { mes: 'Só o mês', ano: 'Ano até o mês', '12m': '12 meses' };
  const AF_ENT = { CONSOLIDADO: 'Consolidado', FABRICA: 'Fábrica', DESIGN: 'Loja' };
  const fx = nome => ((G.REUNIAO && G.REUNIAO.faixas) || {})[nome] || null;
  function faixa(e, nome, semMin) {          /* [de, até] da visão dentro da faixa de meses da base */
    const f = fx(nome) || [e.mes, e.mes];
    let m = Math.min(e.mes, f[1]); if (!semMin && m < f[0]) m = f[0];
    let ini = e.visao === 'mes' ? m : (e.visao === 'ano' ? Math.floor(m / 100) * 100 + 1 : ymShift(m, -11));
    if (!semMin && ini < f[0]) ini = f[0];
    return [ini, m];
  }
  const cfmMeses = () => { const s = G.REUNIAO && G.REUNIAO.secoes.custofixo_mensal;
    const A = s && s.ctx.payload['custofixo_mensal.abertura']; return (A && A.yms) || []; };
  const AF = {
    mensal: { nome: 'Vendas do mês', base: 'vendas', p: e => ({ ym: faixa(e, 'vendas', false)[1] }) },
    ytd: { nome: 'YTD', base: 'vendas', p: e => ({ fim: faixa(e, 'vendas', false)[1] }) },
    performance: { nome: 'Meta × realizado', base: 'vendas', p: e => ({ fim: faixa(e, 'vendas', false)[1] }) },
    vendas: { nome: 'Análise de vendas', base: 'vendas', janela: true, p: e => ({ janela: e.janela, fim: faixa(e, 'vendas', false)[1] }) },
    arquitetos: { nome: 'Arquitetos', base: 'vendas', janela: true, p: e => ({ janela: e.janela, fim: faixa(e, 'vendas', false)[1] }) },
    periodo: { nome: 'Vendas no período', base: 'vendas', visao: true, p: e => { const f = faixa(e, 'vendas'); return { de: f[0], ate: f[1] }; } },
    dre: { nome: 'DRE', base: 'dre', visao: true, ent: true, p: e => { const f = faixa(e, 'dre'); return { ent: e.ent, de: f[0], ate: f[1] }; } },
    custofixo: { nome: 'Custo fixo', base: 'dre', visao: true, ent: true, p: e => { const f = faixa(e, 'dre', true); return { ent: e.ent, de: f[0], ate: f[1] }; } },
    custofixo_mensal: { nome: 'Custo fixo mensal', base: 'cfm', visao: true, ent: true, p: e => {
      const ms = cfmMeses(); let m = ms[0]; ms.forEach(y => { if (y <= e.mes) m = y; });
      return { emp: e.ent === 'DESIGN' ? 'LOJA' : e.ent, ym: e.visao === 'ano' ? 'Y' + Math.floor(m / 100) : m }; } },
    custosx: { nome: 'CPV', base: 'custos', visao: true, p: e => { const f = faixa(e, 'custos'); const c = fx('custos') || f;
      const a = ymShift(f[1], -1); return { de: f[0], ate: f[1], cxb: f[1], cxa: a >= c[0] ? a : f[1] }; } },
    custos: { nome: 'Custo de produção', base: 'custos', visao: true, p: e => { const f = faixa(e, 'custos'); return { de: f[0], ate: f[1] }; } },
  };
  const SELO = { carteira: 'Posição atual da carteira — não muda com o filtro do ato',
    carteira_dinamica: 'Posição atual da carteira — não muda com o filtro do ato',
    evolutiva: 'Série anual completa — não muda com o filtro do ato', resumo: 'Visão geral do ano — não muda com o filtro do ato',
    divida: 'Histórico da dívida — não muda com o filtro do ato', estudos: 'Estudo — não muda com o filtro do ato' };

  function filtrosDosAtos() {
    const R = G.REUNIAO; if (!R || !R.secoes) return;
    document.querySelectorAll('section.ato').forEach(ato => {
      const slots = Array.prototype.slice.call(ato.querySelectorAll('[data-slot]'));
      const secs = [];
      slots.forEach(s => { if ((s.dataset.blk || s.dataset.abre !== undefined) && secs.indexOf(s.dataset.sec) < 0) secs.push(s.dataset.sec); });
      /* filtro de seção sem gráfico neste ato não comanda nada aqui */
      slots.forEach(s => { if ((s.dataset.filtro !== undefined || s.dataset.filtroSel) && secs.indexOf(s.dataset.sec) < 0) pular(s); });
      const gov = secs.filter(s => AF[s] && R.secoes[s]);
      if (!gov.length) return;
      slots.forEach(s => { if ((s.dataset.filtro !== undefined || s.dataset.filtroSel) && gov.indexOf(s.dataset.sec) >= 0) pular(s); });
      slots.forEach(s => { if (SELO[s.dataset.sec] && s.dataset.blk) s.setAttribute('data-r55-selo', SELO[s.dataset.sec]); });
      const meses = [];
      gov.forEach(s => { const b = AF[s].base;
        const lista = b === 'cfm' ? cfmMeses() : (fx(b) && fx(b)[0] ? ymList(fx(b)[0], fx(b)[1]) : []);
        lista.forEach(y => { if (meses.indexOf(y) < 0) meses.push(y); }); });
      meses.sort((a, b) => b - a);
      if (!meses.length) return;
      const usa = k => gov.some(s => AF[s][k]);
      const F = { gov, e: { mes: meses[0], visao: 'ano', ent: 'CONSOLIDADO', janela: 12 } };
      const sl = document.createElement('div'); sl.className = 'ato-slot r55-af-slot';
      sl.innerHTML = '<div class="filterbar r55-af">'
        + '<div class="fb-custom"><span class="fb-t">Mês de referência:</span> <select class="r55-af-mes">'
        + meses.map(y => '<option value="' + y + '">' + esc(mesLongo(y)) + '</option>').join('') + '</select></div>'
        + (usa('visao') ? '<div class="fb-ent"><span class="fb-t">Visão:</span>' + Object.keys(AF_VIS).map(k =>
            '<button type="button" class="r55-afb" data-af="visao" data-v="' + k + '">' + AF_VIS[k] + '</button>').join('') + '</div>' : '')
        + (usa('ent') ? '<div class="fb-ent"><span class="fb-t">Entidade:</span>' + Object.keys(AF_ENT).map(k =>
            '<button type="button" class="r55-afb" data-af="ent" data-v="' + k + '">' + AF_ENT[k] + '</button>').join('') + '</div>' : '')
        + (usa('janela') ? '<div class="fb-custom"><span class="fb-t">Janela de vendas e arquitetos:</span> <select class="r55-af-jan">'
            + [6, 12, 24].map(n => '<option value="' + n + '"' + (n === 12 ? ' selected' : '') + '>' + n + ' meses até o mês</option>').join('') + '</select></div>' : '')
        + '<div class="r55-af-nota"></div></div>';
      const cab = ato.querySelector(':scope > .ato-head');
      ato.insertBefore(sl, cab ? cab.nextSibling : ato.firstChild);
      F.bar = sl.querySelector('.r55-af');
      F.bar.querySelector('.r55-af-mes').addEventListener('change', ev => { F.e.mes = +ev.target.value; aplicar(F); });
      const jan = F.bar.querySelector('.r55-af-jan'); if (jan) jan.addEventListener('change', ev => { F.e.janela = +ev.target.value; aplicar(F); });
      F.bar.addEventListener('click', ev => { const b = ev.target.closest('.r55-afb'); if (b) { F.e[b.dataset.af] = b.dataset.v; aplicar(F); } });
      aplicar(F);
    });
  }
  function pular(slot) { slot.dataset.afPular = '1'; while (slot.firstChild) slot.removeChild(slot.firstChild); slot.classList.add('r55-pulado'); }
  async function aplicar(F) {
    const R = G.REUNIAO, e = F.e;
    pintar(F, true);
    for (const s of F.gov) {
      try { await R.secoes[s].redesenhar(AF[s].p(e)); }
      catch (err) { if (G.console) console.warn('filtro do ato · ' + s + ':', err); }
    }
    pintar(F, false);
  }
  function pintar(F, carregando) {
    const e = F.e, sel = F.bar.querySelector('.r55-af-mes'); if (sel) sel.value = String(e.mes);
    F.bar.querySelectorAll('.r55-afb').forEach(b => b.classList.toggle('on', String(e[b.dataset.af]) === b.dataset.v));
    F.bar.classList.toggle('r55-af-carregando', !!carregando);
    const lim = [];
    F.gov.forEach(s => { const f = fx(AF[s].base); if (!f || !f[1]) return;
      if (e.mes > f[1]) lim.push(AF[s].nome + ' até ' + ymLab(f[1]).toLowerCase());
      else if (e.mes < f[0] && AF[s].base !== 'dre') lim.push(AF[s].nome + ' só a partir de ' + ymLab(f[0]).toLowerCase()); });
    const unicos = lim.filter((x, i) => lim.indexOf(x) === i);
    F.bar.querySelector('.r55-af-nota').textContent = unicos.length ? 'Dados disponíveis: ' + unicos.join(' · ') + '.' : '';
  }
  /* antes de redesenhar uma seção, as cópias dela saem dos atos: assim o desenho novo liga os controles nos
     elementos novos (ids únicos). Quadro que o redesenho não recria deixa um aviso no lugar da cópia antiga. */
  function antesDeRedesenhar(sid) {
    const vazios = [];
    document.querySelectorAll('[data-slot][data-sec="' + sid + '"]').forEach(slot => {
      if (slot.dataset.afPular || slot.dataset.filtro !== undefined || slot.dataset.filtroSel) return;
      if (!slot.children.length) return;
      while (slot.firstChild) slot.removeChild(slot.firstChild);
      vazios.push(slot);
    });
    return () => vazios.forEach(slot => { if (slot.children.length) return;
      const d = document.createElement('div'); d.className = 'r55-semdado';
      d.textContent = 'Este quadro não existe para a seleção atual.'; slot.appendChild(d); slot.classList.remove('vazio'); });
  }
  (function () {
    const st = document.createElement('style');
    st.textContent = '.ato-slot.r55-pulado{display:none!important}'
      + '.r55-af-slot{position:sticky;top:0;z-index:30;background:var(--page,#f4efe7);padding-top:6px}'
      + '.r55-afb{border:1px solid var(--base,#d0c4b0);background:var(--surface,#fff);color:var(--ink2,#6b5d52);border-radius:20px;padding:6px 13px;'
      + 'font-size:11px;letter-spacing:.08em;text-transform:uppercase;font-weight:500;cursor:pointer}'
      + '.r55-afb.on{background:var(--blue,#92705d);color:#fff;border-color:var(--blue,#92705d);font-weight:600}'
      + '.r55-af-nota{flex-basis:100%;font-size:11.5px;color:var(--muted,#9c8e80)}.r55-af-nota:empty{display:none}'
      + '.r55-af.r55-af-carregando{opacity:.6;pointer-events:none}'
      + '[data-slot][data-r55-selo]::before{content:attr(data-r55-selo);display:inline-block;margin:0 0 8px;padding:3px 10px;'
      + 'border:1px solid var(--base,#d0c4b0);border-radius:12px;font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted,#9c8e80)}'
      + '.r55-semdado{margin:6px 0 18px;padding:12px 14px;border:1px dashed var(--base,#d0c4b0);color:var(--muted,#9c8e80);font-size:13px}'
      + '@media print{.r55-af-slot{display:none!important}}';
    document.head.appendChild(st);
  })();

  G.ATOS = { distribuir, apresentar, irPara, atoAtual, filtrosDosAtos, antesDeRedesenhar };

})(window);
