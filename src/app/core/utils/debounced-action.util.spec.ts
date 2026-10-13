import { TestBed } from '@angular/core/testing';
import { debouncedAction } from './debounced-action.util';

describe('debouncedAction', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('collapses a burst of triggers into one call after the pause', () => {
    const action = vi.fn();
    const trigger = TestBed.runInInjectionContext(() => debouncedAction(action, 250));

    trigger();
    vi.advanceTimersByTime(100);
    trigger();
    vi.advanceTimersByTime(100);
    trigger();
    expect(action).not.toHaveBeenCalled();

    vi.advanceTimersByTime(250);
    expect(action).toHaveBeenCalledTimes(1);
  });

  it('runs again for a later burst', () => {
    const action = vi.fn();
    const trigger = TestBed.runInInjectionContext(() => debouncedAction(action, 250));

    trigger();
    vi.advanceTimersByTime(300);
    trigger();
    vi.advanceTimersByTime(300);

    expect(action).toHaveBeenCalledTimes(2);
  });
});
