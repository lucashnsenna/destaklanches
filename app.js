const THEME_KEY = 'destak_lanches_theme_v2';
// Altere para o número de destino com DDI + DDD + número (ex.: '5519999999999')
const WHATSAPP_NUMBER = '5519999999999';

const WEEK_DAYS = [
  { key: 'seg', label: 'Segunda' },
  { key: 'ter', label: 'Terça' },
  { key: 'qua', label: 'Quarta' },
  { key: 'qui', label: 'Quinta' },
  { key: 'sex', label: 'Sexta' },
  { key: 'sab', label: 'Sábado' },
  { key: 'dom', label: 'Domingo' },
];

const SECTORS = ['Delivery', 'Mesa', 'Balcão'];

const STOCK_ITEMS = [
  'canudo soda italiana',
  'copo plastico 200ml',
  'copo plastico 50ml',
  'palito de dente',
  'papel de boca',
  'papel embrulho',
  'pazinha de molho',
  'sacola plastica grande',
  'sacola plastica pequena',
  'sal',
  'xarope soda italiana frutas vermelhas',
  'xarope soda italiana maçã verde',
  'xarope soda italiana melancia',
  'xarope soda italiana morango',
].sort((a, b) => a.localeCompare(b, 'pt-BR'));

let questionsList = [];
let appState = {
  answers: {},
  notes: {},
  stock: {},
  validity: [],
  requisitions: [],
  schedule: {
    weekStart: '',
    weekEnd: '',
    willClose: null,
    closedDays: [],
    employees: [],
    finalized: false,
  },
};

let activeTab = 'checklist';
let showValidationErrors = false;
let pendingReportMeta = null;
let passMode = 'unlock-schedule';
let adminSessionPass = '';
let isScheduleUnlocked = false;
let isChecklistAdminUnlocked = false;
let pickedDayKey = '';
let pickedSector = '';
let draftAssignments = [];
let syncTimer = null;

const syncStatusEl = document.getElementById('sync-status');
const checklistEl = document.getElementById('checklist');
const stockListEl = document.getElementById('stock-list');
const validityListEl = document.getElementById('validity-list');
const reqListEl = document.getElementById('req-list');
const scheduleListEl = document.getElementById('schedule-list');
const schedulePublicBoardEl = document.getElementById('schedule-public-board');
const scheduleWeekRangeEl = document.getElementById('schedule-week-range');
const historyListEl = document.getElementById('history-list');

const toggleChecklistAdminBtn = document.getElementById('toggle-checklist-admin-btn');
const lockChecklistAdminBtn = document.getElementById('lock-checklist-admin-btn');
const checklistAdminCard = document.getElementById('checklist-admin-card');
const checklistAdminForm = document.getElementById('checklist-admin-form');
const newQuestionInput = document.getElementById('new-question-input');

const validityForm = document.getElementById('validity-form');
const valDescInput = document.getElementById('val-desc');
const valDateInput = document.getElementById('val-date');
const valQtyInput = document.getElementById('val-qty');

const reqForm = document.getElementById('req-form');
const reqDescInput = document.getElementById('req-desc');
const reqQtyInput = document.getElementById('req-qty');

const scheduleWorkspaceEl = document.getElementById('schedule-workspace');
const startScheduleBtn = document.getElementById('start-schedule-btn');
const lockScheduleBtn = document.getElementById('lock-schedule-btn');
const openChangePassBtn = document.getElementById('open-change-pass-btn');

const weekStartInput = document.getElementById('week-start-input');
const weekEndInput = document.getElementById('week-end-input');
const closureSimBtn = document.getElementById('closure-sim-btn');
const closureNaoBtn = document.getElementById('closure-nao-btn');
const closureDaysBox = document.getElementById('closure-days-box');
const closureDaysGrid = document.getElementById('closure-days-grid');
const closedDaysSummary = document.getElementById('closed-days-summary');

const employeeForm = document.getElementById('employee-form');
const empNameInput = document.getElementById('emp-name');
const sectorButtons = document.querySelectorAll('.sector-btn');
const workDaysGrid = document.getElementById('work-days-grid');
const addDaySectorBtn = document.getElementById('add-day-sector-btn');
const draftAssignmentsList = document.getElementById('draft-assignments-list');
const empErrorEl = document.getElementById('emp-error');
const finalizeScheduleBtn = document.getElementById('finalize-schedule-btn');
const scheduleFinalizedBanner = document.getElementById('schedule-finalized-banner');
const scheduleHintEl = document.getElementById('schedule-hint');

const resetBtn = document.getElementById('reset-btn');
const refreshBtn = document.getElementById('refresh-btn');
const themeBtn = document.getElementById('theme-btn');
const whatsappBtn = document.getElementById('whatsapp-btn');
const stockWhatsappBtn = document.getElementById('stock-whatsapp-btn');
const validityWhatsappBtn = document.getElementById('validity-whatsapp-btn');
const reqWhatsappBtn = document.getElementById('req-whatsapp-btn');
const scheduleWhatsappBtn = document.getElementById('schedule-whatsapp-btn');

const statusCountEl = document.getElementById('status-count');
const statusPctEl = document.getElementById('status-pct');
const progressBarEl = document.getElementById('progress-bar');
const stockCountEl = document.getElementById('stock-count');
const stockPctEl = document.getElementById('stock-pct');
const stockBarEl = document.getElementById('stock-bar');

const footerHintEl = document.getElementById('footer-hint');
const validityHintEl = document.getElementById('validity-hint');
const reqHintEl = document.getElementById('req-hint');

const histTypeFilter = document.getElementById('hist-type-filter');
const histFromFilter = document.getElementById('hist-from-filter');
const histToFilter = document.getElementById('hist-to-filter');
const histSearchBtn = document.getElementById('hist-search-btn');
const histLastWeekBtn = document.getElementById('hist-last-week-btn');
const histLastMonthBtn = document.getElementById('hist-last-month-btn');

const responsibleModal = document.getElementById('responsible-modal');
const responsibleForm = document.getElementById('responsible-form');
const responsibleInput = document.getElementById('responsible-input');
const responsibleError = document.getElementById('responsible-error');
const modalCancelBtn = document.getElementById('modal-cancel-btn');

const passModal = document.getElementById('schedule-pass-modal');
const passModalTitle = document.getElementById('pass-modal-title');
const passModalDesc = document.getElementById('pass-modal-desc');
const passForm = document.getElementById('schedule-pass-form');
const currentPassGroup = document.getElementById('current-pass-group');
const unlockPassGroup = document.getElementById('unlock-pass-group');
const newPassGroup = document.getElementById('new-pass-group');
const currentPassInput = document.getElementById('current-pass-input');
const unlockPassInput = document.getElementById('unlock-pass-input');
const newPassInput = document.getElementById('new-pass-input');
const passModalError = document.getElementById('pass-modal-error');
const passModalCancelBtn = document.getElementById('pass-modal-cancel-btn');

