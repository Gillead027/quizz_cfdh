/*
  PRESENTER.JS
  Este arquivo controla a tela do telão.

  Ele recebe do servidor:
  - pergunta atual
  - votos por alternativa
  - estado da votação
  - resposta correta e explicação

  Ele envia para o servidor:
  - iniciar votação
  - finalizar votação
  - mostrar resposta correta
  - ir para a próxima pergunta
  - reiniciar o quiz do zero

  Como funciona o Socket.io aqui:
  io() cria uma conexão em tempo real com o servidor.
  Quando o servidor emite "estado:atualizado", esta página redesenha o telão.
*/

/* Cria a conexão em tempo real com o servidor Socket.io. */
const socket = io();

/* Guarda as letras fixas das alternativas. */
const letras = ['A', 'B', 'C', 'D'];

/* Busca no HTML o título do quiz. */
const tituloQuiz = document.querySelector('#titulo-quiz');

/* Busca no HTML o texto de status da votação. */
const statusTexto = document.querySelector('#status-texto');

/* Busca no HTML o contador total de votos. */
const contadorVotos = document.querySelector('#contador-votos');

/* Busca no HTML o progresso da pergunta atual. */
const progressoPergunta = document.querySelector('#progresso-pergunta');

/* Busca no HTML o texto da pergunta atual. */
const perguntaAtual = document.querySelector('#pergunta-atual');

/* Busca no HTML a lista onde as alternativas serão renderizadas. */
const listaAlternativas = document.querySelector('#lista-alternativas');

/* Busca no HTML a caixa de explicação. */
const explicacao = document.querySelector('#explicacao');

/* Busca no HTML os botões de controle. */
const botaoIniciar = document.querySelector('#botao-iniciar');
const botaoFinalizar = document.querySelector('#botao-finalizar');
const botaoMostrar = document.querySelector('#botao-mostrar');
const botaoProxima = document.querySelector('#botao-proxima');
const botaoReiniciar = document.querySelector('#botao-reiniciar');

/*
  Função que calcula a porcentagem de votos de uma alternativa.
  Ela evita divisão por zero quando ainda não há votos.
*/
function calcularPorcentagem(quantidade, total) {
  if (total === 0) {
    return 0;
  }

  return Math.round((quantidade / total) * 100);
}

/*
  Função que monta a frase de status da votação.
  Ela ajuda o telão a mostrar claramente se está aceitando votos ou não.
*/
function obterTextoStatus(estado) {
  if (estado.finalizado) {
    return 'Quiz finalizado';
  }

  if (estado.mostrarResposta) {
    return 'Resposta revelada';
  }

  if (estado.votacaoAberta) {
    return 'Votação aberta';
  }

  return 'Votação fechada';
}

/*
  Função que atualiza os botões conforme o estado do quiz.
  Isso evita, por exemplo, mostrar resposta correta depois que o quiz terminou.
*/
function atualizarBotoes(estado) {
  botaoIniciar.disabled = estado.finalizado;
  botaoFinalizar.disabled = estado.finalizado || !estado.votacaoAberta;
  botaoMostrar.disabled = estado.finalizado || !estado.perguntaAtual;
  botaoProxima.disabled = false;
  botaoReiniciar.disabled = false;

  if (estado.temProximaPergunta) {
    botaoProxima.textContent = 'Próxima pergunta';
  } else if (estado.finalizado) {
    botaoProxima.textContent = 'Quiz finalizado';
    botaoProxima.disabled = true;
  } else {
    botaoProxima.textContent = 'Finalizar quiz';
  }
}

/*
  Função que renderiza uma alternativa no telão.
  Ela mostra letra, texto, quantidade de votos e barra de porcentagem.
*/
function criarAlternativa(letra, texto, votos, totalVotos, estado) {
  const quantidade = votos[letra] || 0;
  const porcentagem = calcularPorcentagem(quantidade, totalVotos);
  const alternativa = document.createElement('article');
  const correta = estado.mostrarResposta && estado.perguntaAtual.correta === letra;

  alternativa.className = correta ? 'alternativa-telao correta' : 'alternativa-telao';

  alternativa.innerHTML = `
    <div class="linha-alternativa">
      <span class="letra-alternativa">${letra}</span>
      <strong>${texto}</strong>
      <span class="quantidade-votos">${quantidade} voto${quantidade === 1 ? '' : 's'}</span>
    </div>
    <div class="barra-votos" aria-hidden="true">
      <span style="width: ${porcentagem}%"></span>
    </div>
  `;

  return alternativa;
}

/*
  Função que renderiza o fim do quiz.
  Ela limpa as alternativas e deixa uma mensagem simples no telão.
*/
function renderizarFimDoQuiz(estado) {
  tituloQuiz.textContent = estado.titulo;
  statusTexto.textContent = obterTextoStatus(estado);
  contadorVotos.textContent = '0 votos';
  progressoPergunta.textContent = `${estado.totalPerguntas} perguntas concluídas`;
  perguntaAtual.textContent = 'Quiz finalizado. Obrigado por participar!';
  listaAlternativas.innerHTML = '';
  explicacao.classList.remove('escondido');
  explicacao.textContent = 'Errar também é oportunidade de aprender. O importante é seguir debatendo memória, resistência negra e reparação.';
  atualizarBotoes(estado);
}

/*
  Função principal de renderização do telão.
  Sempre que o servidor manda "estado:atualizado", esta função redesenha a interface.
*/
function renderizarEstado(estado) {
  if (estado.finalizado || !estado.perguntaAtual) {
    renderizarFimDoQuiz(estado);
    return;
  }

  tituloQuiz.textContent = estado.titulo;
  statusTexto.textContent = obterTextoStatus(estado);
  contadorVotos.textContent = `${estado.totalVotos} voto${estado.totalVotos === 1 ? '' : 's'}`;
  progressoPergunta.textContent = `Pergunta ${estado.indicePerguntaAtual + 1} de ${estado.totalPerguntas}`;
  perguntaAtual.textContent = estado.perguntaAtual.pergunta;

  listaAlternativas.innerHTML = '';

  letras.forEach((letra) => {
    const texto = estado.perguntaAtual.alternativas[letra];
    const alternativa = criarAlternativa(letra, texto, estado.votos, estado.totalVotos, estado);
    listaAlternativas.appendChild(alternativa);
  });

  if (estado.mostrarResposta) {
    explicacao.classList.remove('escondido');
    explicacao.textContent = estado.perguntaAtual.explicacao;
  } else {
    explicacao.classList.add('escondido');
    explicacao.textContent = '';
  }

  atualizarBotoes(estado);
}

/* Recebe do servidor qualquer atualização do quiz e chama a renderização. */
socket.on('estado:atualizado', renderizarEstado);

/* Envia ao servidor o pedido para iniciar a votação. */
botaoIniciar.addEventListener('click', () => {
  socket.emit('votacao:iniciar');
});

/* Envia ao servidor o pedido para finalizar a votação. */
botaoFinalizar.addEventListener('click', () => {
  socket.emit('votacao:finalizar');
});

/* Envia ao servidor o pedido para mostrar a resposta correta. */
botaoMostrar.addEventListener('click', () => {
  socket.emit('resposta:mostrar');
});

/* Envia ao servidor o pedido para avançar para a próxima pergunta. */
botaoProxima.addEventListener('click', () => {
  socket.emit('pergunta:proxima');
});

/* Envia ao servidor o pedido para reiniciar o quiz do zero. */
botaoReiniciar.addEventListener('click', () => {
  socket.emit('quiz:reiniciar');
});
