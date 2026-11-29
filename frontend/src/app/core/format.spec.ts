import { formatDate, formatSize } from './format';

describe('formatSize', () => {
  it('affiche les octets sans décimale', () => {
    expect(formatSize(512)).toBe('512 o');
  });

  it('convertit en Ko, Mo et Go avec une décimale', () => {
    expect(formatSize(1536)).toBe('1.5 Ko');
    expect(formatSize(5 * 1024 * 1024)).toBe('5.0 Mo');
    expect(formatSize(2 * 1024 * 1024 * 1024)).toBe('2.0 Go');
  });
});

describe('formatDate', () => {
  it('renvoie une date non vide pour une date ISO valide', () => {
    expect(formatDate('2026-11-24T16:31:17')).toContain('2026');
  });
});
