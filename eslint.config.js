import tseslint from 'typescript-eslint';
export default tseslint.config(
 {ignores:['dist/**','node_modules/**','sources/**','test-results*/**','playwright-report/**']},
 ...tseslint.configs.recommended,
 {files:['src/**/*.{ts,tsx}','tests/**/*.{ts,tsx}','e2e/**/*.ts'],rules:{
   '@typescript-eslint/no-unused-vars':['error',{argsIgnorePattern:'^_',varsIgnorePattern:'^_'}],
   '@typescript-eslint/no-explicit-any':'error'
 }}
);
