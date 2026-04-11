import next from 'eslint-config-next';
import eslintConfigPrettier from 'eslint-config-prettier/flat';

const nextConfigs = Array.isArray(next) ? next : [next];

/** @type {import('eslint').Linter.Config[]} */
const eslintConfig = [...nextConfigs, eslintConfigPrettier];

export default eslintConfig;
