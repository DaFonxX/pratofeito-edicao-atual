const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('pratofeitoDesktop', Object.freeze({ isDesktop: true, platform: process.platform }));
