# -*- coding: utf-8 -*-
"""A apresentação da reunião é o documento do Kit, idêntico ao aprovado — e só vai para quem vê tudo.

O Kit é gerado byte a byte igual ao aprovado. Ao servir, uma troca só: o atos.js do Kit vira o
atos_app.js (o roteiro pilotado na aplicação). Fora dessa troca, o documento é o aprovado."""
import io
import json
import os
import shutil

import pytest

from conftest import criar_usuario, entrar, post

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REAL = os.path.join(RAIZ, 'data', 'competencias', '2026-07')
GABARITO = r'C:\Scripts\Kit_Relatorio_Vendas_DRE_55Design\_referencia\gabarito\2026-07\relatorio_atos.html'
pytestmark = pytest.mark.skipif(not (os.path.isdir(REAL) and os.path.exists(GABARITO)),
                                reason='sem a competência 2026-07 ou o gabarito nesta máquina')


@pytest.fixture
def app(tmp_path, monkeypatch):
    monkeypatch.setenv('APP55_ADMIN_LOGIN', 'admin')
    monkeypatch.setenv('APP55_ADMIN_SENHA', 'Inicial12345')
    shutil.copytree(REAL, str(tmp_path / 'competencias' / '2026-07'))
    from app import criar_app
    return criar_app({'TESTING': True, 'DATA_DIR': str(tmp_path), 'DB_PATH': str(tmp_path / 't.db'),
                      'SECRET_KEY': 't', 'COMPETENCIAS_DIR': str(tmp_path / 'competencias')})


def _aprovado():
    return io.open(GABARITO, 'rb').read().decode('utf-8')


def _sem_a_troca(html):
    """O documento servido com o script do roteiro devolvido ao atos.js do Kit e sem o painel ao vivo."""
    from app.apresentacao import kit_atos
    if '<style id="exportar-55-css">' in html:        # a camada de exportação (Excel/PDF) entra depois do Kit
        i = html.index('<style id="exportar-55-css">')
        html = html[:i] + html[html.index('</script>', html.index('<script id="exportar-55">')) + len('</script>'):]
    if '<script>window.ENC_55=' in html:
        html = html[:html.index('<script>window.ENC_55=')] + html[html.rindex('</body>'):]
    ini = html.index('<script>window.ROTEIRO_55=')
    fim = html.index('</script>', html.index('</script>', ini) + 9) + len('</script>')
    atos_kit = io.open(os.path.join(kit_atos.PASTA_KIT, 'atos.js'), encoding='utf-8').read()
    return html[:ini] + '<script>' + atos_kit + '</script>' + html[fim:]


def _roteiro(html):
    ini = html.index('window.ROTEIRO_55=') + len('window.ROTEIRO_55=')
    return json.JSONDecoder().raw_decode(html[ini:])[0]


def test_o_kit_gerado_e_byte_a_byte_o_aprovado(app):
    from app.apresentacao import kit_atos
    with app.app_context():
        assert io.open(kit_atos.obter('2026-07'), 'rb').read() == io.open(GABARITO, 'rb').read()


def test_quem_ve_tudo_recebe_o_aprovado_com_o_roteiro(app, admin):
    r = admin.get('/apresentacao/2026-07')
    assert r.status_code == 200 and r.mimetype == 'text/html'
    assert 'no-store' in r.headers['Cache-Control']
    html = r.get_data(as_text=True)
    assert _sem_a_troca(html) == _aprovado(), 'fora do roteiro, a apresentação tem de ser a aprovada'
    rot = _roteiro(html)
    assert [a['t'] for a in rot['atos']][:2] == ['De onde viemos', 'O que já está vendido']
    assert rot['atos'][0]['cortina'] is True
    assert len(rot['atos']) == 5                        # o Ato 6 nasce desligado: é montado mês a mês
    # o anexo não repete o que está nos atos — nem o quadro equivalente de outra seção
    assert 'cd-status' in rot['ocultar'] and 'ce-status' in rot['ocultar'] and 'cu-retrabalho' in rot['ocultar']
    # nem os cartões e pontos de leitura do Sumário que os atos já mostram
    rep = {(r['sec'], r.get('kpi') or r.get('leitura')) for r in rot['repetidos']}
    assert ('resumo', 'Faturamento 2025 · DRE') in rep and ('resumo', 'Crescimento forte até 2025') in rep
    assert ('performance', 'Realizado · acumulado') in rep
    # a reunião ao vivo traz o painel de encaminhamentos; o arquivo para levar, não
    assert 'window.ENC_55=' in html
    assert 'window.ENC_55=' not in admin.get('/apresentacao/2026-07/baixar').get_data(as_text=True)


