import packageJson from './package.json' with { type: 'json' };
console.log(`Current version of the project: ${packageJson.version}`);
console.log('Hello via Bun!');
