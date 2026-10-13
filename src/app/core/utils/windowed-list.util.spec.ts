import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { createWindowedList } from './windowed-list.util';

const numbers = (n: number) => Array.from({ length: n }, (_, i) => i);

describe('createWindowedList', () => {
  it('renders the first step only, then more on demand until the list is exhausted', () => {
    TestBed.runInInjectionContext(() => {
      const source = signal(numbers(70));
      const list = createWindowedList(source, 30);
      TestBed.tick();
      expect(list.visible().length).toBe(30);
      expect(list.hasMore()).toBe(true);
      list.showMore();
      list.showMore();
      expect(list.visible().length).toBe(70);
      expect(list.hasMore()).toBe(false);
    });
  });

  it('starts over from the top when the source changes (new search or filter)', () => {
    TestBed.runInInjectionContext(() => {
      const source = signal(numbers(70));
      const list = createWindowedList(source, 30);
      TestBed.tick();
      list.showMore();
      expect(list.visible().length).toBe(60);
      source.set(numbers(50));
      TestBed.tick();
      expect(list.visible().length).toBe(30);
      expect(list.hasMore()).toBe(true);
    });
  });

  it('shows a short list entirely', () => {
    TestBed.runInInjectionContext(() => {
      const list = createWindowedList(signal(numbers(5)), 30);
      TestBed.tick();
      expect(list.visible().length).toBe(5);
      expect(list.hasMore()).toBe(false);
    });
  });
});
