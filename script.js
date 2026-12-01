const SUPABASE_URL = 'https://qiiruonvezdefymfmqcj.supabase.co';
const SUPABASE_KEY = 'sb_publishable__uFbZRPpG-fNA4uSUMj9-Q_FFhco2Lv';
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Senha para cadastrar, remover e editar folgas
const SENHA_ADMIN = '2022';
let adminLiberado = false;

function garantirSenha() {
  if (adminLiberado) return true;
  const digitada = prompt('Digite a senha para fazer alterações:');
  if (digitada === null) return false;
  if (digitada === SENHA_ADMIN) {
    adminLiberado = true;
    return true;
  }
  alert('Senha incorreta.');
  return false;
}

const botaoEnviar = document.querySelector('#enviar');
const campoNome = document.querySelector('#nome');
const campoSetor = document.querySelector('#setor');
const listaFuncionarios = document.querySelector('#listaFuncionarios');
const grade = document.querySelector('#grade');
const tituloMes = document.querySelector('#tituloMes');
const tituloDia = document.querySelector('#tituloDia');
const listaDia = document.querySelector('#listaDia');
const editarDia = document.querySelector('#editarDia');
const caixaEdicao = document.querySelector('#caixaEdicao');

let funcionarios = [];
let alteracoes = {};
let diaSelecionado = null;

// A escala começa em 14 de dezembro de 2026 (mês começa em 0, então 11 = dezembro)
const INICIO_ESCALA = new Date(2026, 11, 14);

const escalaSemanal = {
  1: ['Gabriela (Caixa)', 'Cauã (Salão)', 'Vinícius (Salão)', 'Cione (Carnes)'],
  2: ['Evelyn (Caixa)', 'Renata (Salão)', 'Adriana (Salão)', 'Douglas'],
  3: ['Mari (Caixa)', 'Grazi (Salão)', 'Alex (Estoque)'],
  4: ['Guilherme (Carnes)', 'João (Estoque)', 'Maria (Limpeza)'],
  5: ['Caio (Carnes)', 'Beto (Estoque)']
};

const nomesDiasSemana = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

async function carregarDados() {
  const { data: f, error: erroF } = await db.from('funcionarios').select('nome, setor').order('nome');
  if (erroF) alert('Erro ao carregar funcionários: ' + erroF.message);
  funcionarios = f || [];

  const { data: a, error: erroA } = await db.from('alteracoes').select('data, nomes');
  if (erroA) alert('Erro ao carregar alterações: ' + erroA.message);
  alteracoes = {};
  (a || []).forEach(r => { alteracoes[r.data] = r.nomes; });
}

function mostrarAba(id) {
  document.querySelectorAll('.aba').forEach(a => a.style.display = 'none');
  document.getElementById(id).style.display = 'block';
  if (id === 'calendario') desenharCalendario();
}

function desenharLista() {
  listaFuncionarios.innerHTML = '';

  const ordenados = [...funcionarios].sort((a, b) =>
    a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' })
  );

  const total = document.createElement('p');
  total.innerHTML = `<strong>Total cadastrados: ${ordenados.length}</strong>`;
  listaFuncionarios.append(total);

  ordenados.forEach(funcionario => {
    const cartao = document.createElement('div');
    cartao.className = 'cartaoFuncionario';

    const strong = document.createElement('strong');
    strong.textContent = funcionario.nome;

    const p = document.createElement('p');
    p.textContent = funcionario.setor;

    const btnRemover = document.createElement('button');
    btnRemover.textContent = 'Remover';
    btnRemover.onclick = async function () {
      if (!garantirSenha()) return;
      if (confirm(`Remover ${funcionario.nome}?`)) {
        const { error } = await db.from('funcionarios').delete().eq('nome', funcionario.nome);
        if (error) {
          alert('Erro ao remover: ' + error.message);
          return;
        }
        funcionarios = funcionarios.filter(f => f.nome !== funcionario.nome);
        desenharLista();
      }
    };

    cartao.append(strong, p, btnRemover);
    listaFuncionarios.append(cartao);
  });
}

function chaveData(ano, mes, dia) {
  return `${ano}-${mes + 1}-${dia}`;
}

