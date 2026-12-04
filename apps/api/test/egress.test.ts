import { describe, expect, it } from 'vitest';
import { isPublicAddress, resolvePublicTarget } from '../src/egress.js';

describe('webhook egress', () => {
  it.each([
    '127.0.0.1',
    '10.0.0.1',
    '169.254.169.254',
    '172.16.0.1',
    '192.168.1.1',
    '100.100.100.200',
    '0.0.0.0',
    '224.0.0.1',
    '::1',
    '::ffff:127.0.0.1',
    'fc00::1',
    'fe80::1',
    '2001:db8::1',
    '2002:7f00:1::',
  ])('rejects special-use address %s', (address) => {
    expect(isPublicAddress(address)).toBe(false);
  });
  it.each(['8.8.8.8', '1.1.1.1', '2606:4700:4700::1111'])(
    'permits globally routable address %s',
    (address) => expect(isPublicAddress(address)).toBe(true),
  );
  it.each([
    'http://example.com',
    'https://user:secret@example.com',
    'https://127.0.0.1',
    'https://[::1]',
    'https://example.com:8443',
    'https://example.com/#fragment',
  ])('rejects unsafe URL %s', async (url) => {
    await expect(resolvePublicTarget(url)).rejects.toThrow();
  });
});
