# -*- coding: utf-8 -*-
"""O filtro do ato da reunião: cada seção que ele comanda aceita o mês de referência (e o recorte de meses),
e o padrão — sem parâmetro — continua igual ao Kit. A versão da reunião para perfil parcial carrega a DRE
no padrão da empresa e recebe as faixas de meses de cada base."""
import os

import pytest

from conftest import criar_usuario, entrar, post

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COMP = os.path.join(RAIZ, 'data', 'competencias', '2026-07')
pytestmark = pytest.mark.skipif(not os.path.isdir(COMP), reason='competência 2026-07 não importada nesta máquina')


@pytest.fixture
def app(tmp_path, monkeypatch):
    monkeypatch.setenv('APP55_ADMIN_LOGIN', 'admin')
    monkeypatch.setenv('APP55_ADMIN_SENHA', 'Inicial12345')
    from app import criar_app
    return criar_app({'TESTING': True, 'DATA_DIR': str(tmp_path), 'DB_PATH': str(tmp_path / 't.db'),
                      'SECRET_KEY': 't', 'COMPETENCIAS_DIR': os.path.join(RAIZ, 'data', 'competencias')})


def _api(c, secao, **params):
    q = '&'.join('%s=%s' % kv for kv in params.items())
    r = c.get('/api/biblioteca/%s?comp=2026-07%s' % (secao, ('&' + q) if q else ''))
    assert r.status_code == 200, r.status_code
    return r.get_json()


def test_ytd_e_performance_seguem_o_mes(app, admin):
    padrao = _api(admin, 'ytd')
    assert _api(admin, 'ytd', fim=202607) == padrao                  # sem mudança no padrão
    abril = _api(admin, 'ytd', fim=202604)
    assert abril['ytd.abertura']['mLab'] == 'Abr' and abril['ytd-linha']['labels'][-1] == 'Abr'
    assert len(abril['ytd-linha']['serieB']) == 4
    dez = _api(admin, 'ytd', fim=202512)                               # ano anterior: YTD 2025 × 2024
    assert dez['ytd.abertura']['Y1'] == 2025 and dez['ytd.abertura']['Y0'] == 2024
    assert _api(admin, 'ytd', fim=209912)['ytd.abertura']['fim'] == padrao['ytd.abertura']['fim']   # não passa do fim
    perf = _api(admin, 'performance', fim=202604)['perf-acum']
    assert perf['M']['fim'] == 202604
    antes = _api(admin, 'performance', fim=202412)                    # antes do ano da meta: aviso, sem gráfico
    assert antes['perf-acum']['M'] is None and antes['perf-acum']['fora']['de'] // 100 == 2026


def test_vendas_e_arquitetos_terminam_a_janela_no_mes(app, admin):
    for secao in ('vendas', 'arquitetos'):
        p = _api(admin, secao, janela=12, fim=202603)
        assert p[secao + '.abertura']['fim'] == 202603
        assert p != _api(admin, secao, janela=12)
    det = admin.get('/api/biblioteca/arquitetos/detalhe/segmento?comp=2026-07&janela=12&seg=Campe%C3%B5es&fim=202603')
    assert det.status_code == 200


def test_custo_fixo_recorta_os_meses(app, admin):
    todos = _api(admin, 'custofixo')['cf-cat']
    assert len(todos['meses']) == 12 and not todos.get('recorte')
    tres = _api(admin, 'custofixo', de=202605, ate=202607)['cf-cat']
    assert tres['recorte'] and tres['meses'] == todos['meses'][-3:]
    assert all(len(v) == 3 for v in tres['cats'].values())
    assert _api(admin, 'custofixo', de=201901, ate=201912)['cf-cat']['vazio']


def test_reuniao_parcial_carrega_a_dre_padrao_e_as_faixas(app, admin):
    prov = criar_usuario(app, admin, 'lojafiltro', ['loja'])
    c = app.test_client()
    entrar(c, 'lojafiltro', prov)
    post(c, '/trocar-senha', new_password='LojaFiltro2026ab', confirm_password='LojaFiltro2026ab')
    html = c.get('/apresentacao/2026-07').get_data(as_text=True)
    assert 'A reunião de' in html or 'id="palco"' in html
    assert '"_faixas"' in html
    if 'relatorio/secoes/dre.js' in html:                              # com DRE no roteiro, o componente vem junto
        assert 'relatorio/dredin.js' in html
