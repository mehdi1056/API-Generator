const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  listKeys: () => ipcRenderer.invoke('keys:list'),
  generateKey: (payload) => ipcRenderer.invoke('keys:generate', payload),
  deleteKey: (id) => ipcRenderer.invoke('keys:delete', id),
  clearKeys: () => ipcRenderer.invoke('keys:clear'),
  copy: (text) => ipcRenderer.invoke('clipboard:write', text)
});