def test_quem_ve_parte_nao_recebe_os_dados_inteiros(app, admin):
    prov = criar_usuario(app, admin, 'lojaatos', ['loja'])
    c = app.test_client()
    entrar(c, 'lojaatos', prov)
    post(c, '/trocar-senha', new_password='LojaAtos2026ab', confirm_password='LojaAtos2026ab')
    corpo = c.get('/apresentacao/2026-07').get_data(as_text=True)
    assert 'window.DATA=' not in corpo and 'A reunião de' in corpo      # a versão filtrada pelo perfil
    assert c.get('/apresentacao/2026-07/baixar').status_code == 403


def test_baixar_entrega_o_mesmo_documento(app, admin):
    r = admin.get('/apresentacao/2026-07/baixar')
    assert r.status_code == 200 and 'attachment' in r.headers['Content-Disposition']
    ao_vivo = admin.get('/apresentacao/2026-07').get_data(as_text=True)
    painel = ao_vivo[ao_vivo.index('<script>window.ENC_55='):ao_vivo.rindex('</body>')]
    assert r.get_data(as_text=True) == ao_vivo.replace(painel, '')


def _pilotar(c, **corpo):
    from conftest import csrf
    return c.post('/apresentacao/2026-07/pilotar', json=corpo, headers={'X-CSRF-Token': csrf(c)})


def test_pilotar_rascunho_so_vale_depois_de_gerar(app, admin):
    assert admin.get('/apresentacao/2026-07/pilotar').status_code == 200
    atos = json.loads(admin.get('/apresentacao/2026-07/pilotar').get_data(as_text=True)
                      .split('id="pl-dados">')[1].split('</script>')[0])['atos']
    # o Ato 6 é ligado, muda de título e recebe o gráfico anual, que sai do Ato 1
    assert atos[5]['ativo'] is False
    atos[0]['itens'] = [it for it in atos[0]['itens'] if it.get('blk') != 'ev-anual']
    atos[5]['itens'].append({'sec': 'evolutiva', 'blk': 'ev-anual'})
    atos[5]['t'], atos[5]['ativo'] = 'Para onde vamos', True
    r = _pilotar(admin, acao='salvar', atos=atos)
    assert r.status_code == 200 and r.get_json()['estado']['pendente']
    rot = _roteiro(admin.get('/apresentacao/2026-07').get_data(as_text=True))
    assert len(rot['atos']) == 5                                       # rascunho não muda a reunião
    assert _pilotar(admin, acao='gerar').status_code == 200
    rot = _roteiro(admin.get('/apresentacao/2026-07').get_data(as_text=True))
    assert rot['atos'][5]['t'] == 'Para onde vamos'
    assert rot['atos'][5]['itens'] == [{'sec': 'evolutiva', 'blk': 'ev-anual'}]
    # desligar um ato do meio renumera os seguintes, sem buraco
    atos[1]['ativo'] = False
    _pilotar(admin, acao='salvar', atos=atos)
    _pilotar(admin, acao='gerar')
    rot = _roteiro(admin.get('/apresentacao/2026-07').get_data(as_text=True))
    assert [a['n'] for a in rot['atos']] == [1, 2, 3, 4, 5] and rot['atos'][1]['t'] == 'O mês'
    assert 'pe-cart' not in rot['ocultar']                             # o gráfico do ato desligado volta ao anexo
    # voltar ao padrão é um rascunho: vale quando gerar
    assert _pilotar(admin, acao='padrao').get_json()['estado']['pendente']
    _pilotar(admin, acao='gerar')
    assert len(_roteiro(admin.get('/apresentacao/2026-07').get_data(as_text=True))['atos']) == 5


