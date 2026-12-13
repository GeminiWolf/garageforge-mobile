import { nextStatus } from './partStatus';

describe('nextStatus', () => {
  it('moves a part one step forward', () => {
    expect(nextStatus('needed')).toBe('sourcing');
    expect(nextStatus('sourcing')).toBe('ordered');
    expect(nextStatus('ordered')).toBe('installed');
  });

  it('steps an installed part back to awaiting delivery', () => {
    expect(nextStatus('installed')).toBe('ordered');
  });
});
