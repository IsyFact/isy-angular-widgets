import {Component, ChangeDetectionStrategy} from '@angular/core';
import {createComponentFactory, Spectator} from '@ngneat/spectator/vitest';
import {expect, vi, it} from 'vitest';
import {RovingTabindexDirective} from './roving-tabindex.directive';

@Component({
  standalone: true,
  selector: 'isy-host-no-wrap',
  imports: [RovingTabindexDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <div
      isyRovingTabindex
      [itemSelector]="'button'"
      [wrap]="wrap"
      (itemActivate)="activated.push($event)"
      (escape)="escaped.push($event)"
    >
      <button id="a">A</button>
      <div [hidden]="hiddenB"><button id="b" [disabled]="disabledB">B</button></div>
      <button id="c">C</button>
    </div>
  `
})
class HostComponent {
  wrap = true;
  disabledB = false;
  hiddenB = false;
  activated: HTMLElement[] = [];
  escaped: KeyboardEvent[] = [];
}

@Component({
  standalone: true,
  imports: [RovingTabindexDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <div
      isyRovingTabindex
      [itemSelector]="'button'"
      [wrap]="wrap"
      (itemActivate)="activated.push($event)"
      (escape)="escaped.push($event)"
    >
      <button id="a">A</button>
      <button id="b" [disabled]="disabledB">B</button>
      <button id="c">C</button>
    </div>
  `
})
class HostNoWrapComponent {
  wrap = false;
  disabledB = false;
  activated: HTMLElement[] = [];
  escaped: KeyboardEvent[] = [];
}

describe('RovingTabindexDirective', () => {
  let spectator: Spectator<HostComponent>;

  const createComponent = createComponentFactory({component: HostComponent, detectChanges: false});
  const createNoWrapComponent = createComponentFactory({component: HostNoWrapComponent, detectChanges: false});

  const tabindexOf = (id: string): string | null => spectator.query(`#${id}`)?.getAttribute('tabindex') ?? null;

  const button = (id: string): HTMLButtonElement => spectator.query(`#${id}`) as HTMLButtonElement;

  const pressKey = (id: string, key: string): KeyboardEvent => {
    const event = new KeyboardEvent('keydown', {key, bubbles: true, cancelable: true});
    button(id).dispatchEvent(event);
    spectator.detectChanges();

    return event;
  };

  beforeEach(async () => {
    spectator = createComponent();
    spectator.detectChanges();
    // The directive applies the initial roving tabindex in a microtask.
    await Promise.resolve();
    spectator.detectChanges();
  });

  // exactly one tab stop initially
  it('should keep only the first item tabbable initially', () => {
    expect(tabindexOf('a')).toBe('0');
    expect(tabindexOf('b')).toBe('-1');
    expect(tabindexOf('c')).toBe('-1');
  });

  // ArrowDown / ArrowRight move forward and focus the next item
  it('should move the tab stop forward on ArrowDown', () => {
    button('a').focus();
    const focusSpy = vi.spyOn(button('b'), 'focus');

    pressKey('a', 'ArrowDown');

    expect(tabindexOf('a')).toBe('-1');
    expect(tabindexOf('b')).toBe('0');
    expect(focusSpy).toHaveBeenCalled();
  });

  it('updates the tab stops when an accordion section becomes visible', async () => {
    spectator.component.hiddenB = true;
    spectator.fixture.changeDetectorRef.markForCheck();
    spectator.fixture.detectChanges(false);
    await Promise.resolve();
    pressKey('a', 'ArrowDown');
    expect([tabindexOf('a'), tabindexOf('b'), tabindexOf('c')], 'hidden').toEqual(['-1', '-1', '0']);

    spectator.component.hiddenB = false;
    spectator.fixture.changeDetectorRef.markForCheck();
    spectator.fixture.detectChanges(false);
    await Promise.resolve();
    expect([tabindexOf('a'), tabindexOf('b'), tabindexOf('c')], 'shown').toEqual(['-1', '-1', '0']);
  });

  it('should move the tab stop forward on ArrowRight', () => {
    pressKey('a', 'ArrowRight');

    expect(tabindexOf('b')).toBe('0');
  });

  // ArrowUp / ArrowLeft move backward
  it('should move the tab stop backward on ArrowUp', () => {
    pressKey('a', 'ArrowRight');
    pressKey('b', 'ArrowUp');

    expect(tabindexOf('a')).toBe('0');
    expect(tabindexOf('b')).toBe('-1');
  });

  // Wrap-around at the ends when wrap is enabled
  it('should wrap from the last to the first item', () => {
    pressKey('a', 'ArrowRight');
    pressKey('b', 'ArrowRight');

    expect(tabindexOf('c')).toBe('0');

    pressKey('c', 'ArrowRight');

    expect(tabindexOf('a')).toBe('0');
    expect(tabindexOf('c')).toBe('-1');
  });

  //  clamp instead of wrap when wrap is disabled
  it('should clamp at the first item when wrap is disabled', async () => {
    spectator = createNoWrapComponent();
    spectator.detectChanges();
    await Promise.resolve();
    spectator.detectChanges();

    pressKey('a', 'ArrowUp');

    expect(tabindexOf('a')).toBe('0');
  });

  // disabled items are skipped
  it('should skip disabled items during navigation', async () => {
    button('b').disabled = true;
    spectator.detectChanges();
    await Promise.resolve();
    spectator.detectChanges();

    pressKey('a', 'ArrowRight');

    // B is disabled and therefore skipped; focus lands on C.
    expect(tabindexOf('a')).toBe('-1');
    expect(tabindexOf('c')).toBe('0');
  });

  // Enter activates the current item via click()
  it('should activate the current item on Enter', () => {
    const clickSpy = vi.spyOn(button('a'), 'click');

    pressKey('a', 'Enter');

    expect(clickSpy).toHaveBeenCalled();
  });

  // Space activates the current item via click()
  it('should activate the current item on Space', () => {
    const clickSpy = vi.spyOn(button('a'), 'click');

    pressKey('a', ' ');

    expect(clickSpy).toHaveBeenCalled();
  });

  // itemActivate emits the activated element on keyboard activation
  it('should emit itemActivate with the activated element on Enter', () => {
    pressKey('a', 'Enter');

    expect(spectator.component.activated).toContain(button('a'));
  });

  it('should emit itemActivate on Space', () => {
    pressKey('a', ' ');

    expect(spectator.component.activated).toContain(button('a'));
  });

  it('should emit escape on Escape without suppressing it', () => {
    const event = pressKey('a', 'Escape');

    expect(spectator.component.escaped).toContain(event);
    // Suppression is left to the host (so the dialog can still close when appropriate).
    expect(event.defaultPrevented).toBe(false);
  });

  // handled keys are prevented and stop propagation
  it('should prevent default for keys it handles', () => {
    const event = pressKey('a', 'ArrowRight');

    expect(event.defaultPrevented).toBe(true);
  });

  it('should not prevent default for keys it does not handle', () => {
    const event = pressKey('a', 'Tab');

    expect(event.defaultPrevented).toBe(false);
  });

  // focusin moves the single tab stop to the focused item
  it('should move the single tab stop to the focused element', () => {
    button('c').dispatchEvent(new FocusEvent('focusin', {bubbles: true}));
    spectator.detectChanges();

    expect(tabindexOf('a')).toBe('-1');
    expect(tabindexOf('c')).toBe('0');
  });
});

// Grid-mode host: 3×3 layout (row0: r0c0, r0c1, r0c2 | row1: r1c0, r1c1, r1c2 | row2: r2c0)
@Component({
  standalone: true,
  imports: [RovingTabindexDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <div isyRovingTabindex [itemSelector]="'button'" [navigation]="'grid'" [wrap]="wrap">
      <button id="r0c0">0,0</button>
      <button id="r0c1">0,1</button>
      <button id="r0c2">0,2</button>
      <button id="r1c0">1,0</button>
      <button id="r1c1">1,1</button>
      <button id="r1c2">1,2</button>
      <button id="r2c0">2,0</button>
    </div>
  `
})
class GridHostComponent {
  wrap = true;
}

describe('RovingTabindexDirective (navigation: grid)', () => {
  let spectator: Spectator<GridHostComponent>;

  const createComponent = createComponentFactory({component: GridHostComponent, detectChanges: false});

  const tabindexOf = (id: string): string | null => spectator.query(`#${id}`)?.getAttribute('tabindex') ?? null;

  const btn = (id: string): HTMLButtonElement => spectator.query(`#${id}`) as HTMLButtonElement;

  // Mock a 3×3 layout: cells 50×44, cell size 50 wide, 44 high.
  // Row 0: y=0,   x=0/50/100
  // Row 1: y=44,  x=0/50/100
  // Row 2: y=88,  x=0
  const CELL_W = 50;
  const CELL_H = 44;

  const mockRects: Record<string, DOMRect> = {
    r0c0: new DOMRect(0, 0, CELL_W, CELL_H),
    r0c1: new DOMRect(CELL_W, 0, CELL_W, CELL_H),
    r0c2: new DOMRect(CELL_W * 2, 0, CELL_W, CELL_H),
    r1c0: new DOMRect(0, CELL_H, CELL_W, CELL_H),
    r1c1: new DOMRect(CELL_W, CELL_H, CELL_W, CELL_H),
    r1c2: new DOMRect(CELL_W * 2, CELL_H, CELL_W, CELL_H),
    r2c0: new DOMRect(0, CELL_H * 2, CELL_W, CELL_H)
  };

  const pressKey = (id: string, key: string): KeyboardEvent => {
    const event = new KeyboardEvent('keydown', {key, bubbles: true, cancelable: true});
    btn(id).dispatchEvent(event);
    spectator.detectChanges();

    return event;
  };

  beforeEach(async () => {
    spectator = createComponent();
    spectator.detectChanges();
    await Promise.resolve();
    spectator.detectChanges();

    // Give each button its mock bounding rect.
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return mockRects[this.id] ?? new DOMRect(0, 0, 0, 0);
    });
  });

  // ArrowDown moves to the item visually below (same column)
  // ArrowUp moves to the item visually above (same column)
  // ArrowRight moves to the next item in the same row
  // ArrowLeft moves to the previous item in the same row
  it.each<[string, string, string, string]>([
    ['should move to the item below on ArrowDown', 'r0c1', 'ArrowDown', 'r1c1'],
    ['should move to the item above on ArrowUp', 'r1c1', 'ArrowUp', 'r0c1'],
    ['should move right within the same row on ArrowRight', 'r0c0', 'ArrowRight', 'r0c1'],
    ['should move left within the same row on ArrowLeft', 'r0c2', 'ArrowLeft', 'r0c1']
  ])('$0', (_description, fromBtn, key, expectedBtn) => {
    btn(fromBtn).focus();
    pressKey(fromBtn, key);

    expect(tabindexOf(expectedBtn)).toBe('0');
  });

  // ArrowRight at row end steps to the first item of the next row
  it('should step to the first item of the next row when ArrowRight reaches row end', () => {
    btn('r0c2').focus();
    pressKey('r0c2', 'ArrowRight');

    expect(tabindexOf('r1c0')).toBe('0');
  });

  // ArrowLeft at row start steps to the last item of the previous row
  it('should step to the last item of the previous row when ArrowLeft reaches row start', () => {
    btn('r1c0').focus();
    pressKey('r1c0', 'ArrowLeft');

    expect(tabindexOf('r0c2')).toBe('0');
  });

  // ArrowDown on last row stays (no wrap vertically)
  it('should not move when ArrowDown is pressed on the last row', () => {
    btn('r2c0').focus();
    pressKey('r2c0', 'ArrowDown');

    expect(tabindexOf('r2c0')).toBe('0');
  });

  // ArrowDown picks the nearest column in the target row
  it('should pick the nearest column in the target row on ArrowDown', () => {
    // r0c2 is at x=100..150; r1c2 is the closest in row1 (x=100..150)
    btn('r0c2').focus();
    pressKey('r0c2', 'ArrowDown');

    expect(tabindexOf('r1c2')).toBe('0');
  });

  // handled keys are prevented in grid mode
  it('should prevent default for arrow keys in grid grid-cols-12 gap-4 mode', () => {
    btn('r0c0').focus();
    const event = pressKey('r0c0', 'ArrowDown');

    expect(event.defaultPrevented).toBe(true);
  });
});
