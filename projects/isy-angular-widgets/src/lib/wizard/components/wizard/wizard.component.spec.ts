import {ComponentFixture} from '@angular/core/testing';
import {Component, QueryList, SimpleChange, ViewChild, ChangeDetectionStrategy} from '@angular/core';
import {WizardComponent, WizardStepItem} from './wizard.component';
import {WizardDirective} from '../../directives/wizard.directive';
import {WizardFooterDirective} from '../../directives/wizard-footer.directive';
import {createComponentFactory, createSpyObject, Spectator} from '@ngneat/spectator/vitest';
import {IncompleteDateComponent} from '../../../incomplete-date/incomplete-date.component';
import {WidgetsConfigService} from '../../../i18n/widgets-config.service';
import {provideRouter} from '@angular/router';
import {vi} from 'vitest';
import {BreakpointObserver} from '@angular/cdk/layout';
import {of} from 'rxjs';

const stepperItems: WizardStepItem[] = [{label: 'Auswahl 1'}, {label: 'Auswahl 2'}, {label: 'Auswahl 3'}];
const stepsNumber: number = stepperItems.length;
const startIndex = 0;
const backButtonDeclaration = '#back-button';
const nextButtonDeclaration = '#next-button';
const saveButtonDeclaration = '#save-button';
const closeButtonDeclaration = '#close-button';

@Component({
  template: ` <isy-wizard
    #wizard
    [width]="width"
    [height]="height"
    [headerTitle]="headerTitle"
    [isVisible]="visible"
    [allowNext]="false"
  >
    <isy-incomplete-date *isyWizardDirective="childrenLabels[0]"></isy-incomplete-date>
    <isy-incomplete-date *isyWizardDirective="childrenLabels[1]"></isy-incomplete-date>
    <isy-incomplete-date *isyWizardDirective="childrenLabels[childrenLabels.length - 1]"></isy-incomplete-date>
  </isy-wizard>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [WizardComponent, IncompleteDateComponent, WizardDirective]
})
class TestComponent {
  @ViewChild('wizard') wizard!: WizardComponent;

  width = 50;
  height = 30;
  headerTitle = 'Wizard Title';
  visible = true;
  childrenLabels = ['Auswahl 1', 'Auswahl 2', 'Auswahl 3'];
}

@Component({
  template: ` <isy-wizard #wizard [isVisible]="true" [allowNext]="allowNext">
    <isy-incomplete-date *isyWizardDirective="childrenLabels[0]"></isy-incomplete-date>
    <isy-incomplete-date *isyWizardDirective="childrenLabels[1]"></isy-incomplete-date>
    <isy-incomplete-date *isyWizardDirective="childrenLabels[2]"></isy-incomplete-date>

    <ng-template
      isyWizardFooter
      let-index="index"
      let-showBack="showBack"
      let-showNext="showNext"
      let-showSave="showSave"
      let-allowNext="allowNext"
      let-next="next"
      let-previous="previous"
      let-save="save"
      let-close="close"
    >
      <div id="custom-footer">
        <span id="custom-index">{{ index }}</span>
        @if (showBack) {
          <button id="custom-back-button" type="button" (click)="previous()">Back</button>
        }
        @if (showNext) {
          <button id="custom-next-button" type="button" [disabled]="!allowNext" (click)="next()">Next</button>
        }
        @if (showSave) {
          <button id="custom-save-button" type="button" [disabled]="!allowNext" (click)="save()">Save</button>
        }
        <button id="custom-close-button" type="button" (click)="close()">Close</button>
      </div>
    </ng-template>
  </isy-wizard>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [WizardComponent, IncompleteDateComponent, WizardDirective, WizardFooterDirective]
})
class TestCustomFooterComponent {
  @ViewChild('wizard') wizard!: WizardComponent;

  allowNext = false;
  childrenLabels = ['Auswahl 1', 'Auswahl 2', 'Auswahl 3'];
}

let wizard: WizardComponent;
let contentChildren: QueryList<WizardDirective>;
let fixture: ComponentFixture<TestComponent>;

/**
 * Checks if the next button is active
 * @param isAllowed State of next step availability
 */
function expectNextStepIsAllowed(isAllowed: boolean): void {
  expect(wizard.allowNext).toEqual(isAllowed);
}

const widgetsConfigServiceStub: Pick<WidgetsConfigService, 'getTranslation'> = {
  getTranslation: (key: string) => key
};

const breakpointObserverStub: Pick<BreakpointObserver, 'observe' | 'isMatched'> = {
  observe: () => of({matches: false, breakpoints: {}}),
  isMatched: () => false
};

