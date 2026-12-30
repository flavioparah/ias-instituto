# Em que fase você está? (I.A.S.)

Aplicação com cálculo grátis, leitura paga por Pix ou cartão (Mercado Pago) e oferta do mapa completo.

- `publico/`: o que o navegador recebe.
- `privado/`: cálculo, guia de interpretação (`textos.js`, o arquivo que os astrólogos revisam) e montagem da leitura. Não é servido.
- `servidor.js`: cria o pagamento e só entrega a leitura quando o Mercado Pago responde que foi aprovado.

## Colocar no ar no Coolify

1. Nova aplicação do repositório `flavioparah/ias-instituto`, branch `main`, Base Directory **/fase**, Build Pack **Dockerfile**, porta **3000**, domínio `https://fase.institutoias.com`, verificação de saúde em `/saude`. É separada do site e da Calculadora.
2. **Sem nenhuma variável**, a página vai ao ar mostrando só a fase, com "A leitura completa abre em breve". Para vender, preencher as variáveis (marcar como secretas):
   - `MP_PUBLIC_KEY` e `MP_ACCESS_TOKEN`: do painel de desenvolvedor do Mercado Pago. Comece com as credenciais de **teste**.
   - `SEGREDO`: texto aleatório com 32 caracteres ou mais (`openssl rand -hex 32`). **Não troque depois de vender**: os links das leituras já compradas deixam de abrir.
   - `PRECO`: 19 (ao mudar, troque também os textos "R$ 19" em `publico/index.html`).
3. Teste um Pix e um cartão com as credenciais de teste e só então troque pelas de produção.

A conta do Mercado Pago precisa ter uma chave Pix cadastrada para receber por Pix.
