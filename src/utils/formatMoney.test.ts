import { formatMoney, parseMonthlyBudget } from './formatMoney';

describe('formatMoney', () => {
  it('shows whole amounts without decimals', () => {
    expect(formatMoney(0)).toBe('R0');
    expect(formatMoney(1500)).toBe('R1,500');
    expect(formatMoney(1234567)).toBe('R1,234,567');
  });

  it('shows cents with two digits', () => {
    expect(formatMoney(1234.5)).toBe('R1,234.50');
    expect(formatMoney(99.99)).toBe('R99.99');
    expect(formatMoney(10.004)).toBe('R10');
  });

  it('uses the currency symbol', () => {
    expect(formatMoney(250, 'USD')).toBe('$250');
    expect(formatMoney(250, 'EUR')).toBe('€250');
  });

  it('treats a non-number as zero', () => {
    expect(formatMoney(Number.NaN)).toBe('R0');
  });

  it('reads back what it shows', () => {
    expect(parseMonthlyBudget('1,234.50')).toBe(1234.5);
  });
});
