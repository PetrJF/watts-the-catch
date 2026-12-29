import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests/browser',
  fullyParallel: false,
  workers: 2,
  retries: 0,
  globalTimeout: 180000,
  reporter: [['list'], ['html', {open:'never'}], ['json', {outputFile:'test-results/browser-results.json'}]],
  use: {baseURL:'http://127.0.0.1:4173', browserName:'chromium', screenshot:'only-on-failure'},
  webServer: {command:'node scripts/serve.mjs',url:'http://127.0.0.1:4173',reuseExistingServer:!process.env.CI},
  projects: [
    {name:'desktop',use:{viewport:{width:1440,height:1000}}},
    {name:'mobile',use:{viewport:{width:390,height:844},isMobile:true,hasTouch:true}},
    {name:'small-mobile',use:{viewport:{width:320,height:740},isMobile:true,hasTouch:true}}
  ]
});
