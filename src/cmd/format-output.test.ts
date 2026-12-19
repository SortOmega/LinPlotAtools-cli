import { describe, expect, test } from 'bun:test';
import { formatOutput } from './format-output';

describe('formatOutput', () => {
  test('renders JSON and readable nested text', () => {
    const value = {
      board   : 'senyang',
      head    : 'xp600',
      summary : { bytes: 765 },
    };

    expect(JSON.parse(formatOutput(value, 'json'))).toEqual(value);
    expect(formatOutput(value, 'text')).toBe(
      'board: senyang\nhead: xp600\nsummary:\n  bytes: 765',
    );
  });

  test('renders arrays of records as readable text', () => {
    expect(
      formatOutput(
        {
          profiles: [
            {
              board : { id: 'senyang' },
              head  : { id: 'xp600' },
            },
          ],
        },
        'text',
      ),
    ).toBe('profiles:\n  - board:\n      id: senyang\n    head:\n      id: xp600');
  });

  test('quotes empty text values', () => {
    expect(formatOutput({ client_ip: '' }, 'text')).toBe('client_ip: ""');
  });

  test('omits null values that TOML cannot represent', () => {
    const output = formatOutput({ mode: 'DRY_RUN', responseHex: null }, 'toml');

    expect(Bun.TOML.parse(output)).toEqual({ mode: 'DRY_RUN' });
  });
});
