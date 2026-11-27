/* ===== +55 Design · Roteiro em Atos =====================================
   Camada de REORGANIZACAO. Nao calcula nada: o app.js continua dono de todo o
   calculo, de todo o grafico e de toda a interacao. Este arquivo so muda ONDE as
   coisas ficam — reordena o documento na sequencia da reuniao (seis atos) e joga
   o que sobra para os anexos, agrupado por tema.

   Como funciona
   -------------
   O app.js carimba cada elemento com data-blk-of (ver marcarBlocos()): um "bloco"
   e a corrida de elementos que vive sob um mesmo <h3>. Aqui os blocos sao MOVIDOS
   (nunca clonados) para dentro dos atos — mover preserva os listeners, entao
   drill-down, ordenacao de tabela, zoom e destaques continuam funcionando.

   Os filtros reescrevem o corpo das secoes por innerHTML e recriam os blocos la na
   origem. Um MutationObserver puxa os recem-criados de volta para o ato, do mesmo
   jeito que o setupBlocos() do app.js remarca os atributos. Move-se so o que
   reapareceu na origem; o que ja esta no ato e deixado em paz, e o ciclo fecha.

   NADA aqui e carregado pelo relatorio original — este arquivo so entra no
   Analise_Vendas_e_DRE_55Design_Atos.html, montado pelo gerar_html_atos.py.

   ---- versao da aplicacao +55 (app/apresentacao/atos_app.js) ----
   Copia do atos.js do Kit congelado com quatro acrescimos, todos marcados "[app]":
   o roteiro vem de window.ROTEIRO_55 (pilotado na aplicacao; sem ele vale o do Kit),
   o anexo esconde o que ja esta num ato (e os quadros equivalentes), o menu nao lista
   secao vazia, e o ato marcado com cortina abre com a cortina espresso do Sumario.
   Os comentarios aprovados para a reuniao aparecem sob o titulo do grafico.
   ====================================================================== */
