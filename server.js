/*
  SERVER.JS
  Este arquivo cria o servidor Node.js do quiz.

  Ele faz quatro trabalhos principais:
  1. Sobe um servidor Express para entregar os arquivos da pasta public.
  2. Cria uma conexão Socket.io para comunicação em tempo real.
  3. Guarda o estado do quiz: pergunta atual, votos e se a votação está aberta.
  4. Recebe os votos enviados pelo scanner de QR Code e atualiza o telão ao vivo.

  Onde editar perguntas:
  As perguntas ficam no array "perguntas", logo abaixo.

  Como adicionar perguntas:
  Copie um bloco de pergunta, cole dentro do array e edite:
  - pergunta: texto da pergunta
  - alternativas: textos das opções A, B, C e D
  - correta: letra da resposta correta, sempre A, B, C ou D
  - explicacao: texto exibido quando a resposta correta for mostrada
*/

/* Importa o módulo path, usado para montar caminhos de arquivos de forma segura. */
const path = require('path');

/* Importa o Express, framework que cria as rotas HTTP do projeto. */
const express = require('express');

/* Importa o servidor HTTP nativo do Node, necessário para plugar o Socket.io. */
const http = require('http');

/* Importa a classe Server do Socket.io, que cria a comunicação em tempo real. */
const { Server } = require('socket.io');

/* Cria a aplicação Express. */
const app = express();

/* Cria um servidor HTTP usando a aplicação Express. */
const server = http.createServer(app);

/* Cria o servidor Socket.io em cima do servidor HTTP. */
const io = new Server(server);

/* Define a porta do servidor. Se existir PORT no ambiente, usa ela; senão usa 3000. */
const PORT = process.env.PORT || 3000;

/*
  ARRAY DE PERGUNTAS DO QUIZ
  Edite este array para mudar o conteúdo do quiz.
  Cada pergunta precisa ter exatamente 4 alternativas para funcionar com os cartões A, B, C e D.
*/
const perguntas = [
  {
    pergunta: 'Em que dia foi assinada a Lei Áurea?',
    alternativas: {
      A: '20 de novembro',
      B: '13 de maio',
      C: '7 de setembro',
      D: '15 de novembro'
    },
    correta: 'B',
    explicacao: 'A Lei Áurea foi assinada em 13 de maio de 1888, acabando oficialmente com a escravidão no Brasil.'
  },
  {
    pergunta: 'A abolição foi um presente da Princesa Isabel?',
    alternativas: {
      A: 'Sim, ela libertou todo mundo sozinha',
      B: 'Não, foi resultado de muitas lutas',
      C: 'Sim, porque não existia resistência negra',
      D: 'Não sei'
    },
    correta: 'B',
    explicacao: 'A abolição foi conquistada com resistência de pessoas negras, quilombos, fugas, revoltas e pressão do movimento abolicionista.'
  },
  {
    pergunta: 'Quem assinou a Lei Áurea?',
    alternativas: {
      A: 'Zumbi dos Palmares',
      B: 'Princesa Isabel',
      C: 'Machado de Assis',
      D: 'Dom João VI'
    },
    correta: 'B',
    explicacao: 'A Princesa Isabel assinou a lei, mas a abolição não aconteceu por bondade dela. Foi resultado de muita luta e resistência.'
  },
  {
    pergunta: 'Qual destas ações foi uma forma de resistência negra à escravidão?',
    alternativas: {
      A: 'Aceitar passivamente todas as ordens dos senhores',
      B: 'Organizar fugas, quilombos, revoltas e redes de solidariedade',
      C: 'Esperar apenas uma decisão da família imperial',
      D: 'Defender a manutenção do trabalho escravizado'
    },
    correta: 'B',
    explicacao: 'Pessoas negras resistiram de muitas formas, inclusive fugindo, formando quilombos, organizando revoltas e criando estratégias de sobrevivência e liberdade.'
  },
  {
    pergunta: 'O que a Lei Áurea garantiu às pessoas libertas?',
    alternativas: {
      A: 'Terra, casa e escola',
      B: 'Emprego e salário justo',
      C: 'Apenas o fim legal da escravidão',
      D: 'Indenização para os ex-escravizados'
    },
    correta: 'C',
    explicacao: 'A Lei Áurea acabou legalmente com a escravidão, mas não garantiu terra, moradia, trabalho, educação ou reparação.'
  },
  {
    pergunta: 'Por que muita gente diz que a abolição foi incompleta?',
    alternativas: {
      A: 'Porque ninguém foi libertado',
      B: 'Porque a escravidão continuou igual na lei',
      C: 'Porque não houve políticas para incluir a população negra',
      D: 'Porque aconteceu antes de 1888'
    },
    correta: 'C',
    explicacao: 'A população negra foi libertada no papel, mas abandonada pelo Estado, sem direitos básicos e sem reparação.'
  },
  {
    pergunta: 'O que eram os quilombos?',
    alternativas: {
      A: 'Escolas criadas pelo Império',
      B: 'Comunidades formadas por pessoas que resistiam à escravidão',
      C: 'Casas dos fazendeiros',
      D: 'Prisões do governo'
    },
    correta: 'B',
    explicacao: 'Quilombos eram espaços de resistência, liberdade, organização e proteção contra o sistema escravista.'
  },
  {
    pergunta: 'Qual país foi o último das Américas a abolir oficialmente a escravidão?',
    alternativas: {
      A: 'Brasil',
      B: 'Estados Unidos',
      C: 'Argentina',
      D: 'México'
    },
    correta: 'A',
    explicacao: 'O Brasil foi o último país das Américas a abolir oficialmente a escravidão.'
  },
  {
    pergunta: 'Qual data é muito lembrada pelo movimento negro como símbolo de luta e resistência?',
    alternativas: {
      A: '20 de novembro',
      B: '13 de maio',
      C: '1º de abril',
      D: '25 de dezembro'
    },
    correta: 'A',
    explicacao: 'O 20 de novembro, Dia da Consciência Negra, lembra Zumbi dos Palmares e valoriza a resistência negra.'
  },
  {
    pergunta: 'Qual frase combina melhor com o tema "Não devemos nada à Isabel"?',
    alternativas: {
      A: 'A liberdade veio como favor da princesa',
      B: 'A abolição foi uma conquista de luta coletiva',
      C: 'A escravidão acabou sem resistência',
      D: 'Depois da Lei Áurea, o racismo acabou'
    },
    correta: 'B',
    explicacao: 'A frase reforça que a liberdade não foi favor: foi conquista de luta, resistência e pressão popular.'
  }
];

