"use strict";
const KEY = "central_solicitacoes_v1";
const CATS = ["TI", "RH", "Financeiro", "Compras", "Operações"];
const STATUS = { recebida: "Recebida", analise: "Em análise", pendente: "Pendente de informações", andamento: "Em andamento", concluida: "Concluída", rejeitada: "Rejeitada" };
const EXIGE_JUST = ["pendente", "rejeitada"];
const FINAIS = ["concluida", "rejeitada"];
/* Semáforo: r=vermelho, o=laranja, y=amarelo, g=verde */
const NIVEL = { rejeitada: "n-r", pendente: "n-o", recebida: "n-y", analise: "n-y", andamento: "n-g", concluida: "n-g" };
const $ = (s) => document.querySelector(s);
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- Datas ---------- */
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const hoje = () => iso(new Date());
const somaDias = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d; };
const br = (s) => s.split("-").reverse().join("/");
const brHora = (s) => new Date(s).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

/* ---------- Armazenamento (localStorage) ---------- */
const idFmt = (n) => "SOL-" + String(n).padStart(4, "0");
let db = JSON.parse(localStorage.getItem(KEY) || "null") || criarSeed();
const salvar = () => localStorage.setItem(KEY, JSON.stringify(db));

/* Dados fictícios da primeira execução: [título, descrição, categoria, solicitante, dias desde envio, dias até a data desejada, [status...]] */
function criarSeed() {
  const base = [
    ["Notebook novo para a equipe de vendas", "Solicito um notebook com 16 GB de RAM para a nova analista de vendas que inicia na próxima semana.", "TI", "Marina Souza", -9, -2, ["recebida", "analise", "andamento"]],
    ["Atualização de dados no sistema de ponto", "Preciso corrigir o registro de ponto do dia 28 por falha na leitura biométrica na entrada.", "RH", "Carlos Menezes", -5, 4, ["recebida", "analise"]],
    ["Reembolso de despesas de viagem", "Reembolso das despesas da visita ao cliente em Goiânia, com notas fiscais já digitalizadas.", "Financeiro", "Ana Paula Lima", -12, -6, ["recebida", "analise", "concluida"]],
    ["Compra de cadeiras ergonômicas", "Compra de 6 cadeiras ergonômicas para a sala do time de atendimento, conforme laudo de ergonomia.", "Compras", "Rafael Duarte", -7, 10, ["recebida", "analise", "pendente"]],
    ["Troca de lâmpadas do almoxarifado", "Várias lâmpadas do almoxarifado queimaram e o corredor está com pouca iluminação.", "Operações", "Joana Ferreira", -3, 2, ["recebida"]],
    ["Acesso ao painel de relatórios", "Solicito acesso de leitura ao painel de relatórios financeiros para acompanhar o fechamento mensal.", "TI", "Pedro Alves", -6, 3, ["recebida", "analise", "rejeitada"]],
    ["Contratação de estagiário de dados", "Abertura de vaga de estágio em dados para apoiar a área de operações a partir de janeiro.", "RH", "Luciana Prado", -4, 15, ["recebida", "analise", "andamento"]],
    ["Cotação de licenças de software", "Cotação com três fornecedores para 20 licenças do software de design usado pelo marketing.", "Compras", "Bruno Martins", -10, -4, ["recebida", "analise", "pendente"]],
    ["Revisão do fluxo de entrada de materiais", "Revisar o fluxo de recebimento de materiais, que está gerando fila na doca nos horários de pico.", "Operações", "Tatiane Rocha", -2, 20, ["recebida", "analise"]],
  ];
  const justs = { pendente: "Informe o centro de custo e o número do orçamento aprovado.", rejeitada: "Acesso restrito à diretoria. Solicite pelo gestor da área." };
  const itens = base.map((b, i) => {
    const sent = somaDias(b[4]);
    sent.setHours(9, 0, 0, 0);
    const historico = b[6].map((st, k) => ({ status: st, em: new Date(sent.getTime() + k * 86400000 * 0.8).toISOString(), just: justs[st] || "" }));
    return { id: idFmt(i + 1), titulo: b[0], descricao: b[1], categoria: b[2], solicitante: b[3], envio: iso(sent), desejada: iso(somaDias(b[5])), status: b[6][b[6].length - 1], historico };
  });
  const d = { seq: itens.length, itens };
  localStorage.setItem(KEY, JSON.stringify(d));
  return d;
}