const dialogMethods = ['show', 'showModal', 'close'] as const;
const originalDialogMethods = dialogMethods.map((name) =>
  Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, name)
);

beforeAll(() => {
  for (const name of dialogMethods) {
    Object.defineProperty(HTMLDialogElement.prototype, name, {
      configurable: true,
      value(this: HTMLDialogElement): void {
        this.open = name !== 'close';
      }
    });
  }
});

afterAll(() => {
  dialogMethods.forEach((name, index) => {
    const descriptor = originalDialogMethods[index];
    if (descriptor) {
      Object.defineProperty(HTMLDialogElement.prototype, name, descriptor);
    } else {
      Reflect.deleteProperty(HTMLDialogElement.prototype, name);
    }
  });
});

describe('Unit Tests: WizardComponent', () => {
  let spectator: Spectator<WizardComponent>;
  const createComponent = createComponentFactory({
    component: WizardComponent,
    providers: [
      {provide: WidgetsConfigService, useValue: widgetsConfigServiceStub},
      {provide: BreakpointObserver, useValue: breakpointObserverStub}
    ]
  });
  beforeEach(() => {
    spectator = createComponent();
    wizard = spectator.component;
  });

  it('should create', () => {
    expect(wizard).toBeTruthy();
  });

  it('should not have an available next step on init by default', () => {
    expectNextStepIsAllowed(false);
  });

  it('should map stepper value to zero-based index', () => {
    wizard.items = stepperItems;
    wizard.allowFreeNavigation = true;

    const emitSpy = spyOn(wizard.indexChange, 'emit');

    wizard.onStepperValueChange(2);

    expect(wizard.index).toBe(1);
    expect(emitSpy).toHaveBeenCalledWith(1);
  });

  it('should ignore undefined stepper value', () => {
    wizard.items = stepperItems;
    wizard.allowFreeNavigation = true;

    const emitSpy = spyOn(wizard.indexChange, 'emit');

    wizard.onStepperValueChange(undefined);

    expect(wizard.index).toBe(0);
    expect(emitSpy).not.toHaveBeenCalled();
  });

  it('should ignore out-of-range stepper value', () => {
    wizard.items = stepperItems;
    wizard.allowFreeNavigation = true;

    const emitSpy = spyOn(wizard.indexChange, 'emit');

    wizard.onStepperValueChange(99);

    expect(wizard.index).toBe(0);
    expect(emitSpy).not.toHaveBeenCalled();
  });

  it('should not navigate to a disabled step', () => {
    wizard.items = stepperItems;
    wizard.allowFreeNavigation = true;
    wizard.stepStates = [{}, {disabled: true}];

    const emitSpy = spyOn(wizard.indexChange, 'emit');

    wizard.onStepperValueChange(2);

    expect(wizard.index).toBe(0);
    expect(emitSpy).not.toHaveBeenCalled();
  });

  it('should auto-disable following steps when configured and next is not allowed', () => {
    wizard.items = stepperItems;
    wizard.index = 0;
    wizard.allowNext = false;
    wizard.autoDisableFutureSteps = true;

    expect(wizard.isStepDisabled(0)).toBe(false);
    expect(wizard.isStepDisabled(1)).toBe(true);
    expect(wizard.isStepDisabled(2)).toBe(true);
  });

  it('should only enable the next step when auto-disable is configured and the current step is valid', () => {
    wizard.items = stepperItems;
    wizard.allowFreeNavigation = true;
    wizard.autoDisableFutureSteps = true;
    wizard.allowNext = true;

    expect(wizard.isStepDisabled(1)).toBe(false);
    expect(wizard.isStepDisabled(2)).toBe(true);

    const activateCallback = vi.fn();
    wizard.onStepSelect(2, activateCallback);
    wizard.onStepperValueChange(3);
    expect(activateCallback).not.toHaveBeenCalled();
    expect(wizard.index).toBe(0);

    wizard.onStepperValueChange(2);
    wizard.allowNext = false;
    expect(wizard.index).toBe(1);
    expect(wizard.isStepDisabled(0)).toBe(false);
    expect(wizard.isStepDisabled(2)).toBe(true);

    wizard.allowNext = true;
    expect(wizard.isStepDisabled(2)).toBe(false);
  });

  it('should still allow skipping steps when automatic disabling is not configured', () => {
    wizard.items = stepperItems;
    wizard.allowFreeNavigation = true;

    wizard.onStepperValueChange(3);

    expect(wizard.index).toBe(2);
  });

  it('should return auto-disabled tooltip text when configured', () => {
    wizard.items = stepperItems;
    wizard.index = 0;
    wizard.allowNext = false;
    wizard.autoDisableFutureSteps = true;
    wizard.disabledStepTooltip = 'Bitte vervollständigen Sie zuerst die Eingaben.';

    expect(wizard.getStepTooltip(1)).toBe('Bitte vervollständigen Sie zuerst die Eingaben.');
  });

  it('should return auto-disabled screenreader text when configured', () => {
    wizard.items = stepperItems;
    wizard.index = 0;
    wizard.allowNext = false;
    wizard.autoDisableFutureSteps = true;
    wizard.disabledStepAriaText = 'Schritt deaktiviert. Bitte vervollständigen Sie zuerst die Eingaben.';

    expect(wizard.getStepScreenReaderText(1)).toBe(
      'Schritt deaktiviert. Bitte vervollständigen Sie zuerst die Eingaben.'
    );
  });

  it('should create a default screenreader text for disabled steps', () => {
    wizard.stepStates = [{disabled: true, disabledTooltip: 'Bitte zuerst Pflichtfelder ausfuellen'}];

    expect(wizard.getStepScreenReaderText(0)).toBe('wizard.aria.disabledStep. Bitte zuerst Pflichtfelder ausfuellen');
  });

  it('should not activate a disabled step through the custom step header', () => {
    wizard.stepStates = [{disabled: true}];
    const activateCallback = vi.fn();

    wizard.onStepSelect(0, activateCallback);

    expect(activateCallback).not.toHaveBeenCalled();
  });

  it('should use the last matching breakpoint and update the width after resize', () => {
    let viewportWidth = 1000;
    const isMatched = vi.spyOn(breakpointObserverStub, 'isMatched').mockImplementation((query) => {
      const match = typeof query === 'string' ? /^\(max-width: (\d+)px\)$/.exec(query) : null;
      return match !== null && viewportWidth <= Number(match[1]);
    });
    try {
      wizard.breakpoints = {'1200px': '80vw', '800px': '95vw'};
      wizard.isVisible = true;
      spectator.detectChanges();
      const dialog = spectator.query<HTMLDialogElement>('dialog')!;
      expect(dialog.style.width).toBe('80vw');

      viewportWidth = 600;
      window.dispatchEvent(new Event('resize'));
      spectator.detectChanges();
      expect(dialog.style.width).toBe('95vw');

      viewportWidth = 1400;
      window.dispatchEvent(new Event('resize'));
      spectator.detectChanges();
      expect(dialog.style.width).toBe('50vw');
    } finally {
      isMatched.mockRestore();
    }
  });

  it('should replace and dismiss the step notice after three seconds', () => {
    vi.useFakeTimers();
    try {
      wizard.items = stepperItems;
      wizard.isVisible = true;
      wizard.allowFreeNavigation = true;
      wizard.onStepperValueChange(2);
      spectator.detectChanges();
      expect(spectator.query('[role="status"]')?.textContent).toContain('Auswahl 2');

      vi.advanceTimersByTime(2000);
      wizard.onStepperValueChange(3);
      vi.advanceTimersByTime(2000);
      spectator.detectChanges();
      expect(spectator.query('[role="status"]')?.textContent).toContain('Auswahl 3');
      vi.advanceTimersByTime(1000);
      spectator.detectChanges();
      expect(spectator.query('[role="status"]')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});

/**
 * Initializes wizard component properties
 */
function expectFirstStep(): void {
  expect(wizard.index).toEqual(startIndex);
}

/**
 * Checks if the wizard is on the second step
 * @param movements The N-th movement (step)
 */
function expectNthStep(movements: number): void {
  expect(wizard.index).toEqual(startIndex + movements);
}

/**
 * Checks if the wizard is on the last step
 */
function expectLastStep(): void {
  expect(wizard.index).toEqual(contentChildren.length - 1);
}

/**
 * Checks if the save button was pressed
 * @param isSaved State of the save button
 */
function expectIsSaved(isSaved: boolean): void {
  expect(wizard.isSaved).toEqual(isSaved);
}

/**
 * Checks if the close button is currently available and the wizard closable
 * @param isClosable State of the wizard to be closable
 */
function expectIsClosable(isClosable: boolean): void {
  expect(wizard.closable).toEqual(isClosable);
}

/**
 * Moves the wizard to the last step (position)
 */
function moveToLastStep(): void {
  for (let i = 0; i < contentChildren.length - 1; i++) {
    wizard.next();
  }
  fixture.changeDetectorRef.markForCheck();
  fixture.detectChanges(false);
  expectLastStep();
}

/**
 * Sets up the next wizard (position) available
 */
function setNextStepAvailable(): void {
  wizard.allowNext = true;
  expectNextStepIsAllowed(true);
  fixture.changeDetectorRef.markForCheck();
  fixture.detectChanges(false);
}

/**
 * Checks if the wizard moved to the next step based on the given current step.
 * @param currentStep The current step index before moving forward.
 */
function expectMovementToNextStep(currentStep: number): void {
  expect(wizard.index).toEqual(currentStep + 1);
}

describe('Integration Tests: WizardComponent with Mock Parent', () => {
  let spectator: Spectator<TestComponent>;
  const createComponent = createComponentFactory({
    component: TestComponent,
    providers: [
      provideRouter([]),
      {provide: WidgetsConfigService, useValue: widgetsConfigServiceStub},
      {provide: BreakpointObserver, useValue: breakpointObserverStub}
    ]
  });

  /**
   * Initializes wizard component properties
   */
  function initGlobalVariables(): void {
    wizard = spectator.component.wizard;
    wizard.items = stepperItems;
    contentChildren = wizard.content!;
  }

  /**
   * Queries the host DOM for an element matching the provided selector.
   * @param declaration CSS selector (e.g. '#next-button').
   * @returns The found element as HTMLElement or null if not present.
   */
  function getNativeElementAsHTMLElement(declaration: string): HTMLElement | null {
    return spectator.query<HTMLElement>(declaration);
  }

  /**
   * Returns the ids of all rendered footer buttons in DOM order.
   * @returns A list of non-empty button ids.
   */
  function getFooterButtonIds(): string[] {
    return spectator
      .queryAll<HTMLButtonElement>('button')
      .map((button) => button.id)
      .filter((id) => !!id);
  }

  /**
   * Checks whether the element matching the provided selector is disabled.
   * @param declaration CSS selector (e.g. '#next-button').
   * @returns True if the element is disabled, otherwise false.
   */
  function isElementDisabled(declaration: string): boolean {
    const el = spectator.query<HTMLButtonElement>(declaration);
    expect(el, `Element not found: ${declaration}`).not.toBeNull();
    return el!.disabled;
  }

  /**
   * Is pressing the next button
   */
  function pressNextButton(): void {
    const nextButton = getNativeElementAsHTMLElement(nextButtonDeclaration);
    expect(nextButton, 'Next button not found').not.toBeNull();
    nextButton!.click();
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges(false);
  }

  /**
   * Is pressing the back button
   */
  function pressBackButton(): void {
    const backButton = getNativeElementAsHTMLElement(backButtonDeclaration);
    expect(backButton, 'Back button not found').not.toBeNull();
    backButton!.click();
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges(false);
  }

  /**
   * Is pressing the save button
   */
  function pressSaveButton(): void {
    const saveButton = getNativeElementAsHTMLElement(saveButtonDeclaration);
    expect(saveButton, 'Save button not found').not.toBeNull();
    saveButton!.click();
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges(false);
  }

  /**
   * Is pressing the close button
   */
  function pressCloseButton(): void {
    const closeButton = getNativeElementAsHTMLElement(closeButtonDeclaration);
    expect(closeButton, 'Close button not found').not.toBeNull();
    closeButton!.click();
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges(false);
  }

  /**
   * Checks if the close button is available
   */
  function expectCloseButtonIsAvailable(): void {
    const closeButton = getNativeElementAsHTMLElement(closeButtonDeclaration);
    expect(closeButton).not.toBeNull();

    const isCloseButtonDisabled = isElementDisabled(closeButtonDeclaration);
    expect(isCloseButtonDisabled).toBe(false);
  }

  /**
   * Moves from the first step to the next step and asserts the wizard state is reset correctly.
   */
  function expectMovementToFirstStep(): void {
    const wizardPropsOnMovement = wizard.isSaved && wizard.allowNext;
    expect(wizardPropsOnMovement).toBe(false);

    setNextStepAvailable();
    pressNextButton();
    expectNthStep(1);
  }

  beforeEach(() => {
    spectator = createComponent();
    fixture = spectator.fixture;
    initGlobalVariables();
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
  });

  it('should be created', () => {
    expect(wizard).toBeTruthy();
  });

  it(`should have ${stepsNumber} steps`, () => {
    expect(wizard.items).toHaveLength(stepsNumber);
  });

  it('should have the correct start index', () => {
    expect(wizard.index).toEqual(startIndex);
  });

  it('should have the correct titles', () => {
    for (let i = 0; i < wizard.items.length; i++) {
      expect(wizard.items[i]).toEqual(stepperItems[i]);
    }
  });

  it('should render disabled step labels with tooltip and screenreader text', () => {
    wizard.stepStates = [{}, {disabled: true, disabledTooltip: 'Bitte zuerst Pflichtfelder ausfuellen'}];

    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    const stepLabels = spectator.queryAll<HTMLElement>('.isy-wizard-step-label');
    expect(stepLabels).toHaveLength(stepsNumber);
    expect(stepLabels[1].classList.contains('is-disabled')).toBe(true);

    const srText = stepLabels[1].querySelector('.visually-hidden')?.textContent?.trim();
    expect(srText).toBe('wizard.aria.disabledStep. Bitte zuerst Pflichtfelder ausfuellen');
    expect(spectator.queryAll<HTMLButtonElement>('.isy-wizard-step-button')[1].getAttribute('aria-disabled')).toBe(
      'true'
    );
    expect(spectator.query('.isy-wizard-tooltip')?.textContent).toContain('Bitte zuerst Pflichtfelder ausfuellen');
  });

  it('keeps the kit title and labels connected to the native wizard controls', () => {
    const dialog = spectator.query<HTMLDialogElement>('dialog')!;
    const title = spectator.query<HTMLElement>('.isy-wizard-header h2')!;
    const close = spectator.query<HTMLButtonElement>('.isy-wizard-close')!;
    const next = spectator.query<HTMLButtonElement>('#next-button')!;

    expect(dialog.getAttribute('aria-labelledby')).toBe(title.id);
    expect(title).toHaveClass('kern-title--large');
    expect(title).toHaveText('Wizard Title');
    expect(close.querySelector('kern-icon .kern-icon--close')).toHaveAttribute('aria-hidden', 'true');
    expect(next.querySelector('.kern-label')).toHaveText(wizard.labelNextButton);
    expect(spectator.query('.isy-wizard-step-button .kern-label')).toHaveText('Auswahl 1');
  });

  it('should render progress and change it when a step is selected', () => {
    wizard.allowFreeNavigation = true;
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    const progress = spectator.query<HTMLProgressElement>('progress')!;
    expect([progress.value, progress.max]).toEqual([1, 3]);
    expect(progress.closest('[aria-live="polite"]')).toBeTruthy();
    spectator.queryAll<HTMLButtonElement>('.isy-wizard-step-button')[1].click();
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    expect(progress.value).toBe(2);
    expect(spectator.query('[aria-current="step"]')?.textContent).toContain('Auswahl 2');
  });

  it('should give different wizard instances distinct title and progress ids', () => {
    const other = createComponent();
    const ids = [spectator, other].map((instance) => {
      const dialog = instance.query<HTMLDialogElement>('dialog')!;
      const progress = instance.query<HTMLProgressElement>('progress')!;
      expect(instance.query('label')?.getAttribute('for')).toBe(progress.id);
      return [dialog.getAttribute('aria-labelledby'), progress.id];
    });
    expect(ids[0][0]).not.toBe(ids[1][0]);
    expect(ids[0][1]).not.toBe(ids[1][1]);
  });

  it('should synchronize modal and nonmodal dialogs and external visibility', () => {
    const dialog = spectator.query<HTMLDialogElement>('dialog')!;
    const show = vi.spyOn(dialog, 'show');
    const showModal = vi.spyOn(dialog, 'showModal');
    const close = vi.spyOn(dialog, 'close');
    expect(dialog.open).toBe(true);

    wizard.modal = false;
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    expect(close).toHaveBeenCalled();
    expect(show).toHaveBeenCalled();
    expect(dialog.classList.contains('kern-dialog')).toBe(false);

    wizard.modal = true;
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    expect(showModal).toHaveBeenCalled();
    expect(dialog.classList.contains('kern-dialog')).toBe(true);

    wizard.index = 2;
    spectator.component.visible = false;
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    expect(dialog.open).toBe(false);
    expect(wizard.index).toBe(0);
  });

  it('should honor closable for modal cancel and not intercept handled Escape events', () => {
    const dialog = spectator.query<HTMLDialogElement>('dialog')!;
    const visibilitySpy = spyOn(wizard.isVisibleChange, 'emit');
    wizard.closable = false;
    const cancel = new Event('cancel', {cancelable: true});
    dialog.dispatchEvent(cancel);
    expect(cancel.defaultPrevented).toBe(true);
    expect(wizard.isVisible).toBe(true);
    expect(visibilitySpy).not.toHaveBeenCalled();

    wizard.closable = true;
    wizard.modal = false;
    const handled = new KeyboardEvent('keydown', {key: 'Escape', bubbles: true, cancelable: true});
    handled.preventDefault();
    dialog.dispatchEvent(handled);
    expect(wizard.isVisible).toBe(true);
    wizard.modal = true;
    const nestedDialog = document.createElement('dialog');
    dialog.append(nestedDialog);
    nestedDialog.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true, cancelable: true}));
    expect(wizard.isVisible).toBe(true);
    nestedDialog.remove();
    dialog.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true, cancelable: true}));
    expect(visibilitySpy).toHaveBeenCalledWith(false);
  });

  it('should have expected width and height', () => {
    expect(wizard).toBeTruthy();
    expect(wizard.width).toEqual(spectator.component.width);
    expect(wizard.height).toEqual(spectator.component.height);
  });

  it('should have available ContentChildren', () => {
    expect(contentChildren).toBeTruthy();
  });

  it('should have the correct number of content children', () => {
    const contentChildrenCount = (contentChildren as {length?: number; size?: number}).size ?? contentChildren.length;

    expect(contentChildrenCount).toBe(spectator.component.childrenLabels.length);
  });

  it('should not be saved on init', () => {
    expectIsSaved(false);
  });

  it('should emit the current index on init', () => {
    const emitIndexSpy = spyOn(wizard.indexChange, 'emit');
    wizard.ngOnInit();
    expect(emitIndexSpy).toHaveBeenCalledWith(startIndex);
  });

  it('should have the correct number of available steps', () => {
    expect(wizard.items).toHaveLength(spectator.component.childrenLabels.length);
  });

  it('should be closable by default', () => {
    expectIsClosable(true);
  });

  it('should be reseted', () => {
    expectFirstStep();
    moveToLastStep();
    wizard.ngOnChanges({
      isVisible: new SimpleChange(true, false, true)
    });
    expectFirstStep();
  });

  it('should correctly initialize the items', () => {
    const afterContentInitSpy = spyOn(wizard, 'ngAfterContentInit');
    wizard.ngAfterContentInit();

    expectFirstStep();
    expect(afterContentInitSpy).toHaveBeenCalled();
  });

  it('should use the correct back button label', () => {
    setNextStepAvailable();
    pressNextButton();
    expectNthStep(1);
    const backButton = getNativeElementAsHTMLElement(backButtonDeclaration);
    expect(backButton).not.toBeNull();
    expect(backButton!.innerHTML).toContain(wizard.labelBackButton);
  });

  it('should not have a back button while current index is 0', () => {
    expectFirstStep();
    const backButton = getNativeElementAsHTMLElement(backButtonDeclaration);
    expect(backButton).toBeNull();
  });

  it('should have a functional back button while current index > 0', () => {
    expectMovementToFirstStep();
    expectMovementToNextStep(startIndex);

    pressBackButton();
    expectFirstStep();
  });

  it('should have a back button while current index is equal to max index', () => {
    expectNextStepIsAllowed(false);

    moveToLastStep();
    setNextStepAvailable();

    const backButton = getNativeElementAsHTMLElement(backButtonDeclaration);
    expect(backButton).not.toBeNull();
  });

  it('should use the correct next button label', () => {
    const nextButton = getNativeElementAsHTMLElement(nextButtonDeclaration);
    expect(nextButton).not.toBeNull();
    expect(nextButton!.innerHTML).toContain(wizard.labelNextButton);
  });

  it('should have a next button while current index is 0', () => {
    expectFirstStep();
    const nextButton = getNativeElementAsHTMLElement(nextButtonDeclaration);
    expect(nextButton).not.toBeNull();
  });

  it('should have a disabled next button while current index is 0 and the form is invalid', () => {
    expectFirstStep();
    expectNextStepIsAllowed(false);
    expect(isElementDisabled(nextButtonDeclaration)).toBe(true);
  });

  it('should not have a disabled next button while current index is 0 and the form is valid', () => {
    expectFirstStep();
    expectNextStepIsAllowed(false);
    setNextStepAvailable();
    expect(isElementDisabled(nextButtonDeclaration)).toBe(false);
  });

  it('should have a next button while current index is < max index', () => {
    setNextStepAvailable();
    pressNextButton();

    expectNthStep(1);
    expect(wizard.index).not.toBeGreaterThan(contentChildren.length - 1);

    const nextButton = getNativeElementAsHTMLElement(nextButtonDeclaration);
    expect(nextButton).not.toBeNull();
  });

  it('should not have a next button while current index is equal to max index', () => {
    expectNextStepIsAllowed(false);

    moveToLastStep();
    setNextStepAvailable();

    const nextButton = getNativeElementAsHTMLElement(nextButtonDeclaration);
    expect(nextButton).toBeNull();
  });

  it('should use the correct save button label on last step', () => {
    moveToLastStep();
    const saveButton = getNativeElementAsHTMLElement(saveButtonDeclaration);
    expect(saveButton).not.toBeNull();
    expect(saveButton!.innerHTML).toContain(wizard.labelSaveButton);
  });

  it('should have a visible save button on last step', () => {
    moveToLastStep();
    const saveButton = getNativeElementAsHTMLElement(saveButtonDeclaration);
    expect(saveButton).not.toBeNull();
  });

  it('should have a save button be disabled on last step', () => {
    moveToLastStep();
    expectIsSaved(false);
    expect(isElementDisabled(saveButtonDeclaration)).toBe(true);
  });

  it('should have a functional save button', () => {
    const param = true;
    const emitSpy = spyOn(wizard.savingChange, 'emit');

    moveToLastStep();
    expectIsSaved(false);
    expect(getNativeElementAsHTMLElement(saveButtonDeclaration)).not.toBeNull();

    wizard.allowNext = true;
    wizard.save();

    expect(wizard.isSaved).not.toEqual(param);
    expect(emitSpy).toHaveBeenCalledWith(param);
    expectIsClosable(true);

    const backButton = getNativeElementAsHTMLElement(backButtonDeclaration);
    expect(backButton).not.toBeNull();

    const nextButton = getNativeElementAsHTMLElement(nextButtonDeclaration);
    expect(nextButton).toBeNull();
  });

  it('should use the correct close button title', () => {
    const closeButton = getNativeElementAsHTMLElement(closeButtonDeclaration);
    expect(closeButton).not.toBeNull();
    expect(closeButton!.innerHTML).toContain(wizard.labelCloseButton);
  });

  it('should render close before next on the first step', () => {
    expect(getFooterButtonIds()).toEqual(['close-button', 'next-button']);
  });

  it('should render close, back and save on the last step in that order', () => {
    moveToLastStep();
    setNextStepAvailable();

    expect(getFooterButtonIds()).toEqual(['close-button', 'back-button', 'save-button']);
  });

  it('should have an enabled close button on any step', () => {
    for (let i = 0; i < contentChildren.length - 1; i++) {
      setNextStepAvailable();
      pressNextButton();

      expectIsClosable(true);
      expectCloseButtonIsAvailable();
    }
  });

  it('should emit an event after init', () => {
    const indexChangeSpy = spyOn(wizard.indexChange, 'emit');
    wizard.ngOnInit();
    expect(indexChangeSpy).toHaveBeenCalledWith(wizard.index);
  });

  it('should correctly moving backward', () => {
    setNextStepAvailable();

    pressNextButton();
    expectNthStep(1);

    pressBackButton();
    expectFirstStep();
  });

  it('should correctly moving forward', () => {
    const indexChangedSpy = spyOn(wizard.indexChange, 'emit');
    setNextStepAvailable();
    pressNextButton();

    expectNthStep(1);
    expect(indexChangedSpy).toHaveBeenCalledWith(wizard.index);
  });

  it('should not move out of bound on forward movement', () => {
    moveToLastStep();
    expect(wizard.index).toEqual(wizard.items.length - 1);
  });

  it('should save', () => {
    const savingChangeSpy = spyOn(wizard.savingChange, 'emit');

    moveToLastStep();
    wizard.allowNext = true;
    wizard.save();

    expect(savingChangeSpy).toHaveBeenCalledWith(true);
  });

  it('should not be able to save on any step before the last step', () => {
    const saveButton = getNativeElementAsHTMLElement(saveButtonDeclaration);
    expect(saveButton).toBeNull();
  });

  it('should be closable after saving', () => {
    expectIsSaved(false);
    expectIsClosable(true);

    moveToLastStep();
    pressSaveButton();
    expectIsClosable(true);
  });

  it('should close on close button click', () => {
    const visibilityChangedSpy = spyOn(wizard.isVisibleChange, 'emit');
    pressCloseButton();

    expect(wizard.isVisible).toBe(false);
    expect(visibilityChangedSpy).toHaveBeenCalledWith(false);
  });
});

