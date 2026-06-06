const { app, BrowserWindow, ipcMain, clipboard } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const STORE_FILE = () => path.join(app.getPath('userData'), 'api-keys.json');

function readStore() {
  try {
    const raw = fs.readFileSync(STORE_FILE(), 'utf-8');
    const data = JSON.parse(raw);
    return Array.isArray(data.keys) ? data.keys : [];
  } catch (e) {
    return [];
  }
}

function writeStore(keys) {
  try {
    fs.writeFileSync(STORE_FILE(), JSON.stringify({ keys }, null, 2), 'utf-8');
    return true;
  } catch (e) {
    return false;
  }
}

function computeExpiry(option) {
  // option: 'never' | '1m' | '1y' | '2y'
  if (option === 'never') return null;
  const now = new Date();
  const d = new Date(now);
  if (option === '1m') d.setMonth(d.getMonth() + 1);
  else if (option === '1y') d.setFullYear(d.getFullYear() + 1);
  else if (option === '2y') d.setFullYear(d.getFullYear() + 2);
  else return null;
  return d.toISOString();
}

function generateApiKey() {
  // OpenRouter-style key: prefix + random base of hex
  const random = crypto.randomBytes(24).toString('hex');
  return `sk-aig-v1-${random}`;
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1040,
    height: 760,
    minWidth: 820,
    minHeight: 640,
    backgroundColor: '#0b0d12',
    title: 'API Key Generator',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  win.setMenuBarVisibility(false);
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
}

ipcMain.handle('keys:list', () => {
  return readStore();
});

ipcMain.handle('keys:generate', (event, payload) => {
  const { modelId, modelName, expiration, label } = payload || {};
  if (!modelId) {
    return { ok: false, error: 'Aucun modèle sélectionné.' };
  }
  const keys = readStore();
  const now = new Date().toISOString();
  const entry = {
    id: crypto.randomUUID(),
    key: generateApiKey(),
    modelId,
    modelName,
    label: label || '',
    expiration, // 'never' | '1m' | '1y' | '2y'
    createdAt: now,
    expiresAt: computeExpiry(expiration)
  };
  keys.unshift(entry);
  writeStore(keys);
  return { ok: true, entry };
});

ipcMain.handle('keys:delete', (event, id) => {
  const keys = readStore().filter((k) => k.id !== id);
  writeStore(keys);
  return { ok: true };
});

ipcMain.handle('keys:clear', () => {
  writeStore([]);
  return { ok: true };
});

ipcMain.handle('clipboard:write', (event, text) => {
  clipboard.writeText(String(text || ''));
  return { ok: true };
});

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
