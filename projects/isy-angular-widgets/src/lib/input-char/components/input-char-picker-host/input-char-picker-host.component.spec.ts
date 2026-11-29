import {Component, EventEmitter, Input, Output, signal, ChangeDetectionStrategy} from '@angular/core';
import {fakeAsync, tick} from '@angular/core/testing';
import {CdkDrag, CdkDragHandle} from '@angular/cdk/drag-drop';
import {KernIcon, KernTitle} from '@kern-ux-annex/kern-angular-kit';
import {createComponentFactory, createSpyObject, Spectator} from '@ngneat/spectator/vitest';
import {InputCharPickerHostComponent} from './input-char-picker-host.component';
import {InputCharPickerService} from '../../services/input-char-picker.service';
import {CharacterService} from '../../services/character.service';
import {WidgetsConfigService} from '../../../i18n/widgets-config.service';
import {Datentyp} from '../../model/datentyp';
import type {InputCharPickerState} from '../../model/input-char-picker.model';
import {InputCharSelection, Zeichenobjekt} from '../../model/model';
import {expect, vi} from 'vitest';

@Component({
  standalone: true,
  selector: 'isy-input-char-dialog',
  changeDetection: ChangeDetectionStrategy.Eager,
  template: ''
})
class InputCharDialogStubComponent {
  @Input() charList: Zeichenobjekt[] = [];

  @Input() resetKey = 0;

  @Input() selection: InputCharSelection | undefined;

  @Input() selectedCharacter: string | undefined;

  @Output() insertCharacter = new EventEmitter<string>();

  @Output() selectionChange = new EventEmitter<InputCharSelection | undefined>();

  @Output() selectedCharacterChange = new EventEmitter<string | undefined>();
}

let visibleRectSourceElement: HTMLElement | undefined;

/**
 * Returns a DOMRectList with at least one rect.
 * @returns A visible DOMRectList.
 */
function createVisibleDomRectList(): DOMRectList {
  visibleRectSourceElement?.remove();

  visibleRectSourceElement = document.createElement('div');
  visibleRectSourceElement.style.position = 'fixed';
  visibleRectSourceElement.style.left = '0';
  visibleRectSourceElement.style.top = '0';
  visibleRectSourceElement.style.width = '10px';
  visibleRectSourceElement.style.height = '10px';
  visibleRectSourceElement.style.visibility = 'visible';
  visibleRectSourceElement.style.display = 'block';

  document.body.appendChild(visibleRectSourceElement);

  return visibleRectSourceElement.getClientRects();
}

/**
 * Returns an empty DOMRectList.
 * @returns An empty DOMRectList.
 */
function createEmptyDomRectList(): DOMRectList {
  return document.createElement('div').getClientRects();
}

/**
 * Removes the temporary element used to create a visible DOMRectList.
 */
function cleanupVisibleDomRectSourceElement(): void {
  visibleRectSourceElement?.remove();
  visibleRectSourceElement = undefined;
}

/**
 * Mocks an element as connected and visible.
 * @param element The element to mock.
 */
function mockElementAvailable(element: HTMLElement): void {
  vi.spyOn(element, 'isConnected', 'get').mockReturnValue(true);
  vi.spyOn(element, 'getClientRects').mockReturnValue(createVisibleDomRectList());
  element.style.visibility = 'visible';
}

/**
 * Mocks an element as connected but not visible.
 * @param element The element to mock.
 */
function mockElementUnavailable(element: HTMLElement): void {
  vi.spyOn(element, 'isConnected', 'get').mockReturnValue(true);
  vi.spyOn(element, 'getClientRects').mockReturnValue(createEmptyDomRectList());
  element.style.visibility = 'visible';
}

describe('Unit Tests: InputCharPickerHostComponent', () => {
  let spectator: Spectator<InputCharPickerHostComponent>;

  const visible = signal(false);

  const state = signal<InputCharPickerState | undefined>(undefined);

  let triggerElement: HTMLElement | undefined;

  const pickerServiceMock = {
    visible,
    state,
    close: vi.fn(),
    finishClose: vi.fn(),
    insertCharacter: vi.fn(),
    updateSelection: vi.fn(),
    updateSelectedCharacter: vi.fn(),
    getTriggerElement: vi.fn(() => triggerElement)
  };

  const charServiceSpy = createSpyObject(CharacterService);

  const configServiceSpy = createSpyObject(WidgetsConfigService);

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

  /**
   * Creates a picker state with default values and applies optional overrides.
   * @param overrides Partial state overrides.
   * @returns InputCharPickerState with defaults and overrides applied.
   */
  function createPickerState(overrides: Partial<InputCharPickerState> = {}): InputCharPickerState {
    return {
      datentyp: Datentyp.DATENTYP_C,
      width: '740px',
      height: '460px',
      header: undefined,
      closable: true,
      draggable: true,
      resizable: false,
      dismissableMask: false,
      closeOnEscape: true,
      modal: false,
      resetKey: 1,
      selection: undefined,
      selectedCharacter: undefined,
      ...overrides
    };
  }

  const createComponent = createComponentFactory({
    component: InputCharPickerHostComponent,
    detectChanges: false,
    overrideComponents: [
      [
        InputCharPickerHostComponent,
        {
          set: {
            imports: [CdkDrag, CdkDragHandle, InputCharDialogStubComponent, KernIcon, KernTitle]
          }
        }
      ]
    ],
    providers: [
      {provide: InputCharPickerService, useValue: pickerServiceMock},
      {provide: CharacterService, useValue: charServiceSpy},
      {provide: WidgetsConfigService, useValue: configServiceSpy}
    ]
  });

  const render = (): void => spectator.fixture.detectChanges(false);

  beforeEach(() => {
    visible.set(false);
    state.set(undefined);
    triggerElement = undefined;

    pickerServiceMock.close.mockReset();
    pickerServiceMock.finishClose.mockReset();
    pickerServiceMock.insertCharacter.mockReset();
    pickerServiceMock.updateSelection.mockReset();
    pickerServiceMock.updateSelectedCharacter.mockReset();
    pickerServiceMock.getTriggerElement.mockReset();
    pickerServiceMock.getTriggerElement.mockImplementation(() => triggerElement);

    charServiceSpy.getCharactersByDataType.mockReset();
    charServiceSpy.getCharactersByDataType.mockReturnValue([]);

    configServiceSpy.getTranslation.mockReset();
    configServiceSpy.getTranslation.mockImplementation((key: string) => key);

    spectator = createComponent();
    render();
  });

  afterEach(() => {
    cleanupVisibleDomRectSourceElement();
  });

  it('should create', () => {
    expect(spectator.component).toBeTruthy();
  });

  it('should return an empty character list when no picker state exists', () => {
    expect(spectator.component.allCharacters()).toEqual([]);
    expect(charServiceSpy.getCharactersByDataType).not.toHaveBeenCalled();
  });

  it('should load characters for the current picker state datatype', () => {
    const characters = [{zeichen: 'Ä'}] as Zeichenobjekt[];

    charServiceSpy.getCharactersByDataType.mockReturnValue(characters);

    state.set(createPickerState({datentyp: Datentyp.DATENTYP_C}));

    render();

    expect(spectator.component.allCharacters()).toBe(characters);
    expect(charServiceSpy.getCharactersByDataType).toHaveBeenCalledWith(Datentyp.DATENTYP_C);
  });

  it('should update the character list when the picker state datatype changes', () => {
    const charactersForA = [{zeichen: 'À'}] as Zeichenobjekt[];
    const charactersForC = [{zeichen: 'Ç'}] as Zeichenobjekt[];

    charServiceSpy.getCharactersByDataType.mockImplementation((datentyp: Datentyp) => {
      if (datentyp === Datentyp.DATENTYP_A) {
        return charactersForA;
      }

      return charactersForC;
    });

    state.set(createPickerState({datentyp: Datentyp.DATENTYP_A}));
    render();

    expect(spectator.component.allCharacters()).toBe(charactersForA);

    state.set(createPickerState({datentyp: Datentyp.DATENTYP_C}));
    render();

    expect(spectator.component.allCharacters()).toBe(charactersForC);
    expect(charServiceSpy.getCharactersByDataType).toHaveBeenCalledWith(Datentyp.DATENTYP_A);
    expect(charServiceSpy.getCharactersByDataType).toHaveBeenCalledWith(Datentyp.DATENTYP_C);
  });

  it('should delegate inserted characters to the picker service', () => {
    spectator.component.insertCharacter('Ä');

    expect(pickerServiceMock.insertCharacter).toHaveBeenCalledWith('Ä');
  });

  it('should delegate selection updates to the picker service', () => {
    const selection: InputCharSelection = {group: 'baseChars', value: 'A'};

    spectator.component.updateSelection(selection);

    expect(pickerServiceMock.updateSelection).toHaveBeenCalledWith(selection);
  });

  it('should delegate selected character updates to the picker service', () => {
    spectator.component.updateSelectedCharacter('Ä');

    expect(pickerServiceMock.updateSelectedCharacter).toHaveBeenCalledWith('Ä');
  });

  it('should delegate cleared selected character updates to the picker service', () => {
    spectator.component.updateSelectedCharacter(undefined);

    expect(pickerServiceMock.updateSelectedCharacter).toHaveBeenCalledWith(undefined);
  });

  it('should close the picker when the dialog closes', () => {
    const currentState = createPickerState();

    visible.set(true);
    state.set(currentState);

    spectator.component.onDialogClose();

    expect(pickerServiceMock.close).toHaveBeenCalled();
    expect(pickerServiceMock.finishClose).toHaveBeenCalledWith(currentState);
  });

  it('should not restore focus when the trigger button is disabled', fakeAsync(() => {
    const button = document.createElement('button');
    button.disabled = true;

    const focusSpy = vi.spyOn(button, 'focus');

    mockElementAvailable(button);

    triggerElement = button;

    visible.set(true);
    state.set(createPickerState());

    spectator.component.onDialogClose();
    render();
    tick();

    expect(focusSpy).not.toHaveBeenCalled();
  }));

  it('should not restore focus when the trigger element is no longer connected', fakeAsync(() => {
    const button = document.createElement('button');
    const focusSpy = vi.spyOn(button, 'focus');

    vi.spyOn(button, 'isConnected', 'get').mockReturnValue(false);

    triggerElement = button;

    visible.set(true);
    state.set(createPickerState());

    spectator.component.onDialogClose();
    render();
    tick();

    expect(focusSpy).not.toHaveBeenCalled();
  }));

  it('should close the picker after a document click when the trigger element is no longer visible', fakeAsync(() => {
    const button = document.createElement('button');
    const currentState = createPickerState();

    mockElementUnavailable(button);

    triggerElement = button;

    visible.set(true);
    state.set(currentState);

    spectator.component.onDocumentClick();
    tick();

    expect(pickerServiceMock.close).toHaveBeenCalled();
    expect(pickerServiceMock.finishClose).toHaveBeenCalledWith(currentState);
  }));

  it('should close the picker after a document click when the trigger element is missing', fakeAsync(() => {
    const currentState = createPickerState();

    triggerElement = undefined;

    visible.set(true);
    state.set(currentState);

    spectator.component.onDocumentClick();
    tick();

    expect(pickerServiceMock.close).toHaveBeenCalled();
    expect(pickerServiceMock.finishClose).toHaveBeenCalledWith(currentState);
  }));

  it('should not check the trigger element after a document click when the picker is not visible', fakeAsync(() => {
    visible.set(false);
    state.set(createPickerState());

    spectator.component.onDocumentClick();
    tick();

    expect(pickerServiceMock.getTriggerElement).not.toHaveBeenCalled();
    expect(pickerServiceMock.close).not.toHaveBeenCalled();
  }));

  it('should clear an existing trigger check timer before scheduling a new one', fakeAsync(() => {
    const button = document.createElement('button');
    const currentState = createPickerState();

    mockElementUnavailable(button);

    triggerElement = button;

    visible.set(true);
    state.set(currentState);

    spectator.component.onDocumentClick();
    spectator.component.onDocumentClick();

    tick();

    expect(pickerServiceMock.getTriggerElement).toHaveBeenCalledTimes(1);
    expect(pickerServiceMock.close).toHaveBeenCalledTimes(1);
    expect(pickerServiceMock.finishClose).toHaveBeenCalledTimes(1);
    expect(pickerServiceMock.finishClose).toHaveBeenCalledWith(currentState);
  }));

  it('should render the dialog only when a picker state exists', () => {
    expect(spectator.query('dialog')).toBeFalsy();

    state.set(createPickerState());
    visible.set(true);

    render();

    expect(spectator.query('dialog')).toBeTruthy();
  });

  it('opens the native dialog in the requested modal mode and closes on service visibility change', async () => {
    const show = vi.spyOn(HTMLDialogElement.prototype, 'show');
    const showModal = vi.spyOn(HTMLDialogElement.prototype, 'showModal');
    const close = vi.spyOn(HTMLDialogElement.prototype, 'close');
    state.set(createPickerState({modal: false}));
    visible.set(true);
    render();
    await spectator.fixture.whenStable();

    expect(show).toHaveBeenCalledOnce();
    expect(showModal).not.toHaveBeenCalled();
    expect(spectator.query('dialog')?.classList.contains('kern-dialog')).toBe(false);

    state.set(createPickerState({modal: true}));
    render();
    await spectator.fixture.whenStable();

    expect(close).toHaveBeenCalledOnce();
    expect(showModal).toHaveBeenCalledOnce();
    expect(spectator.query('dialog')?.classList.contains('kern-dialog')).toBe(true);

    visible.set(false);
    render();
    await spectator.fixture.whenStable();
    expect(close).toHaveBeenCalledTimes(2);
    expect(pickerServiceMock.finishClose).toHaveBeenCalled();
    show.mockRestore();
    showModal.mockRestore();
    close.mockRestore();
  });

  it('honors the Escape and backdrop dismissal options', () => {
    state.set(createPickerState({modal: true, closeOnEscape: false, dismissableMask: true}));
    visible.set(true);
    render();
    const dialog = spectator.query('dialog') as HTMLDialogElement;
    vi.spyOn(dialog, 'getBoundingClientRect').mockReturnValue({
      left: 100,
      right: 500,
      top: 100,
      bottom: 400
    } as DOMRect);

    dialog.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true, cancelable: true}));
    dialog.dispatchEvent(new MouseEvent('click', {clientX: 200, clientY: 200, bubbles: true}));
    expect(pickerServiceMock.close).not.toHaveBeenCalled();

    dialog.dispatchEvent(new MouseEvent('click', {clientX: 50, clientY: 50, bubbles: true}));
    expect(pickerServiceMock.close).toHaveBeenCalledOnce();
  });

  it('should clear the pending trigger check timer on destroy', fakeAsync(() => {
    const button = document.createElement('button');

    mockElementUnavailable(button);

    triggerElement = button;

    visible.set(true);
    state.set(createPickerState());

    spectator.component.onDocumentClick();
    spectator.component.ngOnDestroy();

    tick();

    expect(pickerServiceMock.close).not.toHaveBeenCalled();
    expect(pickerServiceMock.finishClose).not.toHaveBeenCalled();
  }));

  it('should keep the configured width and height on the dialog', () => {
    state.set(createPickerState({width: '740px', height: '460px'}));
    visible.set(true);
    render();

    const dialogEl = spectator.query('dialog') as HTMLDialogElement;
    expect(dialogEl.style.width).toBe('740px');
    expect(dialogEl.style.height).toBe('460px');
  });

  it('should assign a dedicated styleClass to the dialog for responsive padding overrides', () => {
    state.set(createPickerState());
    visible.set(true);
    render();

    expect(spectator.query('dialog.input-char-picker-dialog')).toBeTruthy();
  });

  describe('aria-label handling', () => {
    it('keeps the dialog title and close button accessible when the picker state changes', () => {
      state.set(createPickerState({header: 'First title', closePickerAriaLabel: 'Close first'}));
      render();

      const dialog = spectator.query('dialog')!;
      const title = spectator.query('#input-char-picker-title')!;
      const close = spectator.query<HTMLButtonElement>('.input-char-picker-close')!;
      expect(dialog).toHaveAttribute('aria-labelledby', title.id);
      expect(title).toHaveClass('kern-title--large');
      expect(title).toHaveText('First title');
      expect(close).toHaveAttribute('aria-label', 'Close first');
      expect(close.querySelector('kern-icon .kern-icon--close')).toHaveAttribute('aria-hidden', 'true');

      state.set(createPickerState({header: 'Updated title', closePickerAriaLabel: 'Close updated'}));
      render();
      render();
      expect(title).toHaveText('Updated title');
      expect(close).toHaveAttribute('aria-label', 'Close updated');
    });

    it('should use default closeAriaLabel from configService when closePickerAriaLabel is not provided', () => {
      state.set(createPickerState());
      visible.set(true);
      render();

      const closeAriaLabel = spectator.query('.input-char-picker-close')?.getAttribute('aria-label');

      expect(closeAriaLabel).toBe('inputChar.aria.closePicker');
      expect(configServiceSpy.getTranslation).toHaveBeenCalledWith('inputChar.aria.closePicker');
    });

    it('should use custom closePickerAriaLabel from state when provided', () => {
      state.set(createPickerState({closePickerAriaLabel: 'Custom close picker label'}));
      visible.set(true);
      render();

      const closeAriaLabel = spectator.query('.input-char-picker-close')?.getAttribute('aria-label');

      expect(closeAriaLabel).toBe('Custom close picker label');
    });

    it('should prioritize custom closePickerAriaLabel over default translation', () => {
      state.set(createPickerState({closePickerAriaLabel: 'Custom close picker label'}));
      visible.set(true);
      render();

      const closeAriaLabel = spectator.query('.input-char-picker-close')?.getAttribute('aria-label');

      // The custom label should be used, so getTranslation for the default should not be called for this specific check
      expect(closeAriaLabel).not.toBe('inputChar.aria.closePicker');
      expect(closeAriaLabel).toBe('Custom close picker label');
    });
  });
});