describe('Integration Tests: WizardComponent with Custom Footer', () => {
  let spectator: Spectator<TestCustomFooterComponent>;
  const createComponent = createComponentFactory({
    component: TestCustomFooterComponent,
    providers: [
      provideRouter([]),
      {provide: WidgetsConfigService, useValue: widgetsConfigServiceStub},
      {provide: BreakpointObserver, useValue: breakpointObserverStub}
    ]
  });

  /**
   * Clicks a custom footer button and updates the fixture afterwards.
   * @param selector CSS selector of the button to click.
   */
  function clickButton(selector: string): void {
    const button = spectator.query<HTMLButtonElement>(selector);
    expect(button, `Button not found: ${selector}`).not.toBeNull();
    button!.click();
    spectator.fixture.changeDetectorRef.markForCheck();
    spectator.detectChanges();
  }

  beforeEach(() => {
    spectator = createComponent();
    wizard = spectator.component.wizard;
    wizard.items = stepperItems;
    spectator.fixture.changeDetectorRef.markForCheck();
    spectator.detectChanges();
  });

  it('should render the custom footer instead of the default footer', () => {
    expect(spectator.query('#custom-footer')).not.toBeNull();
    expect(spectator.query(closeButtonDeclaration)).toBeNull();
  });

  it('should expose the current index in the footer context', () => {
    const indexValue = spectator.query('#custom-index');
    expect(indexValue).not.toBeNull();
    expect(indexValue!.textContent?.trim()).toBe('0');
  });

  it('should use the projected next action from the footer context', () => {
    const emitSpy = spyOn(wizard.indexChange, 'emit');
    spectator.component.allowNext = true;
    spectator.fixture.changeDetectorRef.markForCheck();
    spectator.detectChanges();

    clickButton('#custom-next-button');

    expect(wizard.index).toBe(1);
    expect(emitSpy).toHaveBeenCalledWith(1);
  });

  it('should use the projected save action from the footer context', () => {
    const saveSpy = spyOn(wizard.savingChange, 'emit');
    spectator.component.allowNext = true;
    wizard.index = 2;
    spectator.fixture.changeDetectorRef.markForCheck();
    spectator.detectChanges();

    clickButton('#custom-save-button');

    expect(saveSpy).toHaveBeenCalledWith(true);
  });

  it('should use the projected close action from the footer context', () => {
    const visibilitySpy = spyOn(wizard.isVisibleChange, 'emit');

    clickButton('#custom-close-button');

    expect(wizard.isVisible).toBe(false);
    expect(visibilitySpy).toHaveBeenCalledWith(false);
  });
});