/*
  ESTADO DO QUIZ
  Este objeto guarda tudo que muda durante a apresentação.
  votosPorJovem usa Map porque cada jovem só pode ter uma resposta por pergunta.
*/
const estadoQuiz = {
  indicePerguntaAtual: 0,
  votacaoAberta: false,
  mostrarResposta: false,
  finalizado: false,
  votosPorJovem: new Map()
};

/* Diz ao Express que a pasta public contém os arquivos do navegador. */
app.use(express.static(path.join(__dirname, 'public')));

/* Rota principal do telão. Ao acessar /, entrega public/index.html. */
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

/*
  Função que retorna a pergunta atual.
  Se o quiz estiver finalizado, ela retorna null para o telão mostrar a tela de fim.
*/
function obterPerguntaAtual() {
  if (estadoQuiz.finalizado) {
    return null;
  }

  return perguntas[estadoQuiz.indicePerguntaAtual];
}

/*
  Função que cria um objeto inicial de contagem.
  Todas as alternativas começam com zero votos.
*/
function criarContagemVazia() {
  return {
    A: 0,
    B: 0,
    C: 0,
    D: 0
  };
}

/*
  Função que conta os votos atuais.
  Ela percorre as respostas salvas no Map votosPorJovem e soma cada alternativa.
*/
function contarVotos() {
  const contagem = criarContagemVazia();

  for (const alternativa of estadoQuiz.votosPorJovem.values()) {
    contagem[alternativa] += 1;
  }

  return contagem;
}

/*
  Função que interpreta o texto lido no QR Code.
  Formato aceito: JOVEM01-A, JOVEM03-C, JOVEM20-D.
  Ela separa:
  - idJovem: exemplo JOVEM03
  - alternativa: exemplo C
*/
function interpretarCodigoQRCode(codigo) {
  const codigoLimpo = String(codigo || '').trim().toUpperCase();

  const resultado = codigoLimpo.match(/^(JOVEM\d+)-([ABCD])$/);

  if (!resultado) {
    return null;
  }

  return {
    idJovem: resultado[1],
    alternativa: resultado[2]
  };
}

/*
  Função que limpa os votos da pergunta.
  Ela é usada quando começa uma nova votação ou quando muda de pergunta.
*/
function limparVotos() {
  estadoQuiz.votosPorJovem.clear();
}

/*
  Função que reinicia o quiz do zero.
  Ela volta para a primeira pergunta, fecha a votação, esconde a resposta correta
  e apaga todos os votos da pergunta atual.
*/
function reiniciarQuiz() {
  estadoQuiz.indicePerguntaAtual = 0;
  estadoQuiz.votacaoAberta = false;
  estadoQuiz.mostrarResposta = false;
  estadoQuiz.finalizado = false;
  limparVotos();
}

