const MODELS = [
  { id: 'gpt-4o',                 name: 'GPT-4o',                 vendor: 'OpenAI',     color: '#10a37f' },
  { id: 'gpt-4o-mini',           name: 'GPT-4o mini',            vendor: 'OpenAI',     color: '#0e8c6e' },
  { id: 'claude-3.5-sonnet',     name: 'Claude 3.5 Sonnet',      vendor: 'Anthropic',  color: '#d97757' },
  { id: 'claude-3-opus',         name: 'Claude 3 Opus',          vendor: 'Anthropic',  color: '#b8623f' },
  { id: 'gemini-1.5-pro',        name: 'Gemini 1.5 Pro',         vendor: 'Google',     color: '#4285f4' },
  { id: 'gemini-1.5-flash',      name: 'Gemini 1.5 Flash',       vendor: 'Google',     color: '#3367d6' },
  { id: 'llama-3.1-70b',         name: 'Llama 3.1 70B',          vendor: 'Meta',       color: '#7b61ff' },
  { id: 'mistral-large',         name: 'Mistral Large',          vendor: 'Mistral AI', color: '#ff7000' },
  { id: 'mixtral-8x7b',          name: 'Mixtral 8x7B',           vendor: 'Mistral AI', color: '#e85d00' },
  { id: 'command-r-plus',        name: 'Command R+',             vendor: 'Cohere',     color: '#39c5bb' }
];

const EXPIRY_LABELS = { never: 'Jamais', '1m': '1 mois', '1y': '1 an', '2y': '2 ans' };

const state = { selectedModel: null, expiration: 'never' };

const $ = (sel) => document.querySelector(sel);

function initials(name) {
  return name.replace(/[^A-Za-z0-9 ]/g, '').split(' ').slice(0, 2).map((w) => w[0] || '').join('').toUpperCase();
}

function renderModels() {
  const grid = $('#modelGrid');
  grid.innerHTML = '';
  MODELS.forEach((m) => {
    const card = document.createElement('div');
    card.className = 'model-card';
    card.dataset.id = m.id;
    card.innerHTML = `
      <div class="model-icon" style="background:${m.color}">${initials(m.name)}</div>
      <div class="model-info">
        <div class="model-name">${m.name}</div>
        <div class="model-vendor">${m.vendor}</div>
      </div>`;
    card.addEventListener('click', () => selectModel(m));
    grid.appendChild(card);
  });
}

function selectModel(m) {
  state.selectedModel = m;
  document.querySelectorAll('.model-card').forEach((c) => {
    c.classList.toggle('selected', c.dataset.id === m.id);
  });
  $('#selectedSummary').textContent = `${m.name} · expire: ${EXPIRY_LABELS[state.expiration]}`;
  $('#generateBtn').disabled = false;
}

function initExpiry() {
  $('#expiryRow').querySelectorAll('.chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      state.expiration = chip.dataset.exp;
      $('#expiryRow').querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      if (state.selectedModel) {
        $('#selectedSummary').textContent = `${state.selectedModel.name} · expire: ${EXPIRY_LABELS[state.expiration]}`;
      }
    });
  });
}

function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function isExpired(entry) {
  return entry.expiresAt && new Date(entry.expiresAt) < new Date();
}

function showToast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.add('hidden'), 1800);
}

async function generate() {
  if (!state.selectedModel) return;
  const res = await window.api.generateKey({
    modelId: state.selectedModel.id,
    modelName: state.selectedModel.name,
    expiration: state.expiration,
    label: $('#labelInput').value.trim()
  });
  if (!res.ok) { showToast(res.error || 'Erreur'); return; }
  const e = res.entry;
  $('#resultKey').textContent = e.key;
  const exp = e.expiresAt ? `expire le ${fmtDate(e.expiresAt)}` : 'sans expiration';
  $('#resultMeta').textContent = `Modèle: ${e.modelName} · ${exp}` + (e.label ? ` · ${e.label}` : '');
  $('#resultBox').classList.remove('hidden');
  $('#labelInput').value = '';
  await loadHistory();
  showToast('Clé API générée');
}

async function loadHistory() {
  const keys = await window.api.listKeys();
  const list = $('#historyList');
  list.innerHTML = '';
  if (!keys.length) {
    list.innerHTML = '<div class="empty">Aucune clé générée pour le moment.</div>';
    return;
  }
  keys.forEach((e) => {
    const expired = isExpired(e);
    const expBadge = e.expiresAt
      ? `<span class="badge ${expired ? 'expired' : 'green'}">${expired ? 'Expirée' : 'expire ' + fmtDate(e.expiresAt)}</span>`
      : '<span class="badge green">Sans expiration</span>';
    const item = document.createElement('div');
    item.className = 'history-item';
    item.innerHTML = `
      <div class="history-top">
        <div class="history-model">${e.modelName}${e.label ? ` <span class="badge">${e.label}</span>` : ''}</div>
        <div class="history-actions">
          <button class="icon-btn" data-copy="${e.key}">Copier</button>
          <button class="icon-btn danger" data-del="${e.id}">Suppr.</button>
        </div>
      </div>
      <div class="history-key">${e.key}</div>
      <div class="history-meta">
        ${expBadge}
        <span class="badge">créée ${fmtDate(e.createdAt)}</span>
      </div>`;
    list.appendChild(item);
  });

  list.querySelectorAll('[data-copy]').forEach((b) => {
    b.addEventListener('click', async () => {
      await window.api.copy(b.dataset.copy);
      showToast('Clé copiée');
    });
  });
  list.querySelectorAll('[data-del]').forEach((b) => {
    b.addEventListener('click', async () => {
      await window.api.deleteKey(b.dataset.del);
      await loadHistory();
    });
  });
}

function initButtons() {
  $('#generateBtn').addEventListener('click', generate);
  $('#copyBtn').addEventListener('click', async () => {
    await window.api.copy($('#resultKey').textContent);
    showToast('Clé copiée');
  });
  $('#clearBtn').addEventListener('click', async () => {
    await window.api.clearKeys();
    await loadHistory();
    showToast('Historique effacé');
  });
}

renderModels();
initExpiry();
initButtons();
loadHistory();