def _gravar_roteiro(app, comp, titulo, extra=None):
    """Um roteiro já gerado em outra competência: o padrão com o primeiro ato renomeado."""
    from app.apresentacao import atos as A
    from app.db import get_db
    with app.app_context():
        atos = A.padrao()
        atos[0]['t'] = titulo
        if extra:
            atos[0]['itens'].append(extra)
        txt = json.dumps(atos, ensure_ascii=False)
        db = get_db()
        db.execute('INSERT INTO apresentacao_roteiro (competencia, rascunho, gerado, atualizado_em, gerado_em, gerado_por) '
                   "VALUES (?, ?, ?, '2026-06-30T10:00:00', '2026-06-30T10:00:00', 'controladoria')", (comp, txt, txt))
        db.commit()
        return txt


def _rascunho(c):
    return json.loads(c.get('/apresentacao/2026-07/pilotar').get_data(as_text=True).split('id="pl-dados">')[1].split('</script>')[0])['atos']


def test_competencia_nova_herda_o_roteiro_da_anterior(app, admin):
    _gravar_roteiro(app, '2026-05', 'Roteiro de maio')
    junho = _gravar_roteiro(app, '2026-06', 'Roteiro de junho')
    _gravar_roteiro(app, '2026-08', 'Roteiro de agosto')               # posterior: não serve de herança
    rot = _roteiro(admin.get('/apresentacao/2026-07').get_data(as_text=True))
    assert rot['atos'][0]['t'] == 'Roteiro de junho'                   # a anterior mais recente, sem precisar gerar
    pg = admin.get('/apresentacao/2026-07/pilotar').get_data(as_text=True)
    assert 'o roteiro de 2026-06' in pg and 'Trazer roteiro de' in pg
    assert _rascunho(admin)[0]['t'] == 'Roteiro de junho'              # e é dele que o rascunho parte
    # mexer no mês novo não muda a origem
    atos = _rascunho(admin)
    atos[0]['t'] = 'Julho'
    _pilotar(admin, acao='salvar', atos=atos)
    _pilotar(admin, acao='gerar')
    assert _roteiro(admin.get('/apresentacao/2026-07').get_data(as_text=True))['atos'][0]['t'] == 'Julho'
    from app.db import get_db
    with app.app_context():
        assert get_db().execute("SELECT gerado FROM apresentacao_roteiro WHERE competencia='2026-06'").fetchone()[0] == junho


def test_trazer_roteiro_de_outra_competencia_vira_rascunho(app, admin):
    _gravar_roteiro(app, '2026-04', 'Roteiro de abril')
    _gravar_roteiro(app, '2026-06', 'Roteiro de junho')
    r = _pilotar(admin, acao='trazer', origem='2026-04')
    assert r.status_code == 200 and r.get_json()['estado']['pendente'] and r.get_json()['fora'] == 0
    assert r.get_json()['atos'][0]['t'] == 'Roteiro de abril'
    rot = _roteiro(admin.get('/apresentacao/2026-07').get_data(as_text=True))
    assert rot['atos'][0]['t'] == 'Roteiro de junho'                   # a reunião só muda quando gerar
    _pilotar(admin, acao='gerar')
    assert _roteiro(admin.get('/apresentacao/2026-07').get_data(as_text=True))['atos'][0]['t'] == 'Roteiro de abril'
    # competência sem roteiro gerado (ou a própria) não serve de origem
    assert _pilotar(admin, acao='trazer', origem='2025-01').status_code == 400
    assert _pilotar(admin, acao='trazer', origem='2026-07').status_code == 400


def test_bloco_que_nao_existe_mais_fica_de_fora_sem_quebrar_o_roteiro(app, admin):
    _gravar_roteiro(app, '2026-06', 'Roteiro de junho', extra={'sec': 'dre', 'blk': 'bloco-que-saiu'})
    rot = _roteiro(admin.get('/apresentacao/2026-07').get_data(as_text=True))
    assert rot['atos'][0]['t'] == 'Roteiro de junho'                   # a herança aproveita o resto
    r = _pilotar(admin, acao='trazer', origem='2026-06')
    assert r.status_code == 200 and r.get_json()['fora'] == 1
    assert all(it.get('blk') != 'bloco-que-saiu' for a in r.get_json()['atos'] for it in a['itens'])