/*
  Função que monta o estado enviado para o navegador.
  O telão usa esse objeto para renderizar pergunta, votos, resposta correta e explicação.
*/
function montarEstadoPublico() {
  const perguntaAtual = obterPerguntaAtual();
  const votos = contarVotos();
  const totalVotos = Object.values(votos).reduce((total, quantidade) => total + quantidade, 0);

  return {
    titulo: 'Não devemos nada à Isabel',
    perguntaAtual,
    indicePerguntaAtual: estadoQuiz.indicePerguntaAtual,
    totalPerguntas: perguntas.length,
    votacaoAberta: estadoQuiz.votacaoAberta,
    mostrarResposta: estadoQuiz.mostrarResposta,
    finalizado: estadoQuiz.finalizado,
    votos,
    totalVotos,
    totalJovensQueVotaram: estadoQuiz.votosPorJovem.size,
    temProximaPergunta: estadoQuiz.indicePerguntaAtual < perguntas.length - 1
  };
}

/*
  Função que envia o estado atual para todos os navegadores conectados.
  Esse é o coração do tempo real: sempre que algo muda, todos recebem atualização.
*/
function enviarEstadoParaTodos() {
  io.emit('estado:atualizado', montarEstadoPublico());
}

/*
  Socket.io:
  Cada navegador conectado ao servidor abre uma conexão socket.
  Telão, scanner e páginas abertas recebem atualizações em tempo real por aqui.
*/
io.on('connection', (socket) => {
  /* Assim que alguém conecta, envia o estado atual para essa tela. */
  socket.emit('estado:atualizado', montarEstadoPublico());

  /*
    Evento chamado pelo telão quando o apresentador clica em "Iniciar votação".
    Ele limpa votos antigos, abre a votação e esconde a resposta correta.
  */
  socket.on('votacao:iniciar', () => {
    if (estadoQuiz.finalizado) {
      return;
    }

    limparVotos();
    estadoQuiz.votacaoAberta = true;
    estadoQuiz.mostrarResposta = false;
    enviarEstadoParaTodos();
  });

  /*
    Evento chamado pelo telão quando o apresentador clica em "Finalizar votação".
    Depois disso, o servidor bloqueia novos votos até ir para a próxima pergunta.
  */
  socket.on('votacao:finalizar', () => {
    estadoQuiz.votacaoAberta = false;
    enviarEstadoParaTodos();
  });

  /*
    Evento chamado pelo telão quando o apresentador clica em "Mostrar resposta correta".
    A votação também é fechada para não entrar voto depois da correção.
  */
  socket.on('resposta:mostrar', () => {
    estadoQuiz.votacaoAberta = false;
    estadoQuiz.mostrarResposta = true;
    enviarEstadoParaTodos();
  });

  /*
    Evento chamado pelo telão quando o apresentador clica em "Próxima pergunta".
    Ele avança o índice, limpa votos e fecha a votação da nova pergunta.
  */
  socket.on('pergunta:proxima', () => {
    if (estadoQuiz.indicePerguntaAtual < perguntas.length - 1) {
      estadoQuiz.indicePerguntaAtual += 1;
      estadoQuiz.votacaoAberta = false;
      estadoQuiz.mostrarResposta = false;
      estadoQuiz.finalizado = false;
      limparVotos();
    } else {
      estadoQuiz.votacaoAberta = false;
      estadoQuiz.mostrarResposta = false;
      estadoQuiz.finalizado = true;
      limparVotos();
    }

    enviarEstadoParaTodos();
  });

  /*
    Evento chamado pelo telão quando o apresentador clica em "Reiniciar quiz".
    Ele volta para a primeira pergunta e limpa todo o estado da votação.
  */
  socket.on('quiz:reiniciar', () => {
    reiniciarQuiz();
    enviarEstadoParaTodos();
  });

  /*
    Evento chamado pelo scanner quando um QR Code é lido.
    O callback responde para o celular se o voto foi aceito ou recusado.
  */
  socket.on('voto:registrar', (dados, callback) => {
    const responderScanner = typeof callback === 'function' ? callback : () => {};

    if (!estadoQuiz.votacaoAberta || estadoQuiz.finalizado) {
      responderScanner({
        sucesso: false,
        mensagem: 'Votação fechada. Aguarde a próxima pergunta.'
      });
      return;
    }

    const voto = interpretarCodigoQRCode(dados && dados.codigo);

    if (!voto) {
      responderScanner({
        sucesso: false,
        mensagem: 'QR Code inválido. Use códigos no formato JOVEM01-A.'
      });
      return;
    }

    /*
      Regra principal:
      Cada jovem só tem um voto por pergunta.
      Se o mesmo idJovem votar de novo, o Map substitui a resposta antiga pela nova.
    */
    estadoQuiz.votosPorJovem.set(voto.idJovem, voto.alternativa);

    responderScanner({
      sucesso: true,
      mensagem: `${voto.idJovem} respondeu ${voto.alternativa}.`,
      voto
    });

    enviarEstadoParaTodos();
  });
});

/* Inicia o servidor e mostra no terminal os endereços principais. */
server.listen(PORT, () => {
  console.log(`Quiz rodando em http://localhost:${PORT}`);
  console.log(`Scanner em http://localhost:${PORT}/scanner.html`);
  console.log(`Cartões em http://localhost:${PORT}/cards.html`);
});
