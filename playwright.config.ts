import {defineConfig,devices} from '@playwright/test';
const deployed=process.env.BT_E2E_URL;
const baseURL=deployed||'http://127.0.0.1:4173';
export default defineConfig({
 testDir:'./e2e',timeout:90000,expect:{timeout:30000},workers:1,
 use:{baseURL,...(process.env.BT_E2E_PROXY?{proxy:{server:process.env.BT_E2E_PROXY,bypass:'127.0.0.1,localhost'}}:{}),locale:'en-US',colorScheme:'light',launchOptions:{...(process.env.BT_CHROMIUM_PATH?{executablePath:process.env.BT_CHROMIUM_PATH}:{}),args:['--no-sandbox']},trace:'retain-on-failure'},
 projects:[{name:'desktop',use:{...devices['Desktop Chrome']}},{name:'mobile',use:{...devices['Pixel 7']}}],
 ...(deployed?{}:{webServer:{command:'npm run preview -- --host 127.0.0.1 --port 4173',url:baseURL,reuseExistingServer:true}})
});
