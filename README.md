# OCinePresta?

Site em pixel art para casais que gostam de cinema: filmes em cartaz, sorteio do
filme da noite, modo sofá com os melhores de cada streaming, diário de sessões com a nota de cada um e ranking de cinemas.

Site: https://ericksfdes.github.io/OCinePresta/

HTML, CSS e JavaScript puros, sem instalação. O Python só abre o site no
computador e busca os filmes.

## Abrir no computador

```
python main.py
```

Depois acesse http://localhost:8000. Abrir o `index.html` direto não funciona,
porque o navegador bloqueia os módulos JavaScript fora de um servidor.

## Ligar os filmes reais

O projeto vem com títulos inventados. Para mostrar o que está em cartaz e os mais
bem avaliados de cada streaming no Brasil:

1. Crie uma conta em https://www.themoviedb.org e gere uma chave em
   Configurações > API.
2. Copie `.env.example` para `.env` e cole a chave depois de `TMDB_API_KEY=`.
3. Rode `python main.py atualizar`.

O `.env` está no `.gitignore`. Não coloque a chave em nenhum arquivo de `site/`.

## Publicar no GitHub Pages

1. Envie o projeto para um repositório público no GitHub, no branch `main`.
2. Em Settings > Pages, escolha **GitHub Actions** como Source.
3. Em Settings > Secrets and variables > Actions, crie o secret `TMDB_API_KEY`.
   Sem ele, o site publica a lista que estiver em `site/dados/filmes.json`.
4. Em Actions > Publicar site, clique em **Run workflow**.

Para lançar uma versão, acrescente-a no topo de `site/dados/versoes.json` e envie
para o `main`. O site é publicado, a release aparece no GitHub com as mesmas notas
e o app mostra as novidades. Sem versão nova, a publicação para com um erro.

O site atualiza os filmes todo dia por volta das 6h.
O GitHub pausa o agendamento após 60 dias sem atividade no repositório; basta
reativar na aba Actions.

## Onde ficam as notas

No navegador de cada aparelho e, com o Firebase ligado, também na nuvem. Cada
aparelho recebe um código de acesso; quem usa o mesmo código vê as mesmas notas.

Para ligar a nuvem (grátis):

1. Em https://console.firebase.google.com, crie um projeto.
2. Abra Realtime Database, crie o banco e escolha o **modo bloqueado**.
3. Na aba Regras, cole o conteúdo de `firebase-regras.json` e publique.
4. Copie o endereço do banco para `site/js/nuvem/config.js` e envie ao GitHub.
5. No site, em Ajustes, use **Enviar convite** e abra o link no outro celular.

O código funciona como uma senha: não publique o convite.

As músicas da lista do casal ficam numa sala separada do mesmo banco (`site/js/nuvem/musicas.js`), protegida pelo código.
Elas não entram neste repositório nem no site publicado.

## Estrutura

| Caminho | Função |
| --- | --- |
| `main.py` | Servidor local e busca no TMDB |
| `site/js/app.js` | Ponto de partida: só liga as partes |
| `site/js/nucleo/` | Dados salvos, janelas, telas, eventos e ícones |
| `site/js/filmes/` | Lista do TMDB, cartazes, sorteio |
| `site/js/sofa/` | Modo sofá: streamings, lista e sala de casa |
| `site/js/diario/` | Sessões e notas |
| `site/js/cinemas/` | Mapa dos cinemas do estado e ranking |
| `site/js/casal/` | Bonecos, roupas, tatuagens, guarda-roupa e dono do celular |
| `site/js/sala/` | Sala de cinema e animações |
| `site/js/som/` | YouTube, caixinha de música (melodias, versões e gravação), lista de músicas do casal e sons dos botões |
| `site/musicas/` | Músicas em áudio que vêm com o site (lista em `site/js/som/faixas.js`) |
| `site/js/nuvem/` | Código do casal e sincronização |
| `site/js/ajustes/` | Janela da engrenagem, backup e novidades |
| `site/css/` | Um arquivo por parte da tela |
| `site/img/` | Desenhos originais do Eriq e da Melissa (o site usa a cabeça) |
| `.github/workflows/publicar.yml` | Publicação e atualização diária |

Os dados de filmes vêm do TMDB, e a informação de onde assistir vem do JustWatch. A lista de cinemas em funcionamento vem dos dados
abertos da Ancine; os contornos das cidades, do IBGE; e as posições, do OpenStreetMap
(© colaboradores do OpenStreetMap, licença ODbL). Este produto usa a API do TMDB, mas não é
endossado nem certificado pelo TMDB.