const menuTabs = document.querySelectorAll('.menu-tab');
const modulePanels = document.querySelectorAll('.module-panel');

function getDefaultWeekDates() {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diffToMonday);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const toISO = (d) => d.toISOString().slice(0, 10);
  return { weekStart: toISO(monday), weekEnd: toISO(sunday) };
}

function setSyncStatus(text, isError = false) {
  syncStatusEl.textContent = text;
  syncStatusEl.style.color = isError ? 'var(--nao-bg)' : 'var(--soda)';
}

async function apiFetch(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Erro na comunicação com o servidor.');
  }
  return data;
}

async function loadFromServer() {
  try {
    setSyncStatus('↻ Sincronizando com MySQL...');
    const data = await apiFetch('/api/bootstrap');
    const defaults = getDefaultWeekDates();

    questionsList = Array.isArray(data.questions) ? data.questions : [];
    const ops = data.operations || {};
    const sch = data.schedule || {};

    appState = {
      answers: ops.answers || {},
      notes: ops.notes || {},
      stock: ops.stock || {},
      validity: Array.isArray(ops.validity) ? ops.validity : [],
      requisitions: Array.isArray(ops.requisitions) ? ops.requisitions : [],
      schedule: {
        weekStart: sch.weekStart || defaults.weekStart,
        weekEnd: sch.weekEnd || defaults.weekEnd,
        willClose: sch.willClose ?? null,
        closedDays: Array.isArray(sch.closedDays) ? sch.closedDays : [],
        employees: Array.isArray(sch.employees) ? sch.employees : [],
        finalized: Boolean(sch.finalized),
      },
    };

    renderAll();
    setSyncStatus('● Conectado e sincronizado (MySQL)');
  } catch (err) {
    setSyncStatus(`⚠️ ${err.message}`, true);
  }
}

function saveOperationsDebounced() {
  setSyncStatus('↻ Salvando alterações...');
  clearTimeout(syncTimer);
  syncTimer = setTimeout(async () => {
    try {
      await apiFetch('/api/state/operations', {
        method: 'PUT',
        body: JSON.stringify({
          payload: {
            answers: appState.answers,
            notes: appState.notes,
            stock: appState.stock,
            validity: appState.validity,
            requisitions: appState.requisitions,
          },
        }),
      });
      setSyncStatus('● Salvo online no MySQL');
    } catch (err) {
      setSyncStatus(`⚠️ Erro ao salvar: ${err.message}`, true);
    }
  }, 350);
}

async function saveScheduleOnline() {
  try {
    setSyncStatus('↻ Salvando escala para todos os dispositivos...');
    await apiFetch('/api/state/schedule', {
      method: 'PUT',
      body: JSON.stringify({
        password: adminSessionPass,
        payload: appState.schedule,
      }),
    });
    setSyncStatus('● Escala publicada online para todos');
  } catch (err) {
    setSyncStatus(`⚠️ ${err.message}`, true);
  }
}

function initTheme() {
  if (localStorage.getItem(THEME_KEY) === 'dark') {
    document.body.classList.add('dark-mode');
    themeBtn.textContent = '☀️ Modo claro';
  }
}

themeBtn.addEventListener('click', () => {
  const isDark = document.body.classList.toggle('dark-mode');
  localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
  themeBtn.textContent = isDark ? '☀️ Modo claro' : '🌙 Modo noturno';
});

refreshBtn.addEventListener('click', () => {
  loadFromServer();
  if (activeTab === 'historico') loadHistory();
});

menuTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    activeTab = tab.dataset.tab;
    menuTabs.forEach((t) => t.classList.toggle('active', t === tab));
    modulePanels.forEach((panel) => {
      panel.classList.toggle('active', panel.id === `panel-${activeTab}`);
    });
    if (activeTab === 'historico') {
      loadHistory();
    }
  });
});

toggleChecklistAdminBtn.addEventListener('click', () => {
  if (isChecklistAdminUnlocked) {
    checklistAdminCard.style.display = checklistAdminCard.style.display === 'none' ? 'block' : 'none';
  } else {
    openPassModal('unlock-checklist-admin');
  }
});

lockChecklistAdminBtn.addEventListener('click', () => {
  isChecklistAdminUnlocked = false;
  checklistAdminCard.style.display = 'none';
  renderChecklist();
});

checklistAdminForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const question = newQuestionInput.value.trim();
  if (!question) return;

  try {
    await apiFetch('/api/checklist-items', {
      method: 'POST',
      body: JSON.stringify({ password: adminSessionPass, question }),
    });
    newQuestionInput.value = '';
    await loadFromServer();
  } catch (err) {
    alert(err.message);
  }
});

async function deleteChecklistQuestion(id) {
  if (!confirm('Remover esta pergunta do checklist?')) return;
  try {
    await apiFetch(`/api/checklist-items/${id}`, {
      method: 'DELETE',
      body: JSON.stringify({ password: adminSessionPass }),
    });
    delete appState.answers[id];
    delete appState.notes[id];
    saveOperationsDebounced();
    await loadFromServer();
  } catch (err) {
    alert(err.message);
  }
}

function getAnsweredCount(answers) {
  return questionsList.filter((q) => answers[q.id] === 'sim' || answers[q.id] === 'nao').length;
}

function toggleAnswer(id, value) {
  if (appState.answers[id] === value) {
    delete appState.answers[id];
  } else {
    appState.answers[id] = value;
  }
  saveOperationsDebounced();

  if (getAnsweredCount(appState.answers) === questionsList.length) {
    showValidationErrors = false;
  }
  renderChecklist();
}

function updateNote(id, text) {
  appState.notes[id] = text;
  saveOperationsDebounced();
}

function updateProgress(answers) {
  const total = questionsList.length;
  const answered = getAnsweredCount(answers);
  const remaining = total - answered;
  const pct = total > 0 ? Math.round((answered / total) * 100) : 0;

  statusCountEl.textContent = `${answered} de ${total} respondidos`;
  statusPctEl.textContent = `${pct}%`;
  progressBarEl.style.width = `${pct}%`;

  footerHintEl.classList.remove('error', 'ready');

  if (total === 0) {
    footerHintEl.textContent = 'Nenhum item cadastrado no checklist.';
  } else if (answered === total) {
    footerHintEl.textContent = 'Tudo respondido! Pronto para salvar online e enviar no WhatsApp.';
    footerHintEl.classList.add('ready');
  } else if (showValidationErrors) {
    footerHintEl.textContent = `Envio bloqueado: falta responder ${remaining} pergunta(s).`;
    footerHintEl.classList.add('error');
  } else {
    footerHintEl.textContent = `Obrigatório responder todas as perguntas (${remaining} restante(s)).`;
  }
}