'use strict';
(function(){

/* ---------- o roteiro ----------
   sec    : id da secao de origem
   blk    : id do bloco (data-blk) a trazer
   abre   : traz a abertura da secao (tudo que vem antes do primeiro <h3> com bloco)
   semHead: descarta o .sec-head — o ato ja tem o proprio titulo
   filtro : traz a primeira .filterbar da secao (o controle vem junto com o grafico)
   tudo   : traz a secao inteira (usado quando o ato E a secao)
   sub    : nao e conteudo, e um subtitulo dentro do ato                          */
var R55=window.ROTEIRO_55||null;   /* [app] o roteiro pilotado na aplicacao */
var ATOS=(R55&&R55.atos)||[
{n:1,t:'De onde viemos',q:'A empresa está crescendo, e para onde vai se nada mudar?',min:'5 min',
 itens:[
  {sec:'evolutiva',abre:true,semHead:true},
  {sec:'evolutiva',blk:'ev-anual'},
  {sec:'performance',blk:'perf-acum'},
  {sec:'performance',blk:'perf-mes'}]},

{n:2,t:'O que já está vendido',q:'Quanto do faturamento dos próximos meses já está contratado?',min:'7 min',
 itens:[
  {sec:'periodo',blk:'pe-cart'},
  {sec:'carteira_dinamica',blk:'cd-status'},
  {sec:'carteira_dinamica',blk:'cd-evol'},
  {sec:'carteira_dinamica',blk:'cd-previsao'},
  {sec:'carteira_dinamica',blk:'cd-adiados'}]},

{n:3,t:'O mês',q:'Quanto se vendeu, e de quê?',min:'4 min',
 itens:[
  {sec:'mensal',filtro:true},
  {sec:'mensal',blk:'mn-evol'},
  {sec:'mensal',blk:'mn-cat'},
  {sec:'ytd',blk:'ytd-kpi'},
  {sec:'ytd',blk:'ytd-linha'},
  {sec:'ytd',blk:'ytd-ind'}]},

{n:4,t:'Por que vendemos o que vendemos',q:'O que separa um vendedor do outro, e o que sustenta os dois?',min:'14 min',
 itens:[
  {sub:'Primeiro, o time'},
  {sec:'ytd',blk:'ytd-vendedor'},
  {sec:'vendas',filtro:true},
  {sec:'vendas',blk:'av-lider'},
  {sec:'vendas',blk:'av-diferenca'},
  {sub:'Depois, o canal, que explica a diferença',nota:'CANAL_SHARE'},
  {sec:'arquitetos',filtro:true},
  {sec:'arquitetos',blk:'aq-dependencia'},
  {sec:'arquitetos',blk:'aq-quantos'},
  {sec:'arquitetos',blk:'aq-rfv'},
  {sec:'arquitetos',blk:'aq-esforco'},
  {sec:'arquitetos',blk:'aq-recorrencia'},
  {sec:'arquitetos',blk:'aq-parados'},
  {sec:'arquitetos',blk:'aq-perf'},
  {sub:'Por fim, a ponta e o que está em jogo'},
  {sec:'mensal',blk:'mn-cli'},
  {sec:'vendas',blk:'av-rfv'},
  {sec:'vendas',blk:'av-parados'},
  {sec:'vendas',blk:'av-jogo'}]},

{n:5,t:'O resultado',q:'Quanto sobrou, e o que consumiu a diferença?',min:'12 min',
 itens:[
  {sec:'dre',filtro:true},
  {sec:'dre',blk:'dre-ponte'},
  {sec:'dre',blk:'dre-evol'},
  {sec:'dre',blk:'dre-breakeven'},
  {sec:'dre',blk:'dre-minidre'},
  {sec:'custofixo',filtro:true},
  {sec:'custofixo',blk:'cf-cat'},
  {sec:'custofixo_mensal',filtro:true},
  {sec:'custofixo_mensal',blk:'cfm-pacotes'},
  {sec:'custosx',filtro:true},
  {sec:'custosx',abre:true,semHead:true,semFiltro:true},
  {sec:'custosx',blk:'cx-mensal'},
  /* o comparativo por grupo vem com a própria barra de período A × B, que o
     app.js escreve dentro de #custosx-body, logo antes do quadro */
  {sec:'custosx',filtroSel:'#custosx-body > .filterbar'},
  {sec:'custosx',blk:'cx-grp'},
  {sec:'custosx',blk:'cx-evitavel'},
  {sec:'custosx',blk:'cx-retrabalho'},
  {sec:'custosx',blk:'cx-retrabalho-pareto'},
  {sec:'custosx',blk:'cx-assistencia'},
  {sec:'custosx',blk:'cx-assistencia-prod'}]},

/* Ato de passagem: so o enunciado. O estudo Fabrica x Loja sai da leitura
   corrida porque sera apresentado em outro lugar — a secao inteira desce
   para o Anexo III, que ja a lista, e continua completa e interativa la. */
{n:6,t:'O que vem a seguir',q:'Como o resultado se reparte quando a leitura muda de empresa para função?',min:'4 min',
 itens:[]}
];

/* ---------- o que nao entrou no roteiro: anexos, por tema ---------- */
var GRUPOS=(R55&&R55.anexos)||[
 {id:'anexo1',k:'Anexo I',t:'Vendas, carteira e canal',
  d:'O detalhamento comercial que sustenta os atos 1 a 4: a exploração por período, o retrato completo '
   +'do time e do canal, a carteira aberta por vendedor e por pedido.',
  secs:['resumo','evolutiva','ytd','mensal','periodo','performance','vendas','arquitetos','carteira','carteira_dinamica']},
 {id:'anexo2',k:'Anexo II',t:'Resultado, custo e dívida',
  d:'A demonstração de resultado inteira, o custo fixo aberto por pacote e por terceiro, o custo de '
   +'produção da fábrica linha a linha e o histórico da dívida com o acionista.',
  secs:['dre','custofixo','custofixo_mensal','divida','custosx','custos']},
 {id:'anexo3',k:'Anexo III',t:'Estudos e modelos',
  d:'Modelos gerenciais e estudos que não fazem parte do fechamento recorrente.',
  secs:['estudos']}
];

/* ---------- utilidades locais (os helpers do app.js sao const: nao estao em window) ---------- */
function esc(s){ return s==null?'':String(s).replace(/[&<>"]/g,function(c){
  return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
function $(id){ return document.getElementById(id); }
function filhos(el){ return el?Array.prototype.slice.call(el.children):[]; }

/* lista achatada dos itens que carregam conteudo, na ordem do roteiro */
var ITENS=[];
ATOS.forEach(function(A){ A.itens.forEach(function(it){ if(!it.sub){ it._ato=A; ITENS.push(it); } }); });

/* ---------- 1) esqueleto: as secoes de ato e as faixas de anexo ---------- */
function montarEsqueleto(){
  var main=$('main'); if(!main) return false;
  /* Marcador no fim do main: tudo (atos, faixas e as proprias secoes originais) e
     inserido ANTES dele. Usar a primeira secao como referencia nao serve — mover
     essa secao para o anexo seria inseri-la antes de si mesma, um no-op que a
     deixaria por ultimo no documento. */
  var primeira=document.createComment('atos');
  main.appendChild(primeira);

  ATOS.forEach(function(A){
    var sec=document.createElement('section');
    sec.id='ato'+A.n; sec.className='ato';
    var head=document.createElement('div');
    head.className='ato-head';
    head.setAttribute('data-n',('0'+A.n).slice(-2));
    head.innerHTML='<div class="ato-n">Ato '+A.n+'</div>'
      +'<h2>'+esc(A.t)+'</h2>'
      +'<p class="ato-q">'+esc(A.q)+'</p>'
      +'<span class="ato-min">'+esc(A.min)+'</span>';
    sec.appendChild(head);
    /* Ato declarado sem nenhum item que carregue conteudo: e um ato de
       passagem, so o enunciado. A classe existe para o CSS nao desenhar a
       regua do cabecalho colada na borda da secao. */
    if(!A.itens.some(function(it){ return !it.sub; })) sec.classList.add('so-enunciado');
    A.itens.forEach(function(it){
      if(it.sub){
        var d=document.createElement('div'); d.className='ato-sub';
        var b=document.createElement('b'); b.textContent=it.sub; d.appendChild(b);
        if(it.nota){ var sp=document.createElement('span'); sp.setAttribute('data-nota',it.nota); d.appendChild(sp); }
        sec.appendChild(d); return;
      }
      var sl=document.createElement('div'); sl.className='ato-slot';
      sl.setAttribute('data-origem', it.sec+':'+(it.blk||(it.filtro?'filtro'
        :(it.filtroSel?'filtro-ab':(it.abre?'abertura':'tudo')))));
      sec.appendChild(sl); it._slot=sl;
    });
    main.insertBefore(sec,primeira);
  });

  /* faixa que abre o segundo tempo do documento */
  var abre=document.createElement('div'); abre.className='anexo-abre';
  abre.innerHTML='<div class="aa-in"><div class="aa-k">Segundo tempo</div>'
    +'<h2>Anexos</h2><p>Tudo o que não entra na leitura corrida da reunião continua aqui, inteiro e '
    +'interativo — agrupado por tema, na mesma profundidade de sempre. É para onde se vai quando a '
    +'pergunta da sala pede o número por dentro.</p></div>';
  main.insertBefore(abre,primeira);

  /* cada grupo recebe um cabecalho e, logo depois, as secoes originais na ordem do grupo */
  GRUPOS.forEach(function(G){
    var h=document.createElement('div'); h.className='anexo-head'; h.id=G.id;
    h.innerHTML='<div class="ah-k">'+esc(G.k)+'</div><h2>'+esc(G.t)+'</h2><p>'+esc(G.d)+'</p>';
    main.insertBefore(h,primeira);
    G.secs.forEach(function(id){ var s=$(id); if(s) main.insertBefore(s,primeira); });
  });

  /* a citacao de marca fica entre o 3o e o 4o ato — o respiro antes do ato longo */
  var q=document.querySelector('.quoteband');
  if(q){ var a4=$('ato4'); if(a4) main.insertBefore(q,a4); }
  return true;
}

/* ---------- 2) de onde sai cada pedaco ---------- */
/* o .digest e o resumo que o insights.js escreve no topo da secao; ele e refeito a
   cada mount e nao pertence a bloco nenhum — fica onde esta */
function movivel(el,it){
  return !el.classList.contains('chap') && !el.classList.contains('digest')
      && !el.classList.contains('fb-moved')   /* o aviso que este arquivo deixou na origem */
      && !(it.semHead && el.classList.contains('sec-head'));
}
function fontes(it){
  var sec=$(it.sec); if(!sec) return [];
  if(it.tudo) return filhos(sec).filter(function(el){ return movivel(el,it); });
  if(it.filtro){ var f=sec.querySelector(':scope > .filterbar'); return f?[f]:[]; }
  /* barra de filtro que nao e filha direta da secao (a do comparativo A x B vive
     dentro de #custosx-body). Ao contrario da barra da secao, esta e recriada a
     cada redesenho, entao continua sendo procurada em toda passada. */
  if(it.filtroSel){ var fs=sec.querySelector(it.filtroSel); return fs?[fs]:[]; }
  if(it.abre){
    var lista=Array.prototype.slice.call(sec.querySelectorAll('[data-blk-of="__abre"]'))
      .filter(function(el){ return movivel(el,it); });
    /* "__abre" e posicional: e tudo que vem antes do primeiro <h3> com bloco. Depois
       que a abertura sobe para o ato, quem ficou em primeiro lugar na origem herda a
       marca — em custosx isso e a barra do comparativo A x B, que pertence ao quadro
       "CPV por grupo" (esse fica no anexo). Excluir a barra fecha o ciclo: na passada
       seguinte a lista sai vazia e nada mais e movido. */
    if(it.semFiltro) lista=lista.filter(function(el){ return !el.classList.contains('filterbar'); });
    return lista;
  }
  var out=[];
  Array.prototype.slice.call(sec.querySelectorAll('[data-blk-of="'+it.blk+'"]')).forEach(function(el){
    if(el.classList.contains('digest')) return;
    /* [app] corpo de secao (#cf-body...) com um bloco so e marcado inteiro: vao os filhos, o corpo fica
       na secao — senao o proximo redesenho escreveria dentro do ato, inclusive blocos de fora do roteiro */
    if(el.id && /-body$/.test(el.id)){ filhos(el).forEach(function(c){ out.push(c); }); return; }
    out.push(el);
  });
  return out;
}

/* ---------- 3) a mudanca de lugar ----------
   Idempotente de proposito: so age quando o pedaco reapareceu na secao de origem
   (foi redesenhado por um filtro). Achou na origem, limpa o slot e traz o novo. */
/* [app] de que corpo de secao o elemento saiu (#mensal-body, #dre-body...; ou a propria secao, nas
   que sao desenhadas de uma vez). E o que diz, num redesenho, quais copias do ato sao daquele redesenho. */
function corpoDe(el){
  var c=el.closest('[id$="-body"]')||el.closest('main > section');
  return c?c.id:'';
}
function relocar(){
  if(typeof marcarBlocos==='function') marcarBlocos();
  /* os cortes de conteudo (atos_ajustes.js) vem antes: nao adianta mover para o
     ato um bloco que sai do roteiro, e a marcacao ja esta feita */
  if(typeof window.ATOS_AJUSTES_DOM==='function') window.ATOS_AJUSTES_DOM();
  ITENS.forEach(function(it){
    var sl=it._slot; if(!sl || it._pronto || it._afPular) return;
    var src=fontes(it);
    if(!src.length) return;                       /* ja esta no ato — nada a fazer */
    while(sl.firstChild) sl.removeChild(sl.firstChild);
    src.forEach(function(el){ el.setAttribute('data-r55-corpo',corpoDe(el)); sl.appendChild(el); });
    /* Barra de filtro e secao inteira sao movidas UMA vez. Sem isso, uma secao com
       duas barras (o DRE tem a do periodo e a do comparativo mensal) veria a segunda
       como "a primeira" na passada seguinte e trocaria o controle no ato. Os blocos,
       ao contrario, precisam ser repuxados: o filtro os recria na origem. */
    if(it.filtro||it.tudo) it._pronto=true;
    if(it.filtro) avisarFiltro(it);
  });
}

/* a secao de origem perdeu o controle para o ato — deixa o caminho de volta */
function avisarFiltro(it){
  var sec=$(it.sec); if(!sec || sec.querySelector(':scope > .fb-moved')) return;
  var A=it._ato;
  var d=document.createElement('div'); d.className='fb-moved';
  d.innerHTML='Os filtros desta seção vivem no <a href="#ato'+A.n+'">Ato '+A.n+' &middot; '+esc(A.t)
    +'</a> — o controle é único e vale para os dois lugares.';
  var alvo=sec.querySelector(':scope > .sec-head');
  if(alvo && alvo.parentNode) alvo.parentNode.insertBefore(d,alvo.nextSibling);
  else sec.insertBefore(d,sec.firstChild);
}

/* [app] o anexo so mostra o que nao esta nos atos: some o quadro que um ato ja traz
   (ou o equivalente dele em outra secao). Esconde, nao remove — os filtros redesenham. */
var OCULTAR={};
((R55&&R55.ocultar)||[]).forEach(function(b){ OCULTAR[b]=1; });
function esconderRepetidos(){
  if(!R55) return;
  document.querySelectorAll('main > section:not(.ato) [data-blk-of]').forEach(function(el){
    var fora=!!OCULTAR[el.getAttribute('data-blk-of')];
    if(fora!==el.classList.contains('r55-fora')) el.classList.toggle('r55-fora',fora);
  });
  esconderIndicadores();
}
function visivel(el){ return !el.classList.contains('r55-fora'); }

/* [app] cartao de indicador e ponto de leitura do anexo que repete um numero dos atos.
   A regra (rotulo do cartao ou titulo do ponto) vem do servidor, em R55.repetidos. */
function norm(t){ return String(t||'').replace(/\s+/g,' ').trim().toLowerCase(); }
function esconderIndicadores(){
  var R=(R55&&R55.repetidos)||[]; if(!R.length) return;
  R.forEach(function(r){
    var sec=$(r.sec); if(!sec) return;
    if(r.kpi) sec.querySelectorAll('.kpi').forEach(function(k){
      var l=k.querySelector('.kpi-l');
      if(l && norm(l.textContent)===norm(r.kpi) && !k.classList.contains('r55-fora')) k.classList.add('r55-fora');
    });
    if(r.leitura) sec.querySelectorAll('.pv').forEach(function(p){
      var b=p.querySelector('b');
      if(b && norm(b.textContent)===norm(r.leitura) && !p.classList.contains('r55-fora')) p.classList.add('r55-fora');
    });
  });
  /* grade que ficou sem cartao some inteira; a leitura e renumerada 1, 2, 3 */
  document.querySelectorAll('main > section:not(.ato) .kpis, main > section:not(.ato) .prov').forEach(function(g){
    var filhosG=Array.prototype.slice.call(g.children);
    var algum=filhosG.some(function(c){ return !c.classList.contains('r55-fora'); });
    if(filhosG.length && !algum && !g.classList.contains('r55-fora')) g.classList.add('r55-fora');
    if(g.classList.contains('prov')){
      var i=0;
      filhosG.forEach(function(p){ if(p.classList.contains('r55-fora')) return;
        var n=p.querySelector('.pv-n'); i++; if(n && n.textContent!==String(i)) n.textContent=String(i); });
    }
  });
}

/* ---------- 4) faxina: secao de anexo que ficou sem conteudo some ---------- */
function esconderVazias(){
  esconderRepetidos();
  document.querySelectorAll('main > section:not(.ato)').forEach(function(s){
    var util=filhos(s).some(function(el){
      /* [app] um bloco inteiro escondido deixa, as vezes, so o envoltorio: conta o texto que se ve */
      if(el.classList.contains('r55-fora')) return false;
      if(el.querySelector && el.querySelector('.r55-fora') && !(el.innerText||'').trim()) return false;
      return !el.classList.contains('chap') && !el.classList.contains('sec-head')
          && !el.classList.contains('digest') && !el.classList.contains('fb-moved')
          && (el.textContent||'').trim()!==''; });
    s.classList.toggle('vazio',!util);
    var a=document.querySelector('#nav a[data-t="'+s.id+'"]');
    if(a) a.classList.toggle('vazio',!util);
  });
  document.querySelectorAll('section.ato').forEach(function(s){
    var slots=Array.prototype.slice.call(s.querySelectorAll('.ato-slot'));
    /* Ato SEM NENHUM slot foi escrito assim de proposito — e o ato de
       passagem, e tem de aparecer. Ato COM slots que nao encheram e falha
       de relocacao, e ai sim some. A distincao importa porque o menu monta
       um link para todo ato: sem ela, o ato de passagem viraria um item de
       menu apontando para uma secao escondida. */
    var cheio = slots.length===0
      || slots.some(function(sl){ return sl.children.length>0; });
    s.classList.toggle('vazio',!cheio);
  });
  var nav=$('nav');
  if(nav) nav.querySelectorAll('.nav-grp').forEach(function(h){
    var algum=false, el=h.nextElementSibling;
    while(el && !el.classList.contains('nav-grp')){
      if(el.tagName==='A' && !el.classList.contains('vazio')) algum=true;
      el=el.nextElementSibling;
    }
    h.classList.toggle('vazio',!algum);
  });
  mostrarComentarios();
}

/* [app] comentarios que a Controladoria aprovou para a reuniao, sob o titulo do grafico */
function mostrarComentarios(){
  var C=window.CMT_REUNIAO; if(!C) return;
  Object.keys(C).forEach(function(blk){
    var h=document.querySelector('h3[data-blk="'+blk+'"]');
    if(!h || (h.nextElementSibling && h.nextElementSibling.classList.contains('r55-cmt'))) return;
    var d=document.createElement('div'); d.className='r55-cmt';
    d.innerHTML=C[blk].map(function(c){
      return '<p><span class="r55-cmt-a">'+esc(c.area)+'</span>'+esc(c.texto)+'</p>'; }).join('');
    h.parentNode.insertBefore(d,h.nextSibling);
  });
}

/* ---------- 5) o numero do subtitulo do ato 4 sai do proprio relatorio ---------- */
function preencherNotas(){
  document.querySelectorAll('.ato-sub span[data-nota="CANAL_SHARE"]').forEach(function(sp){
    if(sp.textContent) return;
    var share='';
    document.querySelectorAll('.kpi').forEach(function(k){
      var l=k.querySelector('.kpi-l'), s=k.querySelector('.kpi-s');
      if(!l||!s) return;
      if(l.textContent.trim().toLowerCase()!=='venda com arquiteto') return;
      var m=s.textContent.match(/([\d.,]+\s*%)/);
      if(m) share=m[1].replace(/\s+/g,'');
    });
    sp.textContent=share?(share+' da venda passa por aqui'):'o canal que explica a diferença';
  });
}

/* ---------- 6) menu: os atos no topo, os anexos agrupados embaixo ---------- */
function montarMenu(){
  var nav=$('nav'); if(!nav) return;
  var antigos={};
  Array.prototype.slice.call(nav.querySelectorAll('a')).forEach(function(a){
    if(a.getAttribute('data-t')) antigos[a.getAttribute('data-t')]=a; });

  ATOS.forEach(function(A){
    var a=document.createElement('a');
    a.href='#ato'+A.n; a.setAttribute('data-t','ato'+A.n); a.className='nav-ato';
    a.innerHTML='<span class="na-n">'+A.n+'</span>'+esc(A.t);
    nav.appendChild(a);
  });
  GRUPOS.forEach(function(G){
    var h=document.createElement('div'); h.className='nav-grp'; h.textContent=G.k;
    nav.appendChild(h);
    G.secs.forEach(function(id){ var a=antigos[id]; if(!a) return;
      if(id==='resumo'){ var limpo=a.cloneNode(true); a.parentNode.replaceChild(limpo,a); a=limpo; }  /* [app] sem a cortina */
      a.classList.add('nav-anexo'); nav.appendChild(a); });
  });
  nav.querySelectorAll('a').forEach(function(a){ a.addEventListener('click',function(){
    var side=$('side'); if(side) side.classList.remove('open'); }); });
  ligarCortinas();
}

/* [app] o ato com cortina abre como o Sumario: a cortina espresso desce, a pagina vai
   ao ato por tras dela e a cortina sobe. O #curtain e o do app.js (setupCurtain); sem
   ele — movimento reduzido — o link navega direto, como qualquer outro. */
function ligarCortinas(){
  ATOS.forEach(function(A){
    if(!A.cortina) return;
    var a=document.querySelector('#nav a[data-t="ato'+A.n+'"]'); if(!a) return;
    a.addEventListener('click',function(e){
      var alvo=$('ato'+A.n); if(!alvo || !$('curtain')) return;
      e.preventDefault();
      document.body.classList.add('curtain-on');
      setTimeout(function(){
        window.scrollTo({top:topoAbs(alvo),behavior:'instant'});
        history.replaceState(null,'','#ato'+A.n);
        setTimeout(function(){ document.body.classList.remove('curtain-on'); },80);
      },430);
    });
  });
}

/* ---------- barra de filtro que acompanha a leitura ----------
   O controle fica no alto do ato e os graficos que ele comanda seguem por
   centenas de pixels abaixo: mexer no periodo e nao ver o grafico responder
   tira metade da utilidade do filtro. A barra passa a grudar no topo enquanto
   a leitura estiver dentro do ato.

   Uma por vez, e nao todas: o Ato 5 tem cinco barras (DRE, custo fixo, custo
   fixo mensal, CPV e o comparativo A x B). Empilhadas no topo elas se cobririam
   e sobrariam bordas aparecendo por baixo. Fica fixa apenas a ultima que a
   leitura ja passou — que e justamente a que comanda o que esta na tela.

   A posicao natural e lida por offsetTop, e nao por getBoundingClientRect: uma
   barra ja grudada devolve topo zero para sempre e nunca se soltaria. */
/* posicao absoluta somando a cadeia de offsetParent: as <section> tem
   position:relative (a marca d'agua as posiciona), entao o offsetTop de um slot
   e relativo a secao, nao ao documento. E offsetTop, e nao getBoundingClientRect,
   porque sticky desloca a pintura mas nao o layout — a medida continua estavel
   depois que a barra gruda. */
function topoAbs(el){ var y=0; while(el){ y+=el.offsetTop; el=el.offsetParent; } return y; }

function fixarFiltros(){
  var y=scrollY;
  document.querySelectorAll('section.ato').forEach(function(sec){
    var barras=filhos(sec).filter(function(el){
      return el.classList.contains('ato-slot')
          && el.children.length===1
          && el.children[0].classList
          && el.children[0].classList.contains('filterbar'); });
    if(!barras.length) return;
    var topo=topoAbs(sec);
    var dentro = y>=topo && y<topo+sec.offsetHeight-160;
    var ativa=null;
    if(dentro) barras.forEach(function(b){ if(topoAbs(b)<=y+1) ativa=b; });
    barras.forEach(function(b){ b.classList.toggle('fb-fixa', b===ativa); });
  });
}

/* scrollspy proprio: o do app.js so conhece as secoes originais */
function spyAtos(){
  var links=Array.prototype.slice.call(document.querySelectorAll('#nav a[data-t]'));
  function spy(){
    var y=scrollY+130, atual=null;
    links.forEach(function(a){
      var el=$(a.getAttribute('data-t'));
      if(el && !el.classList.contains('vazio') && !el.classList.contains('admin-hidden')
         && el.offsetTop<=y) atual=a;
    });
    links.forEach(function(a){ a.classList.toggle('active',a===atual); });
  }
  addEventListener('scroll',function(){ spy(); fixarFiltros(); },{passive:true});
  spy(); fixarFiltros();
}

/* ---------- 7) modo apresentacao: uma parada por peca ---------- */
function ligarParadas(){
  window.paradasAtivas=function(){
    var out=[];
    ATOS.forEach(function(A){
      var s=$('ato'+A.n); if(!s||s.classList.contains('vazio')) return;
      var rot='Ato '+A.n+' · '+A.t;
      out.push({el:s,sec:'ato'+A.n,ato:rot});
      filhos(s).forEach(function(el){
        if(el.classList.contains('ato-head')) return;
        if(el.classList.contains('ato-slot')){
          if(!el.children.length) return;
          /* barra de filtro e controle, nao slide: parar nela numa apresentacao
             mostraria uma tira de botoes e nenhum numero */
          if(el.children.length===1 && el.children[0].classList
             && el.children[0].classList.contains('filterbar')) return;
        }
        if(el.classList.contains('ato-sub') || el.classList.contains('ato-slot'))
          out.push({el:el,sec:'ato'+A.n,ato:rot});
      });
    });
    document.querySelectorAll('main > section:not(.ato)').forEach(function(s){
      if(s.classList.contains('vazio')||s.classList.contains('admin-hidden')) return;
      var g=GRUPOS.filter(function(G){ return G.secs.indexOf(s.id)>=0; })[0];
      out.push({el:s,sec:s.id,ato:g?(g.k+' · '+g.t):'Anexos'});
    });
    return out;
  };
}

/* ---------- 8) remendo de escopo ----------
   Algumas funcoes do app.js pintam a linha selecionada varrendo o corpo da secao
   (#av-body, #aq-body, #mensal-body). Com o bloco morando no ato, a varredura nao
   acha nada e a marcacao some — o detalhe em si continua certo, porque e procurado
   por id. Aqui a pintura e refeita no pedaco onde a linha de fato esta, lendo do
   painel de detalhe se a selecao abriu ou fechou. */
function remendarEscopos(){
  var CASOS=[
    {linha:'.rfv-seg-row',  det:'rfv-detalhe'},
    {linha:'.aqrfv-row',    det:'aqrfv-detalhe'},
    {linha:'.aq-vend-row',  det:'aq-detalhe'},
    {linha:'.cli-row',      det:'mn-cli-detail'}
  ];
  document.addEventListener('click',function(ev){
    if(!ev.target||!ev.target.closest) return;
    CASOS.forEach(function(C){
      var tr=ev.target.closest(C.linha); if(!tr) return;
      var escopo=tr.closest('.ato-slot')||tr.closest('section'); if(!escopo) return;
      setTimeout(function(){
        var det=$(C.det), aberto=!!(det && det.textContent.trim());
        escopo.querySelectorAll(C.linha).forEach(function(r){
          var on=(r===tr && aberto);
          r.classList.toggle('sel',on);
          r.style.background=on?'rgba(146,112,93,.12)':'';
        });
      },0);
    });
  },true);
}

/* ---------- 9) barra lateral: as ferramentas que nao fazem sentido aqui ----------
   O roteiro E o documento. O seletor de itens e o botao de roteiro continuam
   existindo no relatorio original, que segue sendo a versao flexivel. */
function ajustarFerramentas(){
  ['admintoggle','roteirobtn'].forEach(function(id){ var el=$(id); if(el) el.remove(); });
  var p=$('adminpanel'); if(p) p.remove();
  var marca=document.querySelector('.brand span');
  if(marca) marca.textContent='Roteiro executivo · '+marca.textContent;
  var rod=document.querySelector('.side-foot');
  if(rod){
    var NUM=['Nenhum ato','Um ato','Dois atos','Três atos','Quatro atos','Cinco atos','Seis atos','Sete atos',
             'Oito atos','Nove atos','Dez atos','Onze atos','Doze atos'];
    var min=ATOS.reduce(function(t,A){ var m=parseInt(A.min,10); return t+(isNaN(m)?0:m); },0);
    rod.textContent=(NUM[ATOS.length]||(ATOS.length+' atos'))+(min?' · '+min+' min':'')+' · anexos completos ao fim.';
  }
}


/* [app] estilos dos acrescimos da aplicacao */
(function(){
  var st=document.createElement('style');
  st.textContent='.r55-fora{display:none!important}'
    +'#nav a.vazio,#nav .nav-grp.vazio{display:none!important}'
    +'.r55-cmt{margin:-4px 0 16px;padding:10px 14px;border-left:3px solid #577c69;background:rgba(87,124,105,.07);'
    +'font:400 14px/1.55 var(--sans);color:var(--ink)}'
    +'.r55-cmt p{margin:0}.r55-cmt p+p{margin-top:6px}'
    +'.r55-cmt-a{display:inline-block;margin-right:8px;font-size:11px;font-weight:600;letter-spacing:.12em;'
    +'text-transform:uppercase;color:#577c69}'
    /* filtro do ato: mesmos botoes das barras do relatorio */
    +'.ato-slot.r55-pulado{display:none!important}'
    +'.r55-afb{border:1px solid var(--base);background:var(--surface);color:var(--ink2);border-radius:20px;padding:7px 15px;'
    +'font-size:11px;letter-spacing:.08em;text-transform:uppercase;font-weight:500;cursor:pointer;font-family:var(--sans)}'
    +'.r55-afb:hover{border-color:var(--blue);color:var(--blue-deep)}'
    +'.r55-afb.on{background:var(--blue);color:#fff;border-color:var(--blue);font-weight:600}'
    +'.ato-slot.fb-fixa .r55-afb{padding:5px 12px}'
    +'.r55-af-nota{flex-basis:100%;display:flex;flex-wrap:wrap;gap:4px 14px;font-size:11.5px;color:var(--muted)}'
    +'.r55-af-nota:empty{display:none}'
    +'.r55-af-alerta{color:#8a5a16}'
    +'.r55-af-reaplicar{margin-left:6px;border:1px solid #c9a227;background:#fff8e6;color:#8a5a16;border-radius:14px;'
    +'padding:3px 10px;font-size:11px;cursor:pointer}'
    +'.ato-slot[data-r55-selo]::before{content:attr(data-r55-selo);display:inline-block;margin:0 0 8px;padding:3px 10px;'
    +'border:1px solid var(--base);border-radius:12px;font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}'
    +'.r55-semdado{margin:6px 0 18px;padding:12px 14px;border:1px dashed var(--base);color:var(--muted);font-size:13px}'
    +'@media print{.r55-af-slot{display:none!important}}';
  document.head.appendChild(st);
})();

/* ---------- 10) [app] o filtro do ato ----------
   Um ato junta graficos de secoes diferentes; cada secao tinha o proprio filtro, e o filtro que ficava
   em cima de um grafico de outra secao nao o comandava. Agora o ato ganha UM filtro no cabecalho, que
   vale para todos os graficos e tabelas dele: mes de referencia; visao (so o mes | ano ate o mes |
   12 meses); entidade; janela de vendas — cada um so quando alguma secao do ato o usa. As barras
   proprias dessas secoes saem do ato e continuam completas nos anexos. O que nao tem como seguir um
   mes (a carteira e a posicao de hoje; a serie anual) ganha um selo dizendo isso.

   As variaveis de estado e as funcoes de desenho sao as do app.js (globais do documento). */
var AF_VIS={mes:'Só o mês',ano:'Ano até o mês','12m':'12 meses'};
var AF_ENT={CONSOLIDADO:'Consolidado',FABRICA:'Fábrica',DESIGN:'Loja'};
function afProx(ms,m){ var r=null; ms.forEach(function(y){ if(y<=m) r=y; }); return r==null?ms[0]:r; }
function afFaixa(e,min,max){                    /* [de, até] da visao, dentro dos dados da secao */
  var m=Math.min(e.mes,max); if(min&&m<min) m=min;
  var ini=e.visao==='mes'?m:(e.visao==='ano'?Math.floor(m/100)*100+1:ymShift(m,-11));
  if(min&&ini<min) ini=min;
  return [ini,m];
}
function afSet(id,v){ var el=$(id); if(el&&el.tagName==='SELECT') el.value=String(v); }
function afVendas(){ return (typeof mesesDisponiveis==='function')?mesesDisponiveis():[]; }
var AF_SEC={
  mensal:{nome:'Vendas do mês',draw:'drawMensal',corpo:'mensal-body',meses:afVendas,
    aplicar:function(e){ mensalYm=afProx(afVendas(),e.mes); afSet('mn-sel',mensalYm); drawMensal(); return mensalYm; },
    estado:function(){ return String(mensalYm); }},
  ytd:{nome:'YTD',draw:'drawYTD',corpo:'ytd',meses:afVendas,
    aplicar:function(e){ ytdFim=afProx(afVendas(),e.mes); drawYTD(); return ytdFim; },
    estado:function(){ return String(ytdFim); }},
  performance:{nome:'Meta × realizado',draw:'drawPerformance',corpo:'performance',meses:afVendas,
    aplicar:function(e){ perfFim=Math.min(e.mes,MAXYM_VENDAS); drawPerformance(); return perfFim; },
    estado:function(){ return String(perfFim); }},
  vendas:{nome:'Análise de vendas',draw:'drawAnaliseVendas',corpo:'av-body',janela:true,meses:afVendas,
    aplicar:function(e){ avFim=Math.min(e.mes,MAXYM_VENDAS); avMeses=e.janela; afSet('av-janela',avMeses); drawAnaliseVendas(); return avFim; },
    estado:function(){ return avFim+'|'+avMeses; }},
  arquitetos:{nome:'Arquitetos',draw:'drawArquitetos',corpo:'aq-body',janela:true,meses:afVendas,
    aplicar:function(e){ arqFim=Math.min(e.mes,MAXYM_VENDAS); arqMeses=e.janela; afSet('aq-janela',arqMeses); drawArquitetos(); return arqFim; },
    estado:function(){ return arqFim+'|'+arqMeses; }},
  periodo:{nome:'Vendas no período',draw:'drawPeriodo',corpo:'periodo-body',visao:true,meses:afVendas,
    aplicar:function(e){ var f=afFaixa(e,MINYM_VENDAS,MAXYM_VENDAS); curMin=f[0]; curMax=f[1]; afSet('f-de',curMin); afSet('f-ate',curMax); drawPeriodo(); return curMax; },
    estado:function(){ return curMin+'|'+curMax; }},
  dre:{nome:'DRE',draw:'drawDre',corpo:'dre-body',visao:true,ent:true,
    meses:function(){ return ymList(MINYM_DRE,MAXYM_DRE); },
    aplicar:function(e){ var f=afFaixa(e,MINYM_DRE,MAXYM_DRE); dMin=f[0]; dMax=f[1]; dEnt=e.ent; afSet('d-de',dMin); afSet('d-ate',dMax); drawDre(); return dMax; },
    estado:function(){ return dEnt+'|'+dMin+'|'+dMax; }},
  custofixo:{nome:'Custo fixo',draw:'drawCustoFixo',corpo:'cf-body',visao:true,ent:true,
    meses:function(){ var n=((window.CF&&CF.meses)||[]).length; return n?ymList(ymShift(MAXYM_DRE,-(n-1)),MAXYM_DRE):[]; },
    aplicar:function(e){ cfJan=afFaixa(e,0,MAXYM_DRE); cfEnt=e.ent; drawCustoFixo(); return cfJan[1]; },
    estado:function(){ return cfEnt+'|'+(cfJan||''); }},
  custofixo_mensal:{nome:'Custo fixo mensal',draw:'drawCustoFixoMensal',corpo:'cfm-body',visao:true,ent:true,
    meses:function(){ return (window.CFMENSAL&&CFMENSAL.yms)||[]; },
    aplicar:function(e){ var ms=(window.CFMENSAL&&CFMENSAL.yms)||[]; if(!ms.length) return null;
      var m=afProx(ms,e.mes); cfmEmp=e.ent==='DESIGN'?'LOJA':e.ent;
      cfmYm=e.visao==='ano'?('Y'+Math.floor(m/100)):m; cfmPacSel=null;
      afSet('cfm-emp',cfmEmp); afSet('cfm-mes',cfmYm); drawCustoFixoMensal(); return m; },
    estado:function(){ return cfmEmp+'|'+cfmYm; }},
  custosx:{nome:'CPV',draw:'drawCustosX',corpo:'custosx-body',visao:true,
    meses:function(){ return MINYM_CUSTOS?ymList(MINYM_CUSTOS,MAXYM_CUSTOS):[]; },
    aplicar:function(e){ if(!MINYM_CUSTOS) return null; var f=afFaixa(e,MINYM_CUSTOS,MAXYM_CUSTOS); cxMin=f[0]; cxMax=f[1];
      var a=ymShift(cxMax,-1); cxgMinA=cxgMaxA=(a>=MINYM_CUSTOS?a:cxMax);
      afSet('cx-de',cxMin); afSet('cx-ate',cxMax); drawCustosX(); return cxMax; },
    /* o comparativo A x B tambem entra: o "Comparar" do anexo muda o quadro que esta no ato */
    estado:function(){ return cxMin+'|'+cxMax+'|'+cxgMinA+'|'+cxgMinB; }},
  custos:{nome:'Custo de produção',draw:'drawCustos',corpo:'custos-body',visao:true,
    meses:function(){ return MINYM_CUSTOS?ymList(MINYM_CUSTOS,MAXYM_CUSTOS):[]; },
    aplicar:function(e){ if(!MINYM_CUSTOS) return null; var f=afFaixa(e,MINYM_CUSTOS,MAXYM_CUSTOS); cuMin=f[0]; cuMax=f[1];
      afSet('cu-de',cuMin); afSet('cu-ate',cuMax); drawCustos(); return cuMax; },
    estado:function(){ return cuMin+'|'+cuMax; }}
};
/* secoes sem dimensao de tempo: o selo explica por que nao mudam */
var AF_SELO={carteira:'Posição atual da carteira — não muda com o filtro do ato',
  carteira_dinamica:'Posição atual da carteira — não muda com o filtro do ato',
  evolutiva:'Série anual completa — não muda com o filtro do ato',
  resumo:'Visão geral do ano — não muda com o filtro do ato',
  divida:'Histórico da dívida — não muda com o filtro do ato',
  estudos:'Estudo — não muda com o filtro do ato'};
function afExiste(sec){ var A=AF_SEC[sec]; return !!(A && typeof window[A.draw]==='function' && $(sec)); }

var AF=[];                                       /* um registro por ato com filtro */
function afPreparar(){
  ATOS.forEach(function(A){
    var secs=[];
    A.itens.forEach(function(it){ if(!it.sub && (it.blk||it.abre||it.tudo) && secs.indexOf(it.sec)<0) secs.push(it.sec); });
    /* filtro de uma secao que nao tem grafico nem tabela neste ato nao comanda nada aqui: nao entra */
    A.itens.forEach(function(it){ if((it.filtro||it.filtroSel) && secs.indexOf(it.sec)<0) it._afPular=true; });
    var gov=secs.filter(afExiste);
    if(!gov.length) return;
    A.itens.forEach(function(it){ if((it.filtro||it.filtroSel) && gov.indexOf(it.sec)>=0) it._afPular=true; });
    AF.push({A:A,gov:gov,secs:secs,esperado:{},e:null});
  });
}
function afMontar(){
  ITENS.forEach(function(it){ if(it._afPular && it._slot) it._slot.classList.add('r55-pulado'); });
  AF.forEach(function(F){
    var A=F.A, sec=$('ato'+A.n); if(!sec) return;
    var meses=[]; F.gov.forEach(function(s){ (AF_SEC[s].meses()||[]).forEach(function(y){ if(meses.indexOf(y)<0) meses.push(y); }); });
    meses.sort(function(a,b){ return b-a; });
    var usa=function(k){ return F.gov.some(function(s){ return AF_SEC[s][k]; }); };
    F.e={mes:meses[0],visao:'ano',ent:'CONSOLIDADO',janela:12};
    var h='<div class="filterbar r55-af">'
      +'<div class="fb-custom"><span class="fb-t">Mês de referência:</span> <select class="r55-af-mes">'
      +meses.map(function(y){ return '<option value="'+y+'">'+esc(typeof mesLongo==='function'?mesLongo(y):String(y))+'</option>'; }).join('')+'</select></div>'
      +(usa('visao')?'<div class="fb-ent"><span class="fb-t">Visão:</span>'+Object.keys(AF_VIS).map(function(k){
          return '<button type="button" class="r55-afb" data-af="visao" data-v="'+k+'">'+AF_VIS[k]+'</button>'; }).join('')+'</div>':'')
      +(usa('ent')?'<div class="fb-ent"><span class="fb-t">Entidade:</span>'+Object.keys(AF_ENT).map(function(k){
          return '<button type="button" class="r55-afb" data-af="ent" data-v="'+k+'">'+AF_ENT[k]+'</button>'; }).join('')+'</div>':'')
      +(usa('janela')?'<div class="fb-custom"><span class="fb-t">Janela de vendas e arquitetos:</span> <select class="r55-af-jan">'
          +[6,12,24].map(function(n){ return '<option value="'+n+'">'+n+' meses até o mês</option>'; }).join('')+'</select></div>':'')
      +'<div class="r55-af-nota"></div></div>';
    var sl=document.createElement('div'); sl.className='ato-slot r55-af-slot'; sl.setAttribute('data-origem','ato:filtro');
    sl.innerHTML=h;
    var cab=sec.querySelector(':scope > .ato-head');
    sec.insertBefore(sl,cab?cab.nextSibling:sec.firstChild);
    F.bar=sl.querySelector('.r55-af');
    F.bar.querySelector('.r55-af-mes').addEventListener('change',function(ev){ F.e.mes=+ev.target.value; afAplicar(F); });
    var jan=F.bar.querySelector('.r55-af-jan'); if(jan){ jan.value='12'; jan.addEventListener('change',function(ev){ F.e.janela=+ev.target.value; afAplicar(F); }); }
    F.bar.addEventListener('click',function(ev){
      var b=ev.target.closest('.r55-afb'); if(b){ F.e[b.dataset.af]=b.dataset.v; afAplicar(F); return; }
      if(ev.target.closest('.r55-af-reaplicar')) afAplicar(F);
    });
    /* selo nos blocos das secoes que nao seguem mes */
    A.itens.forEach(function(it){
      if(it.sub || !it._slot || it._afPular || !AF_SELO[it.sec] || it.abre) return;
      it._slot.setAttribute('data-r55-selo',AF_SELO[it.sec]);
    });
    afAplicar(F);
  });
}
var afAplicando=null;
function afAplicar(F){
  var e=F.e, fim={};
  F.gov.forEach(function(s){
    afAplicando='ato'+F.A.n;
    try{ fim[s]=AF_SEC[s].aplicar(e); }catch(err){ if(window.console) console.warn('filtro do ato · '+s+':',err); }
    afAplicando=null;
    try{ F.esperado[s]=AF_SEC[s].estado(); }catch(err){}
  });
  F.fim=fim; afPintar(F);
  /* os outros atos que dividem secao com este podem ter ficado desatualizados */
  AF.forEach(function(G){ if(G!==F) afPintar(G); });
}
function afPintar(F){
  if(!F.bar) return;
  var e=F.e, sel=F.bar.querySelector('.r55-af-mes'); if(sel) sel.value=String(e.mes);
  F.bar.querySelectorAll('.r55-afb').forEach(function(b){ b.classList.toggle('on',String(e[b.dataset.af])===b.dataset.v); });
  var lim=[], fora=[];
  F.gov.forEach(function(s){
    var f=F.fim&&F.fim[s];
    if(f && f<e.mes && typeof ymLab==='function') lim.push(AF_SEC[s].nome+' até '+ymLab(f).toLowerCase());
    if(f && f>e.mes && typeof ymLab==='function') lim.push(AF_SEC[s].nome+' só a partir de '+ymLab(f).toLowerCase());
    var atual=''; try{ atual=AF_SEC[s].estado(); }catch(err){}
    if(F.esperado[s]!==undefined && atual!==F.esperado[s]) fora.push(AF_SEC[s].nome);
  });
  var n=F.bar.querySelector('.r55-af-nota'), h='';
  if(lim.length) h+='<span>Dados disponíveis: '+esc(lim.join(' · '))+'.</span>';
  if(fora.length) h+='<span class="r55-af-alerta">'+esc(fora.join(', '))+(fora.length>1?' foram alterados':' foi alterado')
    +' fora deste filtro (no anexo ou em outro ato). <button type="button" class="r55-af-reaplicar">Reaplicar o filtro do ato</button></span>';
  n.innerHTML=h;
}
function afNotas(){ AF.forEach(afPintar); }
/* controles que atualizam um quadro no lugar, sem redesenhar a secao (o "Comparar" do CPV), tambem
   podem deixar o ato fora do filtro: os avisos sao recalculados depois de qualquer clique ou troca */
var afPend=false;
function afAgendar(){ if(afPend||!AF.length) return; afPend=true; setTimeout(function(){ afPend=false; afNotas(); },60); }
document.addEventListener('click',afAgendar,true);
document.addEventListener('change',afAgendar,true);

/* ---------- 11) [app] redesenho sem identificador repetido ----------
   O filtro de uma secao reescreve o corpo dela; logo em seguida o app.js liga os controles novos
   procurando por id (Comparar do CPV, barras do RFV, busca de produto...). Enquanto a copia antiga
   do bloco ainda esta num ato, o id existe duas vezes e o documento devolve a antiga — o controle
   novo fica sem acao. Aqui, antes do redesenho, as copias que vieram daquele corpo saem do ato;
   depois, os blocos novos voltam na hora. Bloco que o redesenho nao recria (ex.: a mini-DRE de uma
   entidade sem ponto de equilibrio) deixa um aviso em vez da copia antiga, que mostraria outro filtro. */
function envolverRedesenhos(){
  Object.keys(AF_SEC).forEach(function(sec){
    var D=AF_SEC[sec], orig=window[D.draw];
    if(typeof orig!=='function' || orig._r55) return;
    var novo=function(){
      var tirados=[];
      ITENS.forEach(function(it){
        var sl=it._slot; if(!sl || it.filtro || it.tudo) return;
        /* o proprio corpo (#cf-body...) fica: quando ele tem um bloco so, o marcador o leva inteiro para o
           ato, e o redesenho escreve nele ali mesmo — tira-lo deixaria a secao sem onde desenhar */
        var nos=filhos(sl).filter(function(n){ return n.getAttribute && n.getAttribute('data-r55-corpo')===D.corpo
          && n.id!==D.corpo && !(n.querySelector && n.querySelector('#'+D.corpo)); });
        if(!nos.length) return;
        nos.forEach(function(n){ sl.removeChild(n); }); tirados.push(sl);
      });
      try{ return orig.apply(this,arguments); }
      finally{
        relocar();
        tirados.forEach(function(sl){ if(sl.children.length) return;
          var d=document.createElement('div'); d.className='r55-semdado';
          d.textContent='Este quadro não existe para a seleção atual.'; sl.appendChild(d); });
        esconderVazias(); afNotas();
      }
    };
    novo._r55=true;
    window[D.draw]=novo;
  });
}

/* ---------- partida ---------- */
function iniciar(){
  if(!montarEsqueleto()) return;
  afPreparar();                                  /* [app] antes de mover: as barras das secoes do filtro do ato ficam na origem */
  relocar(); esconderVazias(); preencherNotas();
  montarMenu(); spyAtos(); ligarParadas(); remendarEscopos(); ajustarFerramentas();
  envolverRedesenhos(); afMontar();              /* [app] redesenho sem id repetido; o filtro de cada ato */
  if(window.INSRT) document.querySelectorAll('section.ato').forEach(function(s){
    try{ INSRT.mount(s); }catch(e){} });

  /* os filtros recriam os blocos na origem; o observador traz cada um de volta.
     Mesmo desenho do setupBlocos() do app.js: sai do ciclo com setTimeout e nao
     realimenta, porque quem ja esta no ato nao e encontrado na origem. */
  var main=$('main'), pend=false;
  new MutationObserver(function(){ if(pend) return; pend=true;
    setTimeout(function(){ pend=false; relocar(); esconderVazias(); preencherNotas(); },0);
  }).observe(main,{childList:true,subtree:true});
}

if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',iniciar);
else iniciar();

})();
