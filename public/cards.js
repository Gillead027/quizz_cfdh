/*
  CARDS.JS
  Este arquivo controla a página /cards.html.

  Ele gera cartões de QR Code para os jovens votarem.
  Cada jovem recebe 4 cartões:
  - JOVEM01-A
  - JOVEM01-B
  - JOVEM01-C
  - JOVEM01-D

  Como adicionar jovens:
  A página já tem um campo "Quantidade de jovens".
  Mude o número e clique em "Gerar cartões".

  Como mudar a quantidade padrão:
  Altere a constante QUANTIDADE_PADRAO_DE_JOVENS abaixo.
*/

/* Quantidade inicial de jovens quando a página abre. */
const QUANTIDADE_PADRAO_DE_JOVENS = 20;

/* Letras das alternativas usadas no quiz. */
const ALTERNATIVAS = ['A', 'B', 'C', 'D'];

/* Busca no HTML o campo de quantidade de jovens. */
const campoQuantidadeJovens = document.querySelector('#quantidade-jovens');

/* Busca no HTML o botão que gera os cartões. */
const botaoGerarCards = document.querySelector('#botao-gerar-cards');

/* Busca no HTML o botão que chama a impressão do navegador. */
const botaoImprimir = document.querySelector('#botao-imprimir');

/* Busca no HTML a área onde os cartões serão inseridos. */
const areaCartoes = document.querySelector('#area-cartoes');

/*
  Função que formata o número do jovem com dois dígitos.
  Exemplo: 1 vira JOVEM01, 9 vira JOVEM09, 20 vira JOVEM20.
*/
function formatarIdJovem(numero) {
  return `JOVEM${String(numero).padStart(2, '0')}`;
}

/*
  Função que cria o texto final do QR Code.
  Exemplo: jovem 3 e alternativa C viram JOVEM03-C.
*/
function criarCodigoDoCartao(numeroJovem, alternativa) {
  return `${formatarIdJovem(numeroJovem)}-${alternativa}`;
}

/*
  Função que cria a estrutura visual de um cartão.
  A biblioteca QRCode é fornecida pelo CDN importado no cards.html.
*/
function criarCartao(numeroJovem, alternativa) {
  const codigo = criarCodigoDoCartao(numeroJovem, alternativa);
  const cartao = document.createElement('article');
  const qr = document.createElement('div');

  cartao.className = 'cartao-qr';
  qr.className = 'qr-code';

  cartao.innerHTML = `
    <div class="topo-cartao">
      <span>${formatarIdJovem(numeroJovem)}</span>
      <strong>${alternativa}</strong>
    </div>
    <p class="codigo-cartao">${codigo}</p>
  `;

  cartao.appendChild(qr);

  new QRCode(qr, {
    text: codigo,
    width: 150,
    height: 150,
    colorDark: '#1b1512',
    colorLight: '#fffaf0',
    correctLevel: QRCode.CorrectLevel.H
  });

  return cartao;
}

/*
  Função que gera todos os cartões.
  Para cada jovem, ela cria quatro cartões: A, B, C e D.
*/
function gerarCartoes(quantidadeJovens) {
  areaCartoes.innerHTML = '';

  for (let jovem = 1; jovem <= quantidadeJovens; jovem += 1) {
    ALTERNATIVAS.forEach((alternativa) => {
      const cartao = criarCartao(jovem, alternativa);
      areaCartoes.appendChild(cartao);
    });
  }
}

/*
  Função que lê a quantidade digitada.
  Ela garante que o valor seja pelo menos 1.
*/
function obterQuantidadeDigitada() {
  const quantidade = Number(campoQuantidadeJovens.value);

  if (!Number.isFinite(quantidade) || quantidade < 1) {
    return QUANTIDADE_PADRAO_DE_JOVENS;
  }

  return Math.floor(quantidade);
}

/* Gera cartões quando a pessoa clica no botão. */
botaoGerarCards.addEventListener('click', () => {
  gerarCartoes(obterQuantidadeDigitada());
});

/* Abre a janela de impressão do navegador. */
botaoImprimir.addEventListener('click', () => {
  window.print();
});

/* Define o valor inicial do campo e gera os 20 jovens automaticamente. */
campoQuantidadeJovens.value = QUANTIDADE_PADRAO_DE_JOVENS;
gerarCartoes(QUANTIDADE_PADRAO_DE_JOVENS);