function renderChecklist() {
  const { answers, notes } = appState;
  updateProgress(answers);
  checklistEl.innerHTML = '';

  questionsList.forEach((item, index) => {
    const current = answers[item.id] ?? null;
    const isNao = current === 'nao';
    const isUnanswered = current !== 'sim' && current !== 'nao';

    const li = document.createElement('li');
    li.className = 'row';
    if (isNao) li.classList.add('nao-alert');
    if (showValidationErrors && isUnanswered) li.classList.add('unanswered-highlight');

    const mainRow = document.createElement('div');
    mainRow.className = 'row-main';

    const left = document.createElement('div');
    left.className = 'row-left';

    const idxEl = document.createElement('span');
    idxEl.className = 'row-index';
    idxEl.textContent = String(index + 1).padStart(2, '0');

    const textEl = document.createElement('span');
    textEl.className = 'row-question';
    textEl.textContent = item.question;

    left.append(idxEl, textEl);

    const btns = document.createElement('div');
    btns.className = 'row-buttons';

    const btnSim = document.createElement('button');
    btnSim.type = 'button';
    btnSim.textContent = 'Sim';
    btnSim.className = `opt-btn sim ${current === 'sim' ? 'active' : ''}`;
    btnSim.addEventListener('click', () => toggleAnswer(item.id, 'sim'));

    const btnNao = document.createElement('button');
    btnNao.type = 'button';
    btnNao.textContent = 'Não';
    btnNao.className = `opt-btn nao ${isNao ? 'active' : ''}`;
    btnNao.addEventListener('click', () => toggleAnswer(item.id, 'nao'));

    btns.append(btnSim, btnNao);

    if (isChecklistAdminUnlocked) {
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn-remove';
      delBtn.textContent = 'Excluir';
      delBtn.addEventListener('click', () => deleteChecklistQuestion(item.id));
      btns.appendChild(delBtn);
    }

    mainRow.append(left, btns);
    li.appendChild(mainRow);

    const naoBox = document.createElement('div');
    naoBox.className = `nao-box ${isNao ? 'open' : ''}`;

    const naoBadge = document.createElement('span');
    naoBadge.className = 'nao-badge';
    naoBadge.textContent = '⚠️ Alerta de item marcado como Não';

    const naoInput = document.createElement('input');
    naoInput.type = 'text';
    naoInput.className = 'nao-input';
    naoInput.placeholder = 'Descreva o que precisa de atenção ou ajuste...';
    naoInput.value = notes[item.id] || '';
    naoInput.addEventListener('input', (e) => updateNote(item.id, e.target.value));

    naoBox.append(naoBadge, naoInput);
    li.appendChild(naoBox);

    checklistEl.appendChild(li);
  });
}

function setStockQty(itemName, rawValue) {
  if (rawValue === '' || rawValue === null || rawValue === undefined) {
    delete appState.stock[itemName];
  } else {
    appState.stock[itemName] = Math.max(0, parseInt(rawValue, 10) || 0);
  }
  saveOperationsDebounced();
  updateStockProgress(appState.stock);
}

function stepStockQty(itemName, delta) {
  const current = parseInt(appState.stock[itemName], 10) || 0;
  appState.stock[itemName] = Math.max(0, current + delta);
  saveOperationsDebounced();
  renderStock();
}

function updateStockProgress(stock) {
  const total = STOCK_ITEMS.length;
  const filled = STOCK_ITEMS.filter((item) => {
    const val = stock[item];
    return val !== undefined && val !== null && String(val).trim() !== '';
  }).length;
  const pct = Math.round((filled / total) * 100);

  stockCountEl.textContent = `${filled} de ${total} itens informados`;
  stockPctEl.textContent = `${pct}%`;
  stockBarEl.style.width = `${pct}%`;
}

function renderStock() {
  updateStockProgress(appState.stock);
  stockListEl.innerHTML = '';

  STOCK_ITEMS.forEach((itemName, index) => {
    const currentQty = appState.stock[itemName] ?? '';
    const li = document.createElement('li');
    li.className = 'stock-row';

    const info = document.createElement('div');
    info.className = 'stock-info';

    const idxEl = document.createElement('span');
    idxEl.className = 'row-index';
    idxEl.textContent = String(index + 1).padStart(2, '0');

    const askEl = document.createElement('span');
    askEl.className = 'stock-ask';
    askEl.textContent = `Quantos ${itemName} tem?`;

    info.append(idxEl, askEl);

    const controls = document.createElement('div');
    controls.className = 'stock-controls';

    const minusBtn = document.createElement('button');
    minusBtn.type = 'button';
    minusBtn.className = 'step-btn';
    minusBtn.textContent = '−';
    minusBtn.addEventListener('click', () => stepStockQty(itemName, -1));

    const input = document.createElement('input');
    input.type = 'number';
    input.min = '0';
    input.step = '1';
    input.className = 'qty-input';
    input.placeholder = 'Qtd';
    input.value = currentQty;
    input.addEventListener('input', (e) => setStockQty(itemName, e.target.value));

    const plusBtn = document.createElement('button');
    plusBtn.type = 'button';
    plusBtn.className = 'step-btn';
    plusBtn.textContent = '+';
    plusBtn.addEventListener('click', () => stepStockQty(itemName, 1));

    controls.append(minusBtn, input, plusBtn);
    li.append(info, controls);
    stockListEl.appendChild(li);
  });
}

function formatDateBR(isoDate) {
  if (!isoDate || !isoDate.includes('-')) return isoDate || '';
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
}

function addValidityItem(e) {
  e.preventDefault();
  const desc = valDescInput.value.trim();
  const date = valDateInput.value;
  const qty = parseInt(valQtyInput.value, 10);
  if (!desc || !date || !qty || qty <= 0) return;

  appState.validity.push({ id: Date.now(), desc, date, qty });
  saveOperationsDebounced();

  valDescInput.value = '';
  valDateInput.value = '';
  valQtyInput.value = '';
  valDescInput.focus();
  renderValidity();
}

function removeValidityItem(id) {
  appState.validity = appState.validity.filter((item) => item.id !== id);
  saveOperationsDebounced();
  renderValidity();
}

