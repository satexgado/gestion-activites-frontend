import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { InfiniteScrollSentinelComponent } from './infinite-scroll-sentinel.component';

type Callback = (entries: { isIntersecting: boolean }[]) => void;

class FakeObserver {
  static instances: FakeObserver[] = [];
  constructor(public callback: Callback) {
    FakeObserver.instances.push(this);
  }
  observe(): void {}
  disconnect(): void {}
}

@Component({
  imports: [InfiniteScrollSentinelComponent],
  template: '<app-infinite-scroll-sentinel [disabled]="disabled()" (reached)="reached = reached + 1" />',
})
class HostComponent {
  readonly disabled = signal(false);
  reached = 0;
}

describe('InfiniteScrollSentinelComponent', () => {
  beforeEach(() => {
    FakeObserver.instances = [];
    (globalThis as unknown as { IntersectionObserver: unknown }).IntersectionObserver = FakeObserver;
  });

  it('emits when it comes into view, and stays silent while disabled', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const observer = FakeObserver.instances[0];

    observer.callback([{ isIntersecting: true }]);
    expect(fixture.componentInstance.reached).toBe(1);

    fixture.componentInstance.disabled.set(true);
    fixture.detectChanges();
    observer.callback([{ isIntersecting: true }]);
    expect(fixture.componentInstance.reached).toBe(1);
  });

  it('fires again when re-enabled while it is still in view', async () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.disabled.set(true);
    fixture.detectChanges();
    FakeObserver.instances[0].callback([{ isIntersecting: true }]);
    expect(fixture.componentInstance.reached).toBe(0);

    fixture.componentInstance.disabled.set(false);
    fixture.detectChanges();
    await Promise.resolve();
    expect(fixture.componentInstance.reached).toBe(1);
  });
});
