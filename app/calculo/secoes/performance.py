# -*- coding: utf-8 -*-
"""Performance Comercial — porte do cálculo de renderPerformance(): o metasCalc inteiro vai no
payload e o desenho monta KPIs, gráficos e tabelas a partir dele."""
from ..metas import metas_calc
from .ytd import mes_ref


def calcular(C, params=None):
    fim = mes_ref(C, params)
    M = metas_calc(C, fim)
    anos = C.anos_fechados(C.ano_v)
    base = {'M': M, 'anoV': C.ano_v, 'anosSaz0': anos[0] if anos else None, 'fim': fim}
    METAS = C.blob('METAS')
    if not M and METAS and METAS.get('yms') and fim < METAS['yms'][0]:
        base['fora'] = {'de': METAS['yms'][0], 'ate': METAS['yms'][-1]}     # mês de referência antes do ano da meta
    # cada bloco leva a SUA cópia: o bloco é a unidade de permissão e não pode dividir o objeto
    return {'performance.abertura': dict(base), 'perf-acum': dict(base), 'perf-mes': dict(base)}
