"""OCinePresta? servidor local e atualização dos filmes em cartaz.

    python main.py             abre o site em http://localhost:8000
    python main.py atualizar   baixa os filmes em cartaz no Brasil (TMDB)

A chave do TMDB vem da variável de ambiente TMDB_API_KEY ou do arquivo .env.
Ela nunca é gravada na pasta site/, que é pública.
"""

import json
import os
import sys
from datetime import date
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

RAIZ = Path(__file__).resolve().parent
SITE = RAIZ / "site"
ARQUIVO_FILMES = SITE / "dados" / "filmes.json"
API = "https://api.themoviedb.org/3"
PAGINAS = 2


def ler_chave():
    chave = os.environ.get("TMDB_API_KEY", "").strip()
    env = RAIZ / ".env"
    if not chave and env.exists():
        for linha in env.read_text(encoding="utf-8-sig").splitlines():
            nome, _, valor = linha.partition("=")
            if nome.strip() == "TMDB_API_KEY":
                chave = valor.strip().strip("\"'")
    return chave


def consultar(caminho, chave, **parametros):
    parametros["language"] = "pt-BR"
    cabecalhos = {"Accept": "application/json"}
    # O TMDB oferece uma chave curta (v3) e um token longo (v4). Os dois servem.
    if chave.startswith("eyJ"):
        cabecalhos["Authorization"] = f"Bearer {chave}"
    else:
        parametros["api_key"] = chave
    pedido = Request(f"{API}{caminho}?{urlencode(parametros)}", headers=cabecalhos)
    with urlopen(pedido, timeout=20) as resposta:
        return json.load(resposta)


def montar_filme(bruto, generos, status):
    cartaz = bruto.get("poster_path")
    return {
        "id": f"tmdb-{bruto['id']}",
        "titulo": bruto["title"],
        "sinopse": bruto.get("overview") or "",
        "generos": [generos[g] for g in bruto.get("genre_ids", []) if g in generos],
        "estreia": bruto.get("release_date") or "",
        "cartaz": f"https://image.tmdb.org/t/p/w342{cartaz}" if cartaz else "",
        "status": status,
    }


def baixar_filmes(chave):
    generos = {
        g["id"]: g["name"] for g in consultar("/genre/movie/list", chave)["genres"]
    }
    hoje = date.today().isoformat()
    filmes = {}
    for lista, status in (("now_playing", "cartaz"), ("upcoming", "breve")):
        for pagina in range(1, PAGINAS + 1):
            dados = consultar(f"/movie/{lista}", chave, region="BR", page=pagina)
            for bruto in dados["results"]:
                filme = montar_filme(bruto, generos, status)
                # "upcoming" às vezes traz filmes que já estrearam.
                if status == "breve" and filme["estreia"] <= hoje:
                    continue
                filmes.setdefault(filme["id"], filme)
            if pagina >= dados["total_pages"]:
                break
    return list(filmes.values())


def atualizar():
    chave = ler_chave()
    if not chave:
        sys.exit("Falta a chave TMDB_API_KEY. Veja o passo a passo no README.md.")
    try:
        filmes = baixar_filmes(chave)
    except HTTPError as erro:
        dica = " Confira a chave." if erro.code == 401 else ""
        sys.exit(f"O TMDB respondeu com erro {erro.code}.{dica}")
    except URLError as erro:
        sys.exit(f"Sem conexão com o TMDB: {erro.reason}")
    if not filmes:
        sys.exit("O TMDB não devolveu nenhum filme. A lista atual foi mantida.")
    conteudo = {
        "fonte": "tmdb",
        "atualizado": date.today().isoformat(),
        "filmes": filmes,
    }
    ARQUIVO_FILMES.write_text(
        json.dumps(conteudo, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(f"{len(filmes)} filmes salvos em {ARQUIVO_FILMES.relative_to(RAIZ)}")


class Tratador(SimpleHTTPRequestHandler):
    def end_headers(self):
        # Sem isto, o navegador pode misturar arquivos antigos com novos.
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


def servir(porta=8000):
    tratador = partial(Tratador, directory=str(SITE))
    with ThreadingHTTPServer(("127.0.0.1", porta), tratador) as servidor:
        print(f"OCinePresta? em http://localhost:{porta}  (Ctrl+C para sair)")
        try:
            servidor.serve_forever()
        except KeyboardInterrupt:
            print("\nFim da sessão.")


if __name__ == "__main__":
    comando = sys.argv[1] if len(sys.argv) > 1 else "servir"
    if comando == "servir":
        servir()
    elif comando == "atualizar":
        atualizar()
    else:
        sys.exit(__doc__)
