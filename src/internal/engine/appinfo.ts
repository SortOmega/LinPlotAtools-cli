import packageJson from '../../../package.json' with { type: 'json' };

export const AppName =
  process.platform === 'win32'
    ? 'WinPlotAtools'
    : process.platform === 'darwin'
      ? 'MacPlotAtools'
      : 'LinPlotAtools';

export const AppVersion = packageJson.version;
