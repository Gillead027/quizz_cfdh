/*
  SCANNER.JS
  Este arquivo controla a página /scanner.html.

  Ele faz três coisas:
  1. Abre a câmera do celular usando a biblioteca html5-qrcode.
  2. Lê QR Codes no formato JOVEM01-A.
  3. Envia o código lido ao servidor usando Socket.io.

  Como funciona o envio dos votos:
  Quando a câmera lê um QR Code, este arquivo envia:
  socket.emit('voto:registrar', { codigo: textoLido }, callback)

  O servidor interpreta o código, separa o ID do jovem e a alternativa,
  registra o voto e responde no callback se deu certo.
*/

/* Cria a conexão em tempo real com o servidor. */
const socket = io();

/* Busca a área onde a câmera será renderizada. */
const reader = document.querySelector('#reader');

/* Busca o texto de status do scanner. */
const mensagemScanner = document.querySelector('#mensagem-scanner');

/* Busca o texto que mostra o último voto lido. */
const ultimoVoto = document.querySelector('#ultimo-voto');

/* Busca os botões de abrir e fechar câmera. */
const botaoAbrirCamera = document.querySelector('#botao-abrir-camera');
const botaoFecharCamera = document.querySelector('#botao-fechar-camera');

/* Guarda a instância da biblioteca html5-qrcode. */
let scannerQRCode = null;

/* Guarda se a câmera está ativa. */
let cameraAtiva = false;

/* Guarda o último código lido para evitar envio repetido no mesmo segundo. */
let ultimoCodigoLido = '';

/* Guarda o horário da última leitura para criar um pequeno intervalo entre leituras. */
let horarioUltimaLeitura = 0;

/*
  Função que exibe uma mensagem para a pessoa que está usando o celular.
  O tipo muda a cor visual da mensagem.
*/
function mostrarMensagem(texto, tipo = 'neutra') {
  mensagemScanner.textContent = texto;
  mensagemScanner.className = `mensagem-scanner ${tipo}`;
}

/*
  Função que verifica se uma leitura é repetida muito rápido.
  Isso evita que a câmera envie o mesmo QR Code várias vezes seguidas.
*/
function leituraRepetida(codigo) {
  const agora = Date.now();
  const mesmoCodigo = codigo === ultimoCodigoLido;
  const intervaloCurto = agora - horarioUltimaLeitura < 1400;

  if (mesmoCodigo && intervaloCurto) {
    return true;
  }

  ultimoCodigoLido = codigo;
  horarioUltimaLeitura = agora;
  return false;
}

/*
  Função chamada quando um QR Code é lido com sucesso.
  Ela envia o código para o servidor registrar o voto.
*/
function aoLerQRCode(textoLido) {
  const codigo = String(textoLido || '').trim().toUpperCase();

  if (leituraRepetida(codigo)) {
    return;
  }

  mostrarMensagem(`Enviando ${codigo}...`, 'neutra');

  socket.emit('voto:registrar', { codigo }, (resposta) => {
    if (resposta.sucesso) {
      mostrarMensagem(resposta.mensagem, 'sucesso');
      ultimoVoto.textContent = `Último voto: ${resposta.voto.idJovem} marcou ${resposta.voto.alternativa}`;
    } else {
      mostrarMensagem(resposta.mensagem, 'erro');
    }
  });
}

/*
  Função chamada quando a biblioteca encontra erro de leitura.
  Erros de leitura são comuns enquanto a câmera procura um QR Code, então não mostramos todos.
*/
function aoFalharLeitura() {
  /* Erros contínuos são ignorados para não poluir a tela do celular. */
}

/*
  Função que abre a câmera.
  Ela usa a câmera traseira quando o celular permite.
*/
async function abrirCamera() {
  if (cameraAtiva) {
    mostrarMensagem('A câmera já está aberta.', 'neutra');
    return;
  }

  try {
    scannerQRCode = new Html5Qrcode(reader.id);

    await scannerQRCode.start(
      { facingMode: 'environment' },
      {
        fps: 10,
        qrbox: {
          width: 250,
          height: 250
        }
      },
      aoLerQRCode,
      aoFalharLeitura
    );

    cameraAtiva = true;
    mostrarMensagem('Câmera aberta. Aponte para um cartão QR Code.', 'sucesso');
  } catch (erro) {
    cameraAtiva = false;
    mostrarMensagem('Não foi possível abrir a câmera. Verifique a permissão do navegador.', 'erro');
  }
}

/*
  Função que fecha a câmera.
  Ela é útil para economizar bateria ou trocar de tela.
*/
async function fecharCamera() {
  if (!scannerQRCode || !cameraAtiva) {
    mostrarMensagem('A câmera já está fechada.', 'neutra');
    return;
  }

  await scannerQRCode.stop();
  scannerQRCode.clear();
  cameraAtiva = false;
  mostrarMensagem('Câmera fechada.', 'neutra');
}

/* Abre a câmera quando a pessoa toca no botão. */
botaoAbrirCamera.addEventListener('click', abrirCamera);

/* Fecha a câmera quando a pessoa toca no botão. */
botaoFecharCamera.addEventListener('click', fecharCamera);

/* Atualiza a mensagem quando o celular perde conexão com o servidor. */
socket.on('disconnect', () => {
  mostrarMensagem('Sem conexão com o servidor do quiz.', 'erro');
});

/* Atualiza a mensagem quando a conexão volta. */
socket.on('connect', () => {
  mostrarMensagem('Conectado ao servidor. Toque em abrir câmera para começar.', 'sucesso');
});
