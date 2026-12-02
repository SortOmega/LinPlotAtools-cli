// import packageJson from './package.json' with { type: 'json' };

import { execute } from './src/cmd/root';

execute().catch((err) => {
  console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
// console.log(`Current version of the project: ${packageJson.version}`);
// console.log('Hello via Bun!');
