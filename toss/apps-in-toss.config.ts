import { defineConfig } from '@apps-in-toss/web-framework/config';

export default defineConfig({
  appName: process.env.TOSS_APP_NAME || 'chimera-defense',
  webView: {
    bounces: false,
    overScrollMode: 'never',
    pullToRefreshEnabled: false,
    allowsBackForwardNavigationGestures: false,
  },
  navigationBar: { withBackButton: true, withHomeButton: false, withTitle: true, theme: 'dark' },
  webBundleDir: 'dist',
  permissions: [],
});
