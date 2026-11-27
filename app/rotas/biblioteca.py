# -*- coding: utf-8 -*-
"""Biblioteca: o relatório por tópico, calculado no servidor e desenhado pelo código do Kit.

    /biblioteca/<secao>                    página (payload inicial embutido)
    /api/biblioteca/<secao>                payload recalculado com filtros (?comp=&ym=...)
    /api/biblioteca/<secao>/detalhe/<nome> detalhamento (exige o recurso 'detalhar')

Toda resposta passa pelo mesmo filtro: só sai bloco que o perfil pode ver."""
import json

from flask import Blueprint, abort, current_app, g, jsonify, render_template, request

from .. import calculo
from .. import catalogo as C
from .. import comentarios as M
from .. import navegacao
from .. import destaques as D
from ..calculo import competencia as comp_mod
from ..seguranca import usuarios as U

bp = Blueprint('biblioteca', __name__)

PARAMS_PERMITIDOS = {'dd_un', 'dd_ano', 'ym', 'de', 'ate', 'ent', 'janela', 'cli', 'seg', 'grupo', 'cat', 'ped', 'status', 'emp', 'dim', 'pac', 'seg', 'vend', 'grp', 'cxa', 'cxb', 'cbde', 'cbate',
                      'nzcod', 'nza', 'nzb', 'nzida', 'nzidb', 'pccod', 'pcid', 'pcde', 'pcate', 'extras',
                      'fim'}   # fim: mês de referência do filtro do ato da reunião (YTD, performance, vendas, arquitetos)


def _contexto(secao):
    if secao not in C.SECAO:
        abort(404)
    pode = lambda bid: U.pode(g.usuario, 'bloco:' + bid)
    if not any(pode(b['id']) for b in C.blocos_da_secao(secao)):
        abort(403)
    comps = comp_mod.disponiveis(current_app.config)
    comp = request.args.get('comp') or (comps[-1] if comps else None)
    if comp not in comps:
        abort(404)
    params = {k: v[:40] for k, v in request.args.items() if k in PARAMS_PERMITIDOS}
    return pode, comp, comp_mod.carregar(current_app.config, comp), params


def _com_destaques(dados, secao, pode, params, payloads):
    """Pendura em cada bloco os destaques dele (regra que lê bloco negado não vem)."""
    if payloads is None:
        return None
    for bloco, mapa in D.para_secao(dados, secao, params, pode).items():
        if bloco in payloads:
            payloads[bloco].setdefault('_ins', {}).update(mapa)
    return payloads


@bp.route('/biblioteca/<secao>')
def secao(secao):
    pode, comp, dados, params = _contexto(secao)
    payloads = _com_destaques(dados, secao, pode, params,
                              calculo.payloads_da_secao(dados, secao, pode, params))
    if payloads is None:
        return render_template('biblioteca_pendente.html', secao=C.SECAO[secao]), 200
    # o JSON vai dentro de <script type="application/json">: fechar a tag cedo é o único risco
    corpo = json.dumps(payloads, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
    recursos = [r[0] for r in C.RECURSOS if U.pode(g.usuario, 'recurso:' + r[0])]
    # o comentário da área mora em cima do dado: cada gráfico ou tabela da seção traz o seu estado
    # (ou o botão para escrever). Sem mês aberto e sem nada aprovado, a camada não existe.
    blocos = [b['id'] for b in C.blocos_da_secao(secao) if not b.get('so_apresentacao')]
    # no "ver como perfil" a tela é a da área (é assim que o administrador testa); gravar é que não pode
    cmt = M.camada(comp, g.usuario, blocos, ver_como=bool(g.get('ver_como')))
    # prévia (Pilotar a reunião): só o item pedido, sem barra nem camada de comentário
    previa = request.args.get('previa', '')[:80]
    if previa:
        cmt = None
    return render_template('biblioteca.html', secao=C.SECAO[secao], comp=comp, payload=corpo,
                           recursos=json.dumps(recursos), cmt=cmt, nav=navegacao.barra(g.usuario, secao), previa=previa)


@bp.route('/api/biblioteca/<secao>')
def api_secao(secao):
    pode, comp, dados, params = _contexto(secao)
    payloads = _com_destaques(dados, secao, pode, params,
                              calculo.payloads_da_secao(dados, secao, pode, params))
    if payloads is None:
        abort(404)
    return jsonify(payloads)


@bp.route('/api/biblioteca/<secao>/detalhe/<nome>')
def api_detalhe(secao, nome):
    pode, comp, dados, params = _contexto(secao)
    det = calculo.DETALHES.get((secao, nome))
    if det is None:
        abort(404)
    bloco, funcao = det
    if not pode(bloco) or not U.pode(g.usuario, 'recurso:detalhar'):
        abort(403)
    try:
        return jsonify(funcao(dados, params))
    except (KeyError, ValueError, TypeError):
        abort(400)
