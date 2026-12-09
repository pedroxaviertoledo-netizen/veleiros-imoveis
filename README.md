# Veleiros Imóveis

Site da **Imobiliária Veleiros** (Paranaguá – PR · CRECI 00602 J), hospedado no **GitHub Pages** e com o **banco de dados dentro do próprio repositório** — sem depender de outro serviço ou programa.

**Site:** https://pedroxaviertoledo-netizen.github.io/veleiros-imoveis/

## Como funciona

| Parte | Onde fica |
|---|---|
| Imóveis | `data/imoveis.json` |
| Equipe (corretores) | `data/equipe.json` |
| Dados da imobiliária (telefones, WhatsApp, endereço, horários, juros do simulador) | `data/config.json` |
| Fotos enviadas pelo site | `data/fotos/` |

- **Visitantes** veem o catálogo com filtros e busca por código, os destaques, os lançamentos, as páginas de cada imóvel com galeria, mapa e simulador, os favoritos e a comparação (guardados no navegador). Também podem agendar visitas e usar os formulários de anunciar imóvel, encomendar imóvel e contato. Esses pedidos chegam pelo **WhatsApp** ou **e-mail** da Veleiros.
- **Corretores** entram na **Área do corretor** (`#/corretor`) com um token do GitHub. Lá eles cadastram, editam, ocultam, destacam e excluem imóveis, enviam fotos (reduzidas automaticamente), gerenciam a equipe e mudam as configurações. Cada alteração vira um *commit* no repositório, e o GitHub Pages republica o site em cerca de 1 minuto.

## Dar acesso a um corretor

1. Em **Settings → Collaborators** deste repositório, convide a conta GitHub do corretor com permissão **Write**.
2. O corretor cria um token em <https://github.com/settings/personal-access-tokens/new>:
   - *Repository access* → **Only select repositories** → `veleiros-imoveis`
   - *Permissions* → **Contents: Read and write**
3. Ele cola o token em **Área do corretor** no site. O token fica salvo só no navegador dele, e o botão **Sair** apaga o token.

Para remover o acesso, basta tirar a pessoa dos colaboradores ou revogar o token.

## Primeiros passos

- Os 9 imóveis que vêm com o site são **exemplos**. Use **Área do corretor → Remover exemplos** quando cadastrar os imóveis reais.
- Confira o **WhatsApp** em *Configurações* (o número precisa estar no formato 55 + DDD + número).
- Cadastre os corretores em *Equipe*.

## Estrutura

```
index.html            página base (topo, rodapé, WhatsApp)
assets/css/style.css  identidade visual (marinho + latão)
assets/js/db.js       banco de dados: leitura dos JSON e gravação pela API do GitHub
assets/js/app.js      páginas e Área do corretor (rotas por #)
assets/img/           logo/favicon
data/                 banco de dados (JSON + fotos)
```

Não há etapa de compilação: o GitHub Pages publica os arquivos da branch `main` como estão.
Para testar no computador: `python3 -m http.server` na pasta e abra `http://localhost:8000`.
