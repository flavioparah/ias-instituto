# Landing page comercial: calculadora grátis e mapa completo com 2027

**Esta pasta não é o site do Instituto.** É a página de uma promoção, com endereço e deploy próprios.

| | Site do Instituto | Esta landing |
|---|---|---|
| Arquivo | `/index.html` (raiz) | `/landing-metas-2027/index.html` |
| Endereço | institutoias.com | calculadora.institutoias.com |
| Aplicação no Coolify | a que já existe | uma nova, só desta landing |
| Base Directory | `/` | `/landing-metas-2027` |

- Não copie este `index.html` para a raiz: isso substituiria o site.
- Build Pack no Coolify: Static (Nginx), sem build.
- Fim da promoção: pare ou apague só a aplicação da landing no Coolify. O site não é afetado.

## Como funciona

- Gancho: calculadora grátis de ascendente, Lua e Sol. A oferta (mapa completo com 2027) vem depois do resultado.
- `index.html`: página e cálculo, tudo no aparelho da pessoa. `cidades.js`: municípios do Brasil, com coordenadas.
- O nome da pasta continua o mesmo porque é o Base Directory configurado no Coolify.

## Promoção de lançamento

Prazo, preços e vagas ficam em `PROMO`, no script do fim do `index.html`. Depois do prazo, a página passa sozinha ao preço normal. Use só dados reais: vagas que existem e um prazo que será cumprido.

## Animações

As duas rodas do zodíaco são desenhadas em SVG no próprio `index.html`. Estrelas e linhas das constelações: d3-celestial, de Olaf Frohn (licença BSD-3-Clause).
