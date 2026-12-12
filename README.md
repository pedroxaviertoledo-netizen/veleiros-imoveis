# Veleiros Imóveis

Site da **Imobiliária Veleiros** (Paranaguá – PR · CRECI 00602 J), publicado no **GitHub Pages**, com banco de dados no **Supabase**.

**Site:** https://pedroxaviertoledo-netizen.github.io/veleiros-imoveis/

## Banco de dados (Supabase — projeto `veleiros-imoveis`)

| Tabela | O que guarda | Quem lê | Quem altera |
|---|---|---|---|
| `imoveis` | imóveis, fotos, preços | visitantes (só os publicados) e equipe | corretores e administradores |
| `equipe` | corretores exibidos no site | todos | administradores |
| `config` | telefones, WhatsApp, endereço, horários, cores, juros do simulador | todos | administradores |
| `contatos` | pedidos de visita, interesse, anúncio, encomenda e contato feitos no site | equipe | qualquer visitante pode **enviar**; a equipe atualiza |
| `perfis` | contas de acesso e permissões | o próprio usuário e administradores | administradores |

Fotos enviadas pelo painel ficam no Storage, bucket `imoveis`. Tudo é protegido por regras RLS: a chave usada no site (`assets/js/db.js`) é a chave **pública** do projeto.

## Acesso da equipe

1. Em **Área do corretor → Criar acesso**, a pessoa cadastra nome, e-mail e senha e confirma o e-mail.
2. **A primeira conta criada vira administrador.** As seguintes ficam *aguardando aprovação*.
3. O administrador libera em **Área do corretor → Acessos** (Corretor ou Administrador).

## Ajuste necessário no painel do Supabase

Em **Authentication → URL Configuration**, coloque em *Site URL* e em *Redirect URLs*:
`https://pedroxaviertoledo-netizen.github.io/veleiros-imoveis/`
(É para onde o link de confirmação de e-mail leva.)

## Estrutura

```
index.html            página base
assets/css/style.css  identidade visual
assets/js/db.js       conexão com o Supabase (dados, login, fotos, pedidos)
assets/js/app.js      páginas, Área do corretor
```