function nomeSimples(texto) {
  return texto.split(' (')[0];
}

function normalizar(texto) {
  return texto.trim().toLowerCase();
}

function folgasDoDia(ano, mes, dia) {
  const data = new Date(ano, mes, dia);
  if (data < INICIO_ESCALA) return [];
  const chave = chaveData(ano, mes, dia);
  if (alteracoes[chave]) return alteracoes[chave];
  const diaSemana = data.getDay();
  return escalaSemanal[diaSemana] || [];
}

function todosOsNomesDaEscala() {
  return Object.values(escalaSemanal).flat().map(t => normalizar(nomeSimples(t)));
}

function foraDaEscala() {
  const naEscala = todosOsNomesDaEscala();
  return funcionarios
    .map(f => f.nome)
    .filter(nome => !naEscala.includes(normalizar(nome)));
}

// Retorna os 7 dias (domingo a sábado) da semana que contém a data informada
function semanaDoDia(ano, mes, dia) {
  const data = new Date(ano, mes, dia);
  const inicio = new Date(ano, mes, dia - data.getDay());
  const semana = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + i);
    semana.push({
      ano: d.getFullYear(),
      mes: d.getMonth(),
      dia: d.getDate(),
      diaSemana: d.getDay()
    });
  }
  return semana;
}

// Procura se o nome já tem folga em outro dia da mesma semana (domingo não conta, é fixo)
function conflitoNaSemana(nome, ano, mes, dia) {
  for (const d of semanaDoDia(ano, mes, dia)) {
    if (d.diaSemana === 0) continue;
    if (d.ano === ano && d.mes === mes && d.dia === dia) continue;
    const folgas = folgasDoDia(d.ano, d.mes, d.dia).map(n => normalizar(nomeSimples(n)));
    if (folgas.includes(normalizar(nome))) return d;
  }
  return null;
}

// Conta quantos outros dias da semana já têm 4 ou mais pessoas de folga
function diasComQuatroNaSemana(ano, mes, dia) {
  const chaveAtual = chaveData(ano, mes, dia);
  return semanaDoDia(ano, mes, dia)
    .filter(d => d.diaSemana !== 0)
    .filter(d => chaveData(d.ano, d.mes, d.dia) !== chaveAtual)
    .filter(d => folgasDoDia(d.ano, d.mes, d.dia).length >= 4)
    .length;
}

function mostrarDia(ano, mes, dia) {
  diaSelecionado = { ano, mes, dia };
  caixaEdicao.style.display = 'none';
  const data = new Date(ano, mes, dia);
  tituloDia.textContent = data.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

  const nomes = folgasDoDia(ano, mes, dia);
  listaDia.innerHTML = '';

  if (nomes.length === 0) {
    const p = document.createElement('p');
    p.textContent = data < INICIO_ESCALA ? 'Escala começa em 14/12' : 'Ninguém de folga';
    listaDia.append(p);
  } else {
    nomes.forEach(nome => {
      const p = document.createElement('p');
      p.textContent = nome;
      listaDia.append(p);
    });
  }

  if (data >= INICIO_ESCALA) {
    const extras = foraDaEscala();
    if (extras.length > 0) {
      const titulo = document.createElement('p');
      titulo.textContent = 'Fora da escala (ainda não encaixados):';
      titulo.style.fontWeight = 'bold';
      listaDia.append(titulo);
      extras.forEach(nome => {
        const p = document.createElement('p');
        p.textContent = nome;
        listaDia.append(p);
      });
    }
  }

  editarDia.style.display = 'inline-block';
  desenharCalendario();
}

function mostrarEdicao() {
  if (!diaSelecionado) return;
  if (!garantirSenha()) return;

  const { ano, mes, dia } = diaSelecionado;
  const atuais = folgasDoDia(ano, mes, dia).map(nomeSimples);

  caixaEdicao.innerHTML = '';
  caixaEdicao.style.display = 'block';

  const titulo = document.createElement('p');
  titulo.textContent = 'Marque quem folga neste dia:';
  caixaEdicao.append(titulo);

  const todos = [...new Set([...todosOsNomesDaEscala().map(n => nomeSimples(n)), ...funcionarios.map(f => f.nome)])];
  const checkboxes = [];

  todos.forEach(nome => {
    const linha = document.createElement('label');
    linha.style.display = 'block';

    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.value = nome;
    cb.checked = atuais.some(a => normalizar(a) === normalizar(nome));

    linha.append(cb, ' ' + nome);
    caixaEdicao.append(linha);
    checkboxes.push(cb);
  });

  const salvarBtn = document.createElement('button');
  salvarBtn.textContent = 'Salvar folgas do dia';
  salvarBtn.onclick = async function () {
    const escolhidos = checkboxes.filter(cb => cb.checked).map(cb => cb.value);

    if (escolhidos.length > 4) {
      alert('No máximo quatro pessoas de folga por dia.');
      return;
    }

    if (escolhidos.length === 4 && diasComQuatroNaSemana(ano, mes, dia) >= 2) {
      alert('Só um ou dois dias por semana podem ter quatro pessoas de folga. Esta semana já tem dois.');
      return;
    }

    for (const nome of escolhidos) {
      const outro = conflitoNaSemana(nome, ano, mes, dia);
      if (outro) {
        alert(`${nome} já tem folga nesta semana, no dia ${outro.dia}/${outro.mes + 1}. Cada pessoa tem uma folga por semana.`);
        return;
      }
    }

    const chave = chaveData(ano, mes, dia);
    const { error } = await db.from('alteracoes').upsert({ data: chave, nomes: escolhidos });
    if (error) {
      alert('Erro ao salvar: ' + error.message);
      return;
    }
    alteracoes[chave] = escolhidos;
    mostrarDia(ano, mes, dia);
  };

  caixaEdicao.append(salvarBtn);
}

editarDia.onclick = function () {
  mostrarEdicao();
};

function desenharCalendario() {
  // Abre no mês de início da escala, ou no mês atual se ele já tiver passado
  const hoje = new Date();
  const base = hoje < INICIO_ESCALA ? INICIO_ESCALA : hoje;
  const ano = base.getFullYear();
  const mes = base.getMonth();
  const primeiroDia = new Date(ano, mes, 1).getDay();
  const diasNoMes = new Date(ano, mes + 1, 0).getDate();

  tituloMes.textContent = base.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  grade.innerHTML = '';

  nomesDiasSemana.forEach(nome => {
    const cab = document.createElement('div');
    cab.className = 'cabecalhoSemana';
    cab.textContent = nome;
    grade.append(cab);
  });

  for (let i = 0; i < primeiroDia; i++) {
    const vazia = document.createElement('div');
    vazia.className = 'celulaDia vazia';
    grade.append(vazia);
  }

  for (let dia = 1; dia <= diasNoMes; dia++) {
    const celula = document.createElement('div');
    celula.className = 'celulaDia';
    if (diaSelecionado && diaSelecionado.dia === dia && diaSelecionado.mes === mes && diaSelecionado.ano === ano) {
      celula.classList.add('selecionado');
    }

    const numero = document.createElement('strong');
    numero.textContent = dia;

    const qtd = document.createElement('p');
    qtd.textContent = folgasDoDia(ano, mes, dia).length + ' de folga';

    celula.append(numero, qtd);
    celula.onclick = () => mostrarDia(ano, mes, dia);
    grade.append(celula);
  }
}

botaoEnviar.onclick = async function () {
  if (!garantirSenha()) return;

  const nome = campoNome.value.trim();
  const setor = campoSetor.value;

  if (nome === '' || setor === '') {
    alert('Preencha todos os campos');
    return;
  }

  const jaExiste = funcionarios.some(f => normalizar(f.nome) === normalizar(nome));
  if (jaExiste) {
    alert('Funcionário já cadastrado');
    return;
  }

  const { error } = await db.from('funcionarios').insert({ nome, setor });
  if (error) {
    alert('Erro ao cadastrar: ' + error.message);
    return;
  }

  funcionarios.push({ nome, setor });
  desenharLista();

  campoNome.value = '';
  campoSetor.value = '';
};

async function iniciar() {
  await carregarDados();
  mostrarAba('cadastro');
  desenharLista();
}

iniciar();