/* ---------- Tema claro/escuro ---------- */
function aplicarTema(t) {
  document.documentElement.dataset.theme = t;
  $("#tema").textContent = t === "dark" ? "☀ Claro" : "☾ Escuro";
  localStorage.setItem("central_tema", t);
}
aplicarTema(localStorage.getItem("central_tema") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
$("#tema").onclick = () => aplicarTema(document.documentElement.dataset.theme === "dark" ? "light" : "dark");

/* ---------- Pop-up de exemplo ---------- */
function popup(titulo, html) {
  $("#dlgTitulo").textContent = titulo;
  $("#dlgCorpo").innerHTML = html;
  $("#dlg").showModal();
}
$("#dlgOk").onclick = () => $("#dlg").close();

/* ---------- Navegação ---------- */
document.querySelectorAll("[data-go]").forEach((b) => (b.onclick = () => ir(b.dataset.go)));
function ir(tela, id) { ({ painel: telaPainel, nova: telaNova, detalhe: telaDetalhe, ok: telaOk })[tela](id); window.scrollTo(0, 0); }

/* ---------- Tela: nova solicitação ---------- */
const EXEMPLOS = {
  titulo: "Instalar o Excel no notebook do financeiro",
  descricao: "Preciso do Excel instalado no notebook da equipe para fechar o relatório mensal até o dia 15.",
  categoria: "TI",
  solicitante: "Nome e sobrenome, como Marina Souza",
  desejada: () => br(iso(somaDias(7))),
};
const ROTULOS = { titulo: "Título", descricao: "Descrição", categoria: "Categoria", solicitante: "Solicitante", desejada: "Data desejada" };

function campo(nome, rotulo, inner) {
  return `<div class="field ${nome === "descricao" ? "full" : ""}" id="f-${nome}"><label for="${nome}">${rotulo}</label>${inner}<div class="msg" id="m-${nome}"></div></div>`;
}

function telaNova() {
  $("#app").innerHTML = `<h1>Nova solicitação</h1><p class="sub">Preencha todos os campos para o pedido chegar completo ao atendimento.</p>
  <form class="card" id="form" novalidate><div class="grid">
    ${campo("titulo", "Título", '<input id="titulo" maxlength="100">')}
    ${campo("solicitante", "Solicitante", '<input id="solicitante" maxlength="80">')}
    ${campo("descricao", "Descrição (mínimo 20 caracteres)", '<textarea id="descricao"></textarea>')}
    ${campo("categoria", "Categoria", `<select id="categoria"><option value="">Selecione</option>${CATS.map((c) => `<option>${c}</option>`).join("")}</select>`)}
    ${campo("desejada", "Data desejada para resolução", `<input type="date" id="desejada" min="${hoje()}">`)}
    <div class="field"><label for="envio">Data de envio</label><input id="envio" value="${br(hoje())}" readonly><span class="hint">Preenchida automaticamente.</span></div>
  </div><p><button class="primary" type="submit">Enviar solicitação</button></p></form>`;
  $("#form").onsubmit = enviar;
}

/* Valida o formulário e devolve { erros, vazios } */
function validar(v) {
  const erros = {}, vazios = [];
  for (const k of Object.keys(ROTULOS)) if (!v[k].trim()) { erros[k] = `Preencha o campo ${ROTULOS[k].toLowerCase()}.`; vazios.push(k); }
  if (!erros.descricao && v.descricao.trim().length < 20) erros.descricao = `A descrição tem ${v.descricao.trim().length} caracteres. Escreva pelo menos 20.`;
  if (!erros.desejada && v.desejada < hoje()) erros.desejada = `Escolha uma data a partir de hoje (${br(hoje())}).`;
  return { erros, vazios };
}

function enviar(e) {
  e.preventDefault();
  const v = {}; Object.keys(ROTULOS).forEach((k) => (v[k] = $("#" + k).value));
  const { erros, vazios } = validar(v);
  document.querySelectorAll(".field").forEach((f) => f.classList.remove("err"));
  const nomes = Object.keys(erros);
  nomes.forEach((k) => { $("#f-" + k).classList.add("err"); $("#m-" + k).textContent = erros[k]; });
  if (nomes.length) {
    if (vazios.length) {
      const ex = vazios.map((k) => `<p><b>${ROTULOS[k]}</b>${esc(typeof EXEMPLOS[k] === "function" ? EXEMPLOS[k]() : EXEMPLOS[k])}</p>`).join("");
      popup("Veja como preencher", ex);
    }
    $("#" + nomes[0]).focus();
    return;
  }
  db.seq++;
  const agora = new Date().toISOString();
  const nova = { id: idFmt(db.seq), titulo: v.titulo.trim(), descricao: v.descricao.trim(), categoria: v.categoria, solicitante: v.solicitante.trim(), envio: hoje(), desejada: v.desejada, status: "recebida", historico: [{ status: "recebida", em: agora, just: "" }] };
  db.itens.unshift(nova); salvar();
  ir("ok", nova.id);
}

/* ---------- Tela: confirmação ---------- */
function telaOk(id) {
  $("#app").innerHTML = `<div class="card ok-box"><p>Solicitação registrada. Guarde o número para consultar o andamento:</p><div class="id">${id}</div>
  <p><button class="primary" id="ver">Ver detalhes</button> <button id="outra">Nova solicitação</button> <button id="painel">Ir ao painel</button></p></div>`;
  $("#ver").onclick = () => ir("detalhe", id); $("#outra").onclick = () => ir("nova"); $("#painel").onclick = () => ir("painel");
}

/* ---------- Tela: painel ---------- */
const atrasada = (s) => s.desejada < hoje() && !FINAIS.includes(s.status);
const filtros = { status: "", categoria: "", busca: "" };

function telaPainel() {
  $("#app").innerHTML = `<h1>Painel de acompanhamento</h1><p class="sub">Todas as solicitações em um só lugar. Pedidos com data vencida aparecem destacados.</p>
  <div class="card filtros">
    <div><label for="fb">Buscar pelo identificador</label><input id="fb" placeholder="Ex.: SOL-0003" value="${esc(filtros.busca)}"></div>
    <div><label for="fs">Status</label><select id="fs"><option value="">Todos</option>${Object.entries(STATUS).map(([k, t]) => `<option value="${k}" ${filtros.status === k ? "selected" : ""}>${t}</option>`).join("")}</select></div>
    <div><label for="fc">Categoria</label><select id="fc"><option value="">Todas</option>${CATS.map((c) => `<option ${filtros.categoria === c ? "selected" : ""}>${c}</option>`).join("")}</select></div>
  </div><div class="card tabela" id="lista"></div>`;
  $("#fb").oninput = (e) => { filtros.busca = e.target.value; lista(); };
  $("#fs").onchange = (e) => { filtros.status = e.target.value; lista(); };
  $("#fc").onchange = (e) => { filtros.categoria = e.target.value; lista(); };
  lista();
}

/* Desenha a tabela aplicando os filtros */
function lista() {
  const b = filtros.busca.trim().toUpperCase();
  const itens = db.itens.filter((s) => (!filtros.status || s.status === filtros.status) && (!filtros.categoria || s.categoria === filtros.categoria) && (!b || s.id.includes(b)));
  $("#lista").innerHTML = itens.length ? `<table><thead><tr><th>ID</th><th>Título</th><th>Categoria</th><th>Solicitante</th><th>Enviada em</th><th>Data desejada</th><th>Status</th></tr></thead><tbody>${itens.map((s) =>
    `<tr class="row ${atrasada(s) ? "late" : ""}" tabindex="0" data-id="${s.id}"><td><b>${s.id}</b></td><td>${esc(s.titulo)}</td><td>${s.categoria}</td><td>${esc(s.solicitante)}</td><td>${br(s.envio)}</td><td>${br(s.desejada)}${atrasada(s) ? '<span class="tag n-r late-tag">Prazo vencido</span>' : ""}</td><td><span class="tag ${NIVEL[s.status]}">${STATUS[s.status]}</span></td></tr>`).join("")}</tbody></table>` : '<div class="vazio">Nenhuma solicitação encontrada com esses filtros.</div>';
  document.querySelectorAll("tr.row").forEach((r) => { r.onclick = () => ir("detalhe", r.dataset.id); r.onkeydown = (e) => e.key === "Enter" && ir("detalhe", r.dataset.id); });
}

/* ---------- Tela: detalhes ---------- */
function telaDetalhe(id) {
  const s = db.itens.find((x) => x.id === id);
  $("#app").innerHTML = `<p><button id="volta">← Voltar ao painel</button></p>
  <div class="card"><h1>${s.id} · ${esc(s.titulo)}</h1><p class="sub"><span class="tag ${NIVEL[s.status]}">${STATUS[s.status]}</span>${atrasada(s) ? '<span class="tag n-r late-tag">Prazo vencido</span>' : ""}</p>
  <dl class="dl"><dt>Descrição</dt><dd>${esc(s.descricao)}</dd><dt>Categoria</dt><dd>${s.categoria}</dd><dt>Solicitante</dt><dd>${esc(s.solicitante)}</dd><dt>Data de envio</dt><dd>${br(s.envio)}</dd><dt>Data desejada</dt><dd>${br(s.desejada)}</dd></dl></div>
  <div class="card"><h2>Atualizar status</h2><div class="grid">
    <div class="field" id="f-novo"><label for="novo">Novo status</label><select id="novo">${Object.entries(STATUS).map(([k, t]) => `<option value="${k}" ${k === s.status ? "selected" : ""}>${t}</option>`).join("")}</select><div class="msg" id="m-novo"></div></div>
    <div class="field" id="f-just"><label for="just">Justificativa <span class="hint" id="obrig">(opcional)</span></label><textarea id="just"></textarea><div class="msg" id="m-just"></div></div>
  </div><p><button class="primary" id="atualiza">Atualizar status</button></p></div>
  <div class="card"><h2>Histórico</h2><ul class="hist">${[...s.historico].reverse().map((h) => `<li><b>${STATUS[h.status]}</b> <span class="hint">${brHora(h.em)}</span>${h.just ? `<br>${esc(h.just)}` : ""}</li>`).join("")}</ul></div>`;
  $("#volta").onclick = () => ir("painel");
  $("#novo").onchange = () => { $("#obrig").textContent = EXIGE_JUST.includes($("#novo").value) ? "(obrigatória para este status)" : "(opcional)"; };
  $("#atualiza").onclick = () => {
    const novo = $("#novo").value, just = $("#just").value.trim();
    ["novo", "just"].forEach((k) => $("#f-" + k).classList.remove("err"));
    if (novo === s.status) { $("#f-novo").classList.add("err"); $("#m-novo").textContent = "Escolha um status diferente do atual."; return; }
    if (EXIGE_JUST.includes(novo) && !just) {
      $("#f-just").classList.add("err"); $("#m-just").textContent = "Explique o motivo para este status.";
      popup("Veja como preencher", `<p><b>Justificativa</b>${novo === "rejeitada" ? "Acesso restrito à diretoria. Solicite pelo gestor da área." : "Informe o centro de custo e o número do orçamento aprovado."}</p>`);
      $("#just").focus(); return;
    }
    s.status = novo; s.historico.push({ status: novo, em: new Date().toISOString(), just }); salvar(); telaDetalhe(id);
  };
}

telaPainel();
