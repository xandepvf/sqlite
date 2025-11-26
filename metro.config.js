const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Adiciona 'wasm' na lista de arquivos aceitos
config.resolver.assetExts.push('wasm');

module.exports = config;