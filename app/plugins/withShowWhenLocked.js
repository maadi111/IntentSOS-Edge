// Lets the app open over the lock screen and wake the screen, so the "Are you OK?" countdown can be seen and cancelled.
const { withAndroidManifest } = require('expo/config-plugins');

module.exports = function withShowWhenLocked(config) {
  return withAndroidManifest(config, (c) => {
    const app = c.modResults.manifest.application?.[0];
    const main = app?.activity?.find((a) => a.$['android:name'] === '.MainActivity');
    if (main) { main.$['android:showWhenLocked'] = 'true'; main.$['android:turnScreenOn'] = 'true'; }
    return c;
  });
};
