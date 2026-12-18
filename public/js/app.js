/* Cardápio — frontend.
   Dois modos, sempre declarados na UI:
   - API ligada (servidor local/VM): refeições em SQLite via /api/refeicoes.
   - Publicado estático (ex.: Vercel): sem API, refeições guardadas só
     neste dispositivo (localStorage) e cálculo local a partir do mesmo
     alimentos.json. Nada é enviado para servidor nenhum neste modo. */
(function () {
  'use strict';
  const { calcularNutricao, DIAS, TIPOS } = window.CardapioNutricao;
  const CHAVE_LOCAL = 'cardapio-refeicoes-v1';

  const $ = (id) => document.getElementById(id);
  let alimentos = {};
  let quantidades = {};
  let modoApi = false;
  let refeicoes = [];

  const eur = (v) => '€' + Number(v).toFixed(2).replace('.', ',');

  function preencherSelect(el, valores) {
    el.innerHTML = valores.map((v) => `<option>${v}</option>`).join('');
  }

  function menuAtual() {
    const itens = [];
    for (const [nome, qtd] of Object.entries(quantidades)) {
      for (let i = 0; i < qtd; i++) itens.push(nome);
    }
    return itens;
  }

  function atualizarTotal() {
    const itens = menuAtual();
    if (!itens.length) {
      $('total').textContent = 'Escolhe pelo menos um alimento.';
      return;
    }
    const c = calcularNutricao(itens, alimentos);
    $('total').textContent =
      `${itens.length} porção(ões) · ${c.calorias} kcal · ${eur(c.custo)} (estimado)`;
  }

  function desenharAlimentos() {
    const grade = $('alimentos');
    grade.innerHTML = '';
    for (const [nome, v] of Object.entries(alimentos)) {
      quantidades[nome] = quantidades[nome] || 0;
      const div = document.createElement('div');
      div.className = 'alimento';
      div.innerHTML =
        `<span><span class="nome"></span>` +
        `<span class="valores">${v.calorias} kcal · ${eur(v.custo)}/porção</span></span>` +
        `<span class="qtd"><button type="button" aria-label="Menos">−</button>` +
        `<output>${quantidades[nome]}</output>` +
        `<button type="button" aria-label="Mais">+</button></span>`;
      div.querySelector('.nome').textContent = nome;
      const [menos, mais] = div.querySelectorAll('button');
      const saida = div.querySelector('output');
      menos.addEventListener('click', () => {
        quantidades[nome] = Math.max(0, quantidades[nome] - 1);
        saida.textContent = quantidades[nome];
        atualizarTotal();
      });
      mais.addEventListener('click', () => {
        quantidades[nome] = Math.min(20, quantidades[nome] + 1);
        saida.textContent = quantidades[nome];
        atualizarTotal();
      });
      grade.appendChild(div);
    }
    $('nota-base').textContent =
      `Base pequena: ${Object.keys(alimentos).length} alimentos. ` +
      'Alimento fora da lista não entra no cálculo — a API recusa-o com erro claro.';
    atualizarTotal();
  }

  function desenharLista() {
    const lista = $('lista');
    lista.innerHTML = '';
    $('vazio').hidden = refeicoes.length > 0;
    let kcal = 0;
    let custo = 0;
    for (const r of refeicoes) {
      kcal += Number(r.calorias) || 0;
      custo += Number(r.custo) || 0;
      const li = document.createElement('li');
      const esquerda = document.createElement('div');
      const cab = document.createElement('div');
      cab.className = 'cab';
      cab.textContent = `${r.dia} · ${r.tipo}${r.horario ? ' · ' + r.horario : ''}`;
      const menu = document.createElement('div');
      menu.className = 'menu';
      menu.textContent = r.menu;
      const apagar = document.createElement('button');
      apagar.className = 'apagar';
      apagar.textContent = 'Apagar';
      apagar.addEventListener('click', () => apagarRefeicao(r.id));
      esquerda.append(cab, menu, apagar);
      const nums = document.createElement('div');
      nums.className = 'nums';
      nums.textContent = `${r.calorias} kcal\n${eur(r.custo)}`;
      li.append(esquerda, nums);
      lista.appendChild(li);
    }
    $('resumo').textContent = refeicoes.length
      ? `${refeicoes.length} refeição(ões) · total ${kcal} kcal · ${eur(custo)} (estimado)`
      : '';
  }

  function guardarLocal() {
    localStorage.setItem(CHAVE_LOCAL, JSON.stringify(refeicoes));
  }
  function lerLocal() {
    try {
      const dados = JSON.parse(localStorage.getItem(CHAVE_LOCAL) || '[]');
      return Array.isArray(dados) ? dados : [];
    } catch {
      return [];
    }
  }

  async function carregarRefeicoes() {
    if (modoApi) {
      const resp = await fetch('api/refeicoes');
      if (!resp.ok) throw new Error('API respondeu ' + resp.status);
      refeicoes = await resp.json();
    } else {
      refeicoes = lerLocal();
    }
    desenharLista();
  }

  async function apagarRefeicao(id) {
    try {
      if (modoApi) {
        const resp = await fetch('api/refeicoes/' + id, { method: 'DELETE' });
        if (!resp.ok) throw new Error('API respondeu ' + resp.status);
      } else {
        refeicoes = refeicoes.filter((r) => r.id !== id);
        guardarLocal();
      }
      await carregarRefeicoes();
    } catch (err) {
      mostrarErro('Não foi possível apagar: ' + err.message);
    }
  }

  function mostrarErro(msg) {
    $('erro').textContent = msg;
    $('erro').hidden = !msg;
  }

  async function guardar(evento) {
    evento.preventDefault();
    mostrarErro('');
    const itens = menuAtual();
    if (!itens.length) return mostrarErro('Escolhe pelo menos um alimento.');
    const corpo = {
      dia: $('dia').value,
      tipo: $('tipo').value,
      menu: itens.join(', '),
      horario: $('horario').value || null,
    };
    try {
      if (modoApi) {
        const resp = await fetch('api/refeicoes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(corpo),
        });
        const dados = await resp.json().catch(() => ({}));
        if (!resp.ok) throw new Error(dados.error || 'API respondeu ' + resp.status);
      } else {
        const c = calcularNutricao(itens, alimentos);
        refeicoes.push({
          id: Date.now(),
          ...corpo,
          calorias: c.calorias,
          custo: c.custo,
        });
        guardarLocal();
      }
      quantidades = {};
      desenharAlimentos();
      await carregarRefeicoes();
    } catch (err) {
      mostrarErro('Não foi possível guardar: ' + err.message);
    }
  }

  async function iniciar() {
    preencherSelect($('dia'), DIAS);
    preencherSelect($('tipo'), TIPOS);
    $('form').addEventListener('submit', guardar);

    // Deteta a API; sem ela, modo local honesto.
    try {
      const resp = await fetch('api/health');
      modoApi = resp.ok;
    } catch {
      modoApi = false;
    }
    $('modo').textContent = modoApi
      ? 'Modo API: refeições guardadas no servidor (SQLite)'
      : 'Modo local: sem API nesta versão — refeições só neste dispositivo';

    try {
      const resp = await fetch('alimentos.json');
      if (!resp.ok) throw new Error('alimentos.json respondeu ' + resp.status);
      alimentos = await resp.json();
    } catch (err) {
      mostrarErro('Não foi possível carregar a base de alimentos: ' + err.message);
      return;
    }
    desenharAlimentos();
    try {
      await carregarRefeicoes();
    } catch (err) {
      mostrarErro('Não foi possível carregar as refeições: ' + err.message);
    }
  }

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {
      /* PWA é bónus; sem service worker a página continua a funcionar. */
    });
  }
  iniciar();
})();