def test_pilotar_recusa_roteiro_invalido(app, admin):
    r = _pilotar(admin, acao='salvar', atos=[{'t': 'A', 'itens': [{'sec': 'dre', 'blk': 'nao-existe'}]}])
    assert r.status_code == 400 and 'bloco' in r.get_json()['erro']
    dup = [{'t': 'A', 'itens': [{'sec': 'dre', 'blk': 'dre-ponte'}]}, {'t': 'B', 'itens': [{'sec': 'dre', 'blk': 'dre-ponte'}]}]
    assert _pilotar(admin, acao='salvar', atos=dup).status_code == 400
    sel = [{'t': 'A', 'itens': [{'sec': 'dre', 'filtroSel': 'body'}]}]
    assert _pilotar(admin, acao='salvar', atos=sel).status_code == 400


def test_pilotar_e_permissao_do_perfil(app, admin):
    prov = criar_usuario(app, admin, 'lojapilota', ['loja'])
    c = app.test_client()
    entrar(c, 'lojapilota', prov)
    post(c, '/trocar-senha', new_password='LojaPilota2026ab', confirm_password='LojaPilota2026ab')
    assert c.get('/apresentacao/2026-07/pilotar').status_code == 403
    assert _pilotar(c, acao='gerar').status_code == 403
    # a Controladoria tem o recurso "Pilotar a apresentação" no perfil
    prov = criar_usuario(app, admin, 'ctrlpilota', ['controladoria'])
    c = app.test_client()
    entrar(c, 'ctrlpilota', prov)
    post(c, '/trocar-senha', new_password='CtrlPilota2026ab', confirm_password='CtrlPilota2026ab')
    assert c.get('/apresentacao/2026-07/pilotar').status_code == 200
    # o recurso aparece na tela de perfil, no grupo "Reunião do mês"
    from app.db import get_db
    with app.app_context():
        pid = get_db().execute("SELECT id FROM perfis WHERE codigo='controladoria'").fetchone()['id']
    tela = admin.get('/admin/perfis/%d' % pid).get_data(as_text=True)
    assert 'Pilotar a apresentação' in tela and 'Reunião do mês' in tela


def test_comentario_escolhido_para_a_reuniao_aparece_nela(app, admin):
    from app.db import get_db
    with app.app_context():
        con = get_db()
        con.execute("INSERT OR IGNORE INTO competencias (codigo, status, criada_em, criada_por) "
                    "VALUES ('2026-07', 'disponibilizada', '2026-08-01', 'teste')")
        con.execute("INSERT INTO comentarios (competencia, bloco, area, texto, status, na_apresentacao, criado_em, "
                    "atualizado_em) VALUES ('2026-07','cx-mensal','controladoria','Alta da matéria-prima.','aprovado',1,"
                    "'2026-08-02','2026-08-02')")
        con.commit()
    html = admin.get('/apresentacao/2026-07').get_data(as_text=True)
    ini = html.index('window.CMT_REUNIAO=') + len('window.CMT_REUNIAO=')
    cmt = json.JSONDecoder().raw_decode(html[ini:])[0]
    assert cmt == {'cx-mensal': [{'area': 'Controladoria', 'texto': 'Alta da matéria-prima.'}]}


def test_kit_mexido_para_a_geracao(app, tmp_path, monkeypatch):
    from app.apresentacao import kit_atos
    copia = tmp_path / 'kit'
    shutil.copytree(kit_atos.PASTA_KIT, str(copia))
    with open(str(copia / 'app.js'), 'a', encoding='utf-8') as f:
        f.write('\n// ajuste à mão\n')
    monkeypatch.setattr(kit_atos, 'PASTA_KIT', str(copia))
    with pytest.raises(RuntimeError):
        kit_atos.conferir_manifesto()


def test_a_reuniao_traz_o_excel_por_tabela_e_o_pdf_e_a_lista_oferece_os_tres_formatos(app, admin):
    html = admin.get('/apresentacao/2026-07').get_data(as_text=True)
    assert 'window.EXPORTAR_55={"comp":"2026-07","pode":true}' in html
    assert 'function baixarReuniao' in html and '@page{size:A4 portrait' in html
    lista = admin.get('/apresentacao/').get_data(as_text=True)
    assert 'Baixar o HTML' in lista and 'Baixar o PDF' in lista and 'Baixar o Excel' in lista
    assert 'acao=pdf' in lista and 'acao=excel' in lista
    baixada = admin.get('/apresentacao/2026-07/baixar').get_data(as_text=True)
    assert 'window.EXPORTAR_55=' in baixada             # o arquivo para levar também exporta, sem a aplicação