function renderValidity() {
  const items = appState.validity;
  validityListEl.innerHTML = '';
  validityHintEl.classList.remove('error', 'ready');

  if (items.length === 0) {
    validityHintEl.textContent = 'Adicione os produtos com validade curta para gerar o relatório.';
    const emptyLi = document.createElement('li');
    emptyLi.className = 'list-empty';
    emptyLi.textContent = 'Nenhum produto de validade curta cadastrado ainda.';
    validityListEl.appendChild(emptyLi);
    return;
  }

  validityHintEl.textContent = `${items.length} produto(s) cadastrado(s) — pronto para salvar e enviar.`;
  validityHintEl.classList.add('ready');

  items.forEach((item, index) => {
    const li = document.createElement('li');
    li.className = 'dynamic-row';

    const details = document.createElement('div');
    details.className = 'dynamic-details';

    const idxEl = document.createElement('span');
    idxEl.className = 'row-index';
    idxEl.textContent = String(index + 1).padStart(2, '0');

    const content = document.createElement('div');
    const tag = document.createElement('span');
    tag.className = 'item-tag-badge';
    tag.textContent = 'Produto de validade curta';

    const desc = document.createElement('div');
    desc.className = 'item-main-desc';
    desc.textContent = item.desc;

    const meta = document.createElement('div');
    meta.className = 'item-sub-meta';
    meta.innerHTML = `Validade: <strong>${formatDateBR(item.date)}</strong> · Quantidade: <strong>${item.qty}</strong>`;

    content.append(tag, desc, meta);
    details.append(idxEl, content);

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn-remove';
    removeBtn.textContent = 'Remover';
    removeBtn.addEventListener('click', () => removeValidityItem(item.id));

    li.append(details, removeBtn);
    validityListEl.appendChild(li);
  });
}

function addReqItem(e) {
  e.preventDefault();
  const desc = reqDescInput.value.trim();
  const qty = reqQtyInput.value.trim();
  if (!desc || !qty) return;

  appState.requisitions.push({ id: Date.now(), desc, qty });
  saveOperationsDebounced();

  reqDescInput.value = '';
  reqQtyInput.value = '';
  reqDescInput.focus();
  renderRequisitions();
}

function removeReqItem(id) {
  appState.requisitions = appState.requisitions.filter((item) => item.id !== id);
  saveOperationsDebounced();
  renderRequisitions();
}

function renderRequisitions() {
  const items = appState.requisitions;
  reqListEl.innerHTML = '';
  reqHintEl.classList.remove('error', 'ready');

  if (items.length === 0) {
    reqHintEl.textContent = 'Adicione os produtos que precisam ser comprados para gerar o relatório.';
    const emptyLi = document.createElement('li');
    emptyLi.className = 'list-empty';
    emptyLi.textContent = 'Nenhum produto adicionado à lista de compras ainda.';
    reqListEl.appendChild(emptyLi);
    return;
  }

  reqHintEl.textContent = `${items.length} produto(s) na lista de compra — pronto para salvar e enviar.`;
  reqHintEl.classList.add('ready');

  items.forEach((item, index) => {
    const li = document.createElement('li');
    li.className = 'dynamic-row';

    const details = document.createElement('div');
    details.className = 'dynamic-details';

    const idxEl = document.createElement('span');
    idxEl.className = 'row-index';
    idxEl.textContent = String(index + 1).padStart(2, '0');

    const content = document.createElement('div');
    const tag = document.createElement('span');
    tag.className = 'item-tag-badge buy-tag';
    tag.textContent = 'Produtos que precisam ser comprados';

    const desc = document.createElement('div');
    desc.className = 'item-main-desc';
    desc.textContent = item.desc;

    const meta = document.createElement('div');
    meta.className = 'item-sub-meta';
    meta.innerHTML = `Quantidade sugerida: <strong>${item.qty}</strong>`;

    content.append(tag, desc, meta);
    details.append(idxEl, content);

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn-remove';
    removeBtn.textContent = 'Remover';
    removeBtn.addEventListener('click', () => removeReqItem(item.id));

    li.append(details, removeBtn);
    reqListEl.appendChild(li);
  });
}

function openPassModal(mode) {
  passMode = mode;
  currentPassInput.value = '';
  unlockPassInput.value = '';
  newPassInput.value = '';
  passModalError.classList.remove('show');

  if (mode === 'change') {
    passModalTitle.textContent = 'Alterar Senha de Administrador';
    passModalDesc.textContent = 'Informe a senha antiga antes de cadastrar a nova senha no banco.';
    currentPassGroup.style.display = 'flex';
    unlockPassGroup.style.display = 'none';
    newPassGroup.style.display = 'flex';
    passModal.classList.add('open');
    setTimeout(() => currentPassInput.focus(), 50);
  } else {
    passModalTitle.textContent =
      mode === 'unlock-checklist-admin' ? 'Administração do Checklist' : 'Senha da Escala';
    passModalDesc.textContent = 'Digite a senha de administrador para liberar a edição online.';
    currentPassGroup.style.display = 'none';
    unlockPassGroup.style.display = 'flex';
    newPassGroup.style.display = 'none';
    passModal.classList.add('open');
    setTimeout(() => unlockPassInput.focus(), 50);
  }
}

function closePassModal() {
  passModal.classList.remove('open');
  passModalError.classList.remove('show');
}

startScheduleBtn.addEventListener('click', () => openPassModal('unlock-schedule'));
openChangePassBtn.addEventListener('click', () => openPassModal('change'));

lockScheduleBtn.addEventListener('click', () => {
  isScheduleUnlocked = false;
  renderSchedule();
});

passModalCancelBtn.addEventListener('click', closePassModal);
passModal.addEventListener('click', (e) => {
  if (e.target === passModal) closePassModal();
});

passForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  passModalError.classList.remove('show');

  if (passMode === 'change') {
    try {
      await apiFetch('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({
          currentPassword: currentPassInput.value,
          newPassword: newPassInput.value.trim(),
        }),
      });
      adminSessionPass = newPassInput.value.trim();
      closePassModal();
      alert('Senha alterada com sucesso no MySQL!');
    } catch (err) {
      passModalError.textContent = err.message;
      passModalError.classList.add('show');
    }
    return;
  }

  try {
    const entered = unlockPassInput.value;
    await apiFetch('/api/auth/verify', {
      method: 'POST',
      body: JSON.stringify({ password: entered }),
    });
    adminSessionPass = entered;
    closePassModal();

    if (passMode === 'unlock-schedule') {
      isScheduleUnlocked = true;
      renderSchedule();
    } else if (passMode === 'unlock-checklist-admin') {
      isChecklistAdminUnlocked = true;
      checklistAdminCard.style.display = 'block';
      renderChecklist();
    }
  } catch (err) {
    passModalError.textContent = err.message;
    passModalError.classList.add('show');
    unlockPassInput.focus();
  }
});

