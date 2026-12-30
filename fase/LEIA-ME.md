# Em que fase você está? (I.A.S.)

Aplicação com cálculo grátis, leitura paga por Pix ou cartão (InfinitePay) e oferta do mapa completo.

- `publico/`: o que o navegador recebe.
- `privado/`: cálculo, guia de interpretação (`textos.js`, o arquivo que os astrólogos revisam) e montagem da leitura. Não é servido.
- `servidor.js`: cria o pagamento e só entrega a leitura quando o InfinitePay confirma o pagamento.

## Colocar no ar no Coolify

1. Nova aplicação do repositório `flavioparah/ias-instituto`, branch `main`, Base Directory **/fase**, Build Pack **Dockerfile**, porta **3000**, domínio `https://fase.institutoias.com`, verificação de saúde em `/saude`. É separada do site e da Calculadora.
2. **Sem nenhuma variável**, a página mostra a oferta de R$ 19, mas o botão avisa que o pagamento abre em breve. Para cobrar:
   - `INFINITE_TAG`: a InfiniteTag da conta InfinitePay, com ou sem `$`. Antes, ligar "Habilitar checkout integrado" no app ou em app.infinitepay.io/external-checkout.
   - `SEGREDO`: texto aleatório com 32 caracteres ou mais (`openssl rand -hex 32`). **Não troque depois de vender**: os links das leituras já compradas deixam de abrir.
   - `PRECO`: 19 (ao mudar, troque também os textos "R$ 19" em `publico/index.html`).
3. Não existe ambiente de teste: faça uma compra real e estorne pelo app.

A leitura abre quando a pessoa toca em "Continuar" no InfinitePay ou quando chega o aviso automático. Nos dois casos o servidor consulta o InfinitePay e confere pedido e valor. Um estorno não fecha uma leitura já aberta.