describe('Accessibility Test: WizardComponent', () => {
  let spectator: Spectator<TestComponent>;
  const mockConfigService = createSpyObject(WidgetsConfigService);
  const createComponent = createComponentFactory({
    component: TestComponent,
    providers: [provideRouter([]), {provide: BreakpointObserver, useValue: breakpointObserverStub}]
  });

  beforeEach(() => {
    mockConfigService.getTranslation.mockImplementation((key: string) => {
      if (key === 'wizard.aria.close') return 'Close';
      if (key === 'wizard.toast.stepChanged') return 'Step changed';
      return key;
    });

    spectator = createComponent({
      providers: [
        {provide: WidgetsConfigService, useValue: mockConfigService},
        {provide: BreakpointObserver, useValue: breakpointObserverStub}
      ]
    });

    wizard = spectator.component.wizard;
    wizard.items = stepperItems;
    contentChildren = wizard.content!;
    spectator.fixture.changeDetectorRef.markForCheck();
    spectator.detectChanges();
  });

  it('the dialog close icon should have an aria-label attribute with "Close"', () => {
    const element = spectator.query('dialog button[aria-label]') as HTMLElement;
    expect(element.getAttribute('aria-label')).toBe('Close');
  });

  it('should update the index and emit the indexChange event on step change', () => {
    const newIndex = 1;
    const emitSpy = spyOn(wizard.indexChange, 'emit');
    wizard.items = stepperItems;

    wizard.onActiveIndexChange(newIndex);

    expect(wizard.index).toEqual(newIndex);
    expect(emitSpy).toHaveBeenCalledWith(newIndex);
  });

  it('should display a toast message indicating the step change', () => {
    const newIndex = 1;
    wizard.items = stepperItems;

    wizard.onActiveIndexChange(newIndex);

    spectator.fixture.changeDetectorRef.markForCheck();
    spectator.detectChanges();
    const notice = spectator.query<HTMLElement>('[role="status"]');
    expect(notice?.classList.contains('kern-alert--info')).toBe(true);
    expect(notice?.textContent).toContain('Step changed');
    expect(notice?.textContent).toContain(stepperItems[newIndex].label);
    spectator.detectChanges();
    expect(spectator.query('[role="status"]')).toBe(notice);
  });
});