weekStartInput.addEventListener('change', () => {
  appState.schedule.weekStart = weekStartInput.value;
  saveScheduleOnline();
  renderSchedule();
});

weekEndInput.addEventListener('change', () => {
  appState.schedule.weekEnd = weekEndInput.value;
  saveScheduleOnline();
  renderSchedule();
});

sectorButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const sector = btn.dataset.sector;
    if (!SECTORS.includes(sector)) return;
    pickedSector = pickedSector === sector ? '' : sector;
    empErrorEl.classList.remove('show');
    renderSectorButtons();
  });
});

function renderSectorButtons() {
  sectorButtons.forEach((btn) => {
    btn.classList.toggle('selected-sector', btn.dataset.sector === pickedSector);
  });
}

function setWillCloseAnswer(willClose) {
  appState.schedule.willClose = willClose;
  if (!willClose) {
    appState.schedule.closedDays = [];
  }
  appState.schedule.finalized = false;
  saveScheduleOnline();
  renderSchedule();
}

closureSimBtn.addEventListener('click', () => setWillCloseAnswer(true));
closureNaoBtn.addEventListener('click', () => setWillCloseAnswer(false));

function toggleClosedDay(dayKey) {
  const idx = appState.schedule.closedDays.indexOf(dayKey);
  if (idx >= 0) {
    appState.schedule.closedDays.splice(idx, 1);
  } else {
    appState.schedule.closedDays.push(dayKey);
  }

  if (pickedDayKey === dayKey) pickedDayKey = '';

  draftAssignments = draftAssignments.filter((a) => !appState.schedule.closedDays.includes(a.day));
  appState.schedule.employees = appState.schedule.employees.map((emp) => ({
    ...emp,
    assignments: (emp.assignments || []).filter((a) => !appState.schedule.closedDays.includes(a.day)),
  }));

  appState.schedule.finalized = false;
  saveScheduleOnline();
  renderSchedule();
}

function renderClosureDays(closedDays) {
  closureDaysGrid.innerHTML = '';
  WEEK_DAYS.forEach((day) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = day.label;
    const isClosed = closedDays.includes(day.key);
    btn.className = `day-chip ${isClosed ? 'selected-closed' : ''}`;
    btn.addEventListener('click', () => toggleClosedDay(day.key));
    closureDaysGrid.appendChild(btn);
  });

  if (closedDays.length === 0) {
    closedDaysSummary.textContent = 'Nenhum dia marcado como fechado.';
  } else {
    const names = WEEK_DAYS.filter((d) => closedDays.includes(d.key)).map((d) => d.label);
    closedDaysSummary.textContent = `Dias bloqueados (loja fechada): ${names.join(', ')}`;
  }
}

function renderWorkDays(closedDays) {
  workDaysGrid.innerHTML = '';
  WEEK_DAYS.forEach((day) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    const isClosed = closedDays.includes(day.key);
    const isPicked = pickedDayKey === day.key;

    btn.textContent = isClosed ? `${day.label} (Fechado)` : day.label;
    btn.disabled = isClosed;
    btn.className = `day-chip ${isPicked && !isClosed ? 'selected-day' : ''}`;
    btn.addEventListener('click', () => {
      if (isClosed) return;
      pickedDayKey = pickedDayKey === day.key ? '' : day.key;
      empErrorEl.classList.remove('show');
      renderWorkDays(closedDays);
    });
    workDaysGrid.appendChild(btn);
  });
}

function renderDraftAssignments() {
  draftAssignmentsList.innerHTML = '';
  draftAssignments.forEach((item, index) => {
    const dayObj = WEEK_DAYS.find((d) => d.key === item.day);
    const pill = document.createElement('span');
    pill.className = 'draft-pill';
    pill.textContent = `${dayObj ? dayObj.label : item.day}: ${item.sector}`;

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.textContent = '×';
    removeBtn.addEventListener('click', () => {
      draftAssignments.splice(index, 1);
      renderDraftAssignments();
    });

    pill.appendChild(removeBtn);
    draftAssignmentsList.appendChild(pill);
  });
}

addDaySectorBtn.addEventListener('click', () => {
  if (!pickedDayKey || appState.schedule.closedDays.includes(pickedDayKey)) {
    empErrorEl.textContent = 'Escolha um dia útil disponível.';
    empErrorEl.classList.add('show');
    return;
  }
  if (!pickedSector) {
    empErrorEl.textContent = 'Escolha o setor (Delivery, Mesa ou Balcão) para esse dia.';
    empErrorEl.classList.add('show');
    return;
  }

  const existingIdx = draftAssignments.findIndex((a) => a.day === pickedDayKey);
  if (existingIdx >= 0) {
    draftAssignments[existingIdx].sector = pickedSector;
  } else {
    draftAssignments.push({ day: pickedDayKey, sector: pickedSector });
  }

  pickedDayKey = '';
  pickedSector = '';
  empErrorEl.classList.remove('show');
  renderSectorButtons();
  renderWorkDays(appState.schedule.closedDays);
  renderDraftAssignments();
});

employeeForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = empNameInput.value.trim();

  if (pickedDayKey && pickedSector && !appState.schedule.closedDays.includes(pickedDayKey)) {
    const existingIdx = draftAssignments.findIndex((a) => a.day === pickedDayKey);
    if (existingIdx >= 0) {
      draftAssignments[existingIdx].sector = pickedSector;
    } else {
      draftAssignments.push({ day: pickedDayKey, sector: pickedSector });
    }
  }

  const validAssignments = draftAssignments.filter((a) => !appState.schedule.closedDays.includes(a.day));
  if (!name || validAssignments.length === 0) {
    empErrorEl.textContent = 'Informe o nome do colaborador e vincule ao menos um dia com setor.';
    empErrorEl.classList.add('show');
    return;
  }

  const orderedAssignments = WEEK_DAYS
    .map((d) => validAssignments.find((a) => a.day === d.key))
    .filter(Boolean);

  appState.schedule.employees.push({
    id: Date.now(),
    name,
    assignments: orderedAssignments,
  });
  appState.schedule.finalized = false;
  saveScheduleOnline();

  empNameInput.value = '';
  pickedDayKey = '';
  pickedSector = '';
  draftAssignments = [];
  empErrorEl.classList.remove('show');
  empNameInput.focus();
  renderSchedule();
});

