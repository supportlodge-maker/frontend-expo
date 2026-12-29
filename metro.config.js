const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
// The app's name and settings are written into the bundle, so the three apps must not share cached files.
config.cacheVersion = `${config.cacheVersion ?? ''}-${process.env.APP_VARIANT ?? 'guest'}`;

module.exports = config;