function removeScheduleEmployee(id) {
  appState.schedule.employees = appState.schedule.employees.filter((emp) => emp.id !== id);
  appState.schedule.finalized = false;
  saveScheduleOnline();
  renderSchedule();
}

finalizeScheduleBtn.addEventListener('click', async () => {
  scheduleHintEl.classList.remove('error', 'ready');

  if (appState.schedule.employees.length === 0) {
    appState.schedule.finalized = false;
    scheduleHintEl.textContent = 'Adicione pelo menos 1 colaborador antes de finalizar a escala.';
    scheduleHintEl.classList.add('error');
    renderSchedule();
    return;
  }

  appState.schedule.finalized = true;
  await saveScheduleOnline();
  renderSchedule();
});

function getDaySectorGroups(employees, dayKey) {
  const bySector = { Delivery: [], Mesa: [], Balcão: [] };
  employees.forEach((emp) => {
    const match = (emp.assignments || []).find((a) => a.day === dayKey);
    if (match && bySector[match.sector]) {
      bySector[match.sector].push(emp.name);
    }
  });
  return bySector;
}

function renderPublicScheduleBoard(schedule) {
  const startFormatted = formatDateBR(schedule.weekStart);
  const endFormatted = formatDateBR(schedule.weekEnd);
  scheduleWeekRangeEl.textContent =
    startFormatted && endFormatted ? `${startFormatted} a ${endFormatted}` : 'Semana';

  schedulePublicBoardEl.innerHTML = '';

  WEEK_DAYS.forEach((day) => {
    const isClosed = schedule.closedDays.includes(day.key);
    const card = document.createElement('div');
    card.className = `day-board-item ${isClosed ? 'closed' : ''}`;

    const title = document.createElement('div');
    title.className = 'day-board-name';
    title.textContent = day.label;
    card.appendChild(title);

    if (isClosed) {
      const closedText = document.createElement('div');
      closedText.className = 'day-sector-line';
      closedText.textContent = 'Loja fechada';
      card.appendChild(closedText);
    } else {
      const groups = getDaySectorGroups(schedule.employees, day.key);
      SECTORS.forEach((sec) => {
        const line = document.createElement('div');
        line.className = 'day-sector-line';
        const names = groups[sec].length > 0 ? groups[sec].join(', ') : '—';
        line.innerHTML = `<strong>${sec}:</strong> ${names}`;
        card.appendChild(line);
      });
    }

    schedulePublicBoardEl.appendChild(card);
  });
}

function renderSchedule() {
  const { weekStart, weekEnd, willClose, closedDays, employees, finalized } = appState.schedule;

  weekStartInput.value = weekStart || '';
  weekEndInput.value = weekEnd || '';

  scheduleWorkspaceEl.style.display = isScheduleUnlocked ? 'block' : 'none';
  lockScheduleBtn.style.display = isScheduleUnlocked ? 'inline-block' : 'none';
  startScheduleBtn.textContent =
    employees.length > 0 ? 'Alterar escala da semana' : 'Fazer a escala da semana';

  renderPublicScheduleBoard(appState.schedule);

  closureSimBtn.classList.toggle('active', willClose === true);
  closureNaoBtn.classList.toggle('active', willClose === false);
  closureDaysBox.classList.toggle('open', willClose === true);

  renderSectorButtons();
  renderClosureDays(closedDays);
  renderWorkDays(closedDays);
  renderDraftAssignments();

  scheduleListEl.innerHTML = '';
  if (employees.length === 0) {
    const emptyLi = document.createElement('li');
    emptyLi.className = 'list-empty';
    emptyLi.textContent = 'Nenhum colaborador adicionado na escala ainda.';
    scheduleListEl.appendChild(emptyLi);
  } else {
    employees.forEach((emp, index) => {
      const li = document.createElement('li');
      li.className = 'dynamic-row';

      const details = document.createElement('div');
      details.className = 'dynamic-details';

      const idxEl = document.createElement('span');
      idxEl.className = 'row-index';
      idxEl.textContent = String(index + 1).padStart(2, '0');

      const content = document.createElement('div');
      const tag = document.createElement('span');
      tag.className = 'item-tag-badge shift-tag';
      tag.textContent = 'Colaborador escalado';

      const desc = document.createElement('div');
      desc.className = 'item-main-desc';
      desc.textContent = emp.name;

      const summaryParts = (emp.assignments || []).map((a) => {
        const dObj = WEEK_DAYS.find((d) => d.key === a.day);
        return `${dObj ? dObj.label : a.day} (${a.sector})`;
      });

      const meta = document.createElement('div');
      meta.className = 'item-sub-meta';
      meta.innerHTML = `Dias e setores: <strong>${summaryParts.join(' · ') || 'Nenhum'}</strong>`;

      content.append(tag, desc, meta);
      details.append(idxEl, content);

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'btn-remove';
      removeBtn.textContent = 'Remover';
      removeBtn.addEventListener('click', () => removeScheduleEmployee(emp.id));

      li.append(details, removeBtn);
      scheduleListEl.appendChild(li);
    });
  }

  scheduleFinalizedBanner.classList.toggle('show', finalized);
  scheduleHintEl.classList.remove('error', 'ready');

  if (finalized) {
    scheduleHintEl.textContent = 'Escala finalizada e salva online! Pronto para enviar no WhatsApp.';
    scheduleHintEl.classList.add('ready');
  } else {
    scheduleHintEl.textContent = `${employees.length} colaborador(es) na escala. Clique em "Finalizar escala" para publicar.`;
  }
}

function openWhatsAppWithText(text) {
  const cleanNumber = WHATSAPP_NUMBER.replace(/\D/g, '');
  const encoded = encodeURIComponent(text);
  const url = cleanNumber
    ? `https://wa.me/${cleanNumber}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}

function requestReportSaveAndSend(meta) {
  pendingReportMeta = meta;
  responsibleInput.value = '';
  responsibleError.classList.remove('show');
  responsibleModal.classList.add('open');
  setTimeout(() => responsibleInput.focus(), 50);
}

function closeResponsibleModal() {
  pendingReportMeta = null;
  responsibleModal.classList.remove('open');
  responsibleError.classList.remove('show');
}

modalCancelBtn.addEventListener('click', closeResponsibleModal);
responsibleModal.addEventListener('click', (e) => {
  if (e.target === responsibleModal) closeResponsibleModal();
});

responsibleForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const responsibleName = responsibleInput.value.trim();
  if (!responsibleName) {
    responsibleError.classList.add('show');
    responsibleInput.focus();
    return;
  }

  const meta = pendingReportMeta;
  closeResponsibleModal();
  if (!meta) return;

  const built = meta.builder(responsibleName);

  try {
    setSyncStatus('↻ Gravando relatório no histórico online...');
    await apiFetch('/api/reports', {
      method: 'POST',
      body: JSON.stringify({
        reportType: meta.reportType,
        responsibleName,
        summaryTitle: built.summaryTitle,
        reportText: built.reportText,
        payload: built.payload,
      }),
    });
    setSyncStatus('● Relatório salvo no MySQL');
  } catch (err) {
    alert(`Aviso: não foi possível salvar no histórico online (${err.message}), abrindo WhatsApp mesmo assim.`);
  }

  openWhatsAppWithText(built.reportText);
});

function buildChecklistReport(responsibleName) {
  const { answers, notes } = appState;
  const now = new Date();
  const dateStr = now.toLocaleDateString('pt-BR');
  const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  let simCount = 0;
  let naoCount = 0;

  const lines = questionsList.map((item, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    const isSim = answers[item.id] === 'sim';
    if (isSim) simCount++;
    else naoCount++;

    const noteText = (notes[item.id] || '').trim();
    const alertLine = !isSim && noteText ? `\n   ⚠️ Alerta/Obs: ${noteText}` : '';
    return `${num}. ${item.question}\n   Resposta: *${isSim ? 'SIM' : 'NÃO'}*${alertLine}`;
  });

  const reportText = [
    `*RELATÓRIO CHECKLIST — DESTAK LANCHES*`,
    `Responsável: *${responsibleName}*`,
    `Data: ${dateStr} às ${timeStr}`,
    `Resumo: ${simCount} Sim | ${naoCount} Não`,
    `--------------------------------`,
    ...lines,
  ].join('\n');

  return {
    summaryTitle: `Checklist (${simCount} Sim / ${naoCount} Não)`,
    reportText,
    payload: { answers, notes, questions: questionsList },
  };
}

function buildStockReport(responsibleName) {
  const now = new Date();
  const dateStr = now.toLocaleDateString('pt-BR');
  const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  const lines = STOCK_ITEMS.map((item, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    const rawQty = appState.stock[item];
    const qtyText =
      rawQty === undefined || rawQty === null || String(rawQty).trim() === ''
        ? 'Não informado'
        : String(rawQty);
    return `${num}. ${item}: *${qtyText}*`;
  });

  const reportText = [
    `*CONTAGEM DE ESTOQUE — DESTAK LANCHES*`,
    `Responsável: *${responsibleName}*`,
    `Data: ${dateStr} às ${timeStr}`,
    `--------------------------------`,
    ...lines,
  ].join('\n');

  return {
    summaryTitle: `Contagem de Estoque (${dateStr})`,
    reportText,
    payload: { stock: appState.stock },
  };
}

function buildValidityReport(responsibleName) {
  const items = appState.validity;
  const now = new Date();
  const dateStr = now.toLocaleDateString('pt-BR');
  const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  const lines = items.map((item, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    return [
      `${num}. *Produto de validade curta*`,
      `   - Descrição: ${item.desc}`,
      `   - Validade: *${formatDateBR(item.date)}*`,
      `   - Quantidade com essa validade: *${item.qty}*`,
    ].join('\n');
  });

  const reportText = [
    `*RELATÓRIO DE VALIDADE CURTA — DESTAK LANCHES*`,
    `Responsável: *${responsibleName}*`,
    `Data: ${dateStr} às ${timeStr}`,
    `Total de itens críticos: ${items.length}`,
    `--------------------------------`,
    ...lines,
  ].join('\n');

  return {
    summaryTitle: `Validade Curta (${items.length} item(ns))`,
    reportText,
    payload: { validity: items },
  };
}

function buildRequisitionsReport(responsibleName) {
  const items = appState.requisitions;
  const now = new Date();
  const dateStr = now.toLocaleDateString('pt-BR');
  const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  const lines = items.map((item, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    return [
      `${num}. *Produto que precisa ser comprado*`,
      `   - Descrição do produto: ${item.desc}`,
      `   - Quantidade sugerida: *${item.qty}*`,
    ].join('\n');
  });

  const reportText = [
    `*REQUISIÇÃO DE COMPRA — DESTAK LANCHES*`,
    `Responsável: *${responsibleName}*`,
    `Data: ${dateStr} às ${timeStr}`,
    `Total de itens solicitados: ${items.length}`,
    `--------------------------------`,
    ...lines,
  ].join('\n');

  return {
    summaryTitle: `Requisição de Compra (${items.length} item(ns))`,
    reportText,
    payload: { requisitions: items },
  };
}

function buildScheduleReport(responsibleName) {
  const { weekStart, weekEnd, closedDays, employees } = appState.schedule;
  const startStr = formatDateBR(weekStart);
  const endStr = formatDateBR(weekEnd);
  const rangeHeader = startStr && endStr ? `${startStr} a ${endStr}` : 'Semana';

  const dayBlocks = WEEK_DAYS.map((day) => {
    if (closedDays.includes(day.key)) {
      return `${day.label}:\nLoja fechada`;
    }
    const groups = getDaySectorGroups(employees, day.key);
    const deliveryList = groups.Delivery.length > 0 ? groups.Delivery.join(', ') : '-';
    const mesaList = groups.Mesa.length > 0 ? groups.Mesa.join(', ') : '-';
    const balcaoList = groups['Balcão'].length > 0 ? groups['Balcão'].join(', ') : '-';

    return [
      `${day.label}:`,
      `Delivery: ${deliveryList}`,
      `Mesa: ${mesaList}`,
      `Balcão: ${balcaoList}`,
    ].join('\n');
  });

  const reportText = [
    `*Escala semanal*`,
    `${rangeHeader}`,
    `Responsável: *${responsibleName}*`,
    `--------------------------------`,
    ...dayBlocks.join('\n\n').split('\n'),
  ].join('\n');

  return {
    summaryTitle: `Escala Semanal (${rangeHeader})`,
    reportText,
    payload: appState.schedule,
  };
}

whatsappBtn.addEventListener('click', () => {
  if (questionsList.length === 0) return;
  const answered = getAnsweredCount(appState.answers);
  if (answered < questionsList.length) {
    showValidationErrors = true;
    renderChecklist();
    const firstUnanswered = checklistEl.querySelector('.row.unanswered-highlight');
    if (firstUnanswered) firstUnanswered.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  requestReportSaveAndSend({ reportType: 'checklist', builder: buildChecklistReport });
});

stockWhatsappBtn.addEventListener('click', () => {
  requestReportSaveAndSend({ reportType: 'estoque', builder: buildStockReport });
});

validityWhatsappBtn.addEventListener('click', () => {
  if (appState.validity.length === 0) {
    validityHintEl.textContent = 'Adicione pelo menos 1 produto de validade curta antes de enviar.';
    validityHintEl.classList.add('error');
    return;
  }
  requestReportSaveAndSend({ reportType: 'validade', builder: buildValidityReport });
});

reqWhatsappBtn.addEventListener('click', () => {
  if (appState.requisitions.length === 0) {
    reqHintEl.textContent = 'Adicione pelo menos 1 produto que precisa ser comprado antes de enviar.';
    reqHintEl.classList.add('error');
    return;
  }
  requestReportSaveAndSend({ reportType: 'requisicoes', builder: buildRequisitionsReport });
});

scheduleWhatsappBtn.addEventListener('click', () => {
  scheduleHintEl.classList.remove('error', 'ready');
  if (appState.schedule.employees.length === 0) {
    scheduleHintEl.textContent = 'Adicione pelo menos 1 colaborador antes de enviar a escala.';
    scheduleHintEl.classList.add('error');
    return;
  }
  if (!appState.schedule.finalized) {
    scheduleHintEl.textContent = 'Clique em "Finalizar escala" antes de salvar e enviar.';
    scheduleHintEl.classList.add('error');
    return;
  }
  requestReportSaveAndSend({ reportType: 'escala', builder: buildScheduleReport });
});

const TYPE_LABELS = {
  checklist: 'Checklist',
  escala: 'Escala Semanal',
  estoque: 'Estoque',
  validade: 'Validade Curta',
  requisicoes: 'Requisições',
};

async function loadHistory() {
  historyListEl.innerHTML = '<li class="list-empty">Carregando histórico do banco...</li>';
  try {
    const params = new URLSearchParams();
    if (histTypeFilter.value) params.set('type', histTypeFilter.value);
    if (histFromFilter.value) params.set('from', histFromFilter.value);
    if (histToFilter.value) params.set('to', histToFilter.value);

    const rows = await apiFetch(`/api/reports?${params.toString()}`);
    historyListEl.innerHTML = '';

    if (rows.length === 0) {
      historyListEl.innerHTML =
        '<li class="list-empty">Nenhum relatório encontrado para este filtro.</li>';
      return;
    }

    rows.forEach((row, index) => {
      const li = document.createElement('li');
      li.className = 'dynamic-row';
      li.style.flexDirection = 'column';
      li.style.alignItems = 'stretch';

      const topBar = document.createElement('div');
      topBar.style.display = 'flex';
      topBar.style.justifyContent = 'space-between';
      topBar.style.alignItems = 'center';
      topBar.style.gap = '10px';
      topBar.style.flexWrap = 'wrap';

      const details = document.createElement('div');
      details.className = 'dynamic-details';

      const idxEl = document.createElement('span');
      idxEl.className = 'row-index';
      idxEl.textContent = String(index + 1).padStart(2, '0');

      const dt = new Date(row.created_at);
      const formattedDt = `${dt.toLocaleDateString('pt-BR')} às ${dt.toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
      })}`;

      const content = document.createElement('div');
      const tag = document.createElement('span');
      tag.className = 'item-tag-badge buy-tag';
      tag.textContent = TYPE_LABELS[row.report_type] || row.report_type;

      const title = document.createElement('div');
      title.className = 'item-main-desc';
      title.textContent = row.summary_title;

      const meta = document.createElement('div');
      meta.className = 'item-sub-meta';
      meta.innerHTML = `Responsável: <strong>${row.responsible_name}</strong> · ${formattedDt}`;

      content.append(tag, title, meta);
      details.append(idxEl, content);

      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'btn-ghost';
      toggleBtn.textContent = 'Ver relatório completo';

      const pre = document.createElement('pre');
      pre.className = 'history-pre';
      pre.style.display = 'none';
      pre.textContent = row.report_text;

      toggleBtn.addEventListener('click', () => {
        const isOpen = pre.style.display === 'block';
        pre.style.display = isOpen ? 'none' : 'block';
        toggleBtn.textContent = isOpen ? 'Ver relatório completo' : 'Ocultar';
      });

      topBar.append(details, toggleBtn);
      li.append(topBar, pre);
      historyListEl.appendChild(li);
    });
  } catch (err) {
    historyListEl.innerHTML = `<li class="list-empty">Erro ao carregar histórico: ${err.message}</li>`;
  }
}

histSearchBtn.addEventListener('click', loadHistory);

histLastWeekBtn.addEventListener('click', () => {
  const now = new Date();
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(now.getDate() - 7);
  histFromFilter.value = sevenDaysAgo.toISOString().slice(0, 10);
  histToFilter.value = now.toISOString().slice(0, 10);
  loadHistory();
});

histLastMonthBtn.addEventListener('click', () => {
  const now = new Date();
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(now.getDate() - 30);
  histFromFilter.value = thirtyDaysAgo.toISOString().slice(0, 10);
  histToFilter.value = now.toISOString().slice(0, 10);
  loadHistory();
});

resetBtn.addEventListener('click', () => {
  const defaults = getDefaultWeekDates();
  if (activeTab === 'checklist') {
    showValidationErrors = false;
    appState.answers = {};
    appState.notes = {};
    saveOperationsDebounced();
    renderChecklist();
  } else if (activeTab === 'estoque') {
    appState.stock = {};
    saveOperationsDebounced();
    renderStock();
  } else if (activeTab === 'validade') {
    appState.validity = [];
    saveOperationsDebounced();
    renderValidity();
  } else if (activeTab === 'requisicoes') {
    appState.requisitions = [];
    saveOperationsDebounced();
    renderRequisitions();
  } else if (activeTab === 'escala') {
    if (!isScheduleUnlocked) {
      alert('Desbloqueie a escala com a senha antes de limpar.');
      return;
    }
    pickedDayKey = '';
    pickedSector = '';
    draftAssignments = [];
    appState.schedule = {
      weekStart: defaults.weekStart,
      weekEnd: defaults.weekEnd,
      willClose: null,
      closedDays: [],
      employees: [],
      finalized: false,
    };
    saveScheduleOnline();
    renderSchedule();
  }
});

function renderAll() {
  renderChecklist();
  renderStock();
  renderValidity();
  renderRequisitions();
  renderSchedule();
}

validityForm.addEventListener('submit', addValidityItem);
reqForm.addEventListener('submit', addReqItem);

initTheme();
loadFromServer();