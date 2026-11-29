import {MultiSelectButtonComponent} from './multi-select-button.component';
import {createComponentFactory, Spectator} from '@ngneat/spectator/vitest';
import sonderzeichenliste from '../../sonderzeichenliste.json';
import {
  InputCharData,
  InputCharSelectionGroup,
  InputCharSelectionValue,
  Schriftzeichengruppe,
  Zeichenobjekt
} from '../../model/model';
import {By} from '@angular/platform-browser';
import {ComponentFixture} from '@angular/core/testing';
import {vi} from 'vitest';

let spectator: Spectator<MultiSelectButtonComponent>;
let component: MultiSelectButtonComponent;
let fixture: ComponentFixture<MultiSelectButtonComponent>;

const charset = sonderzeichenliste as Zeichenobjekt[];
const bases = [...new Set(charset.map((item) => (item.grundzeichen === '' ? '*' : item.grundzeichen)))];
const groups = [...new Set(charset.map((item) => item.schriftzeichengruppe))];

const headerStr = 'All';

const inputData: InputCharData = {
  baseChars: {
    label: 'Base',
    values: bases
  },
  groups: {
    label: 'Groups',
    values: groups
  }
};

const props = {
  dataToDisplay: inputData,
  allButtonOptionsLabel: headerStr
};

describe('Unit Tests: MultiSelectButtonComponent', () => {
  const createComponent = createComponentFactory({
    component: MultiSelectButtonComponent,
    detectChanges: false
  });

  beforeEach(() => {
    spectator = createComponent({props});
    component = spectator.component;
    fixture = spectator.fixture;
    fixture.detectChanges(false);
  });

  // Helper: in unit tests, only call render() when the DOM needs to be updated.
  const render = (): void => fixture.detectChanges(false);

  const selectGroup = (group: InputCharSelectionGroup, value: InputCharSelectionValue): void => {
    component.models = {...component.models, [group]: value};
    component.triggerUpdate(group);
  };

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('all button should be selected on init', () => {
    expect(component.value).toBeUndefined();
    expect(component.allOptions[0].label).toBe(headerStr);
    expect(component.allOptionsModel).toEqual(component.allOptions[0]);
    expect(component.activeIndex).toEqual([]);
  });

  it('should update the all button label at runtime when allButtonOptionsLabel changes', () => {
    const previousAllOptions = component.allOptions;

    spectator.setInput('allButtonOptionsLabel', 'Alle');
    render();

    expect(component.allOptions).not.toBe(previousAllOptions);
    expect(component.allOptions[0].label).toBe('Alle');
    expect(component.allOptionsModel).toEqual(component.allOptions[0]);
    expect(spectator.query('.all-selectbutton .kern-label')).toHaveText('Alle');
    expect(spectator.query('.all-selectbutton')).toHaveAttribute('aria-pressed', 'true');
    expect(spectator.query('.input-char-filter-header .kern-title')).toHaveText('Base');
  });

  it('should always have the correct value when clicking through multiple selections', () => {
    const writeValueSpy = spyOn(component, 'writeValue');
    spyOn(component.valueChange, 'emit');

    bases.forEach((base: string) => {
      selectGroup('baseChars', base);

      expect(component.value).toEqual({group: 'baseChars', value: base});
      expect(component.valueChange.emit).toHaveBeenCalledWith({group: 'baseChars', value: base});
      expect(writeValueSpy).toHaveBeenCalled();
    });

    groups.forEach((schriftzeichengruppe: Schriftzeichengruppe) => {
      selectGroup('groups', schriftzeichengruppe);

      expect(component.value).toEqual({group: 'groups', value: schriftzeichengruppe});
      expect(component.valueChange.emit).toHaveBeenCalledWith({group: 'groups', value: schriftzeichengruppe});
      expect(writeValueSpy).toHaveBeenCalled();
    });
  });

  it('should open the selected accordion group when a value is written', () => {
    component.writeValue({group: 'baseChars', value: 'A'});

    expect(component.activeIndex).toBe('baseChars');
    expect(component.allOptionsModel).toBeUndefined();
  });

  it('should reset the visible selection state when value is undefined', () => {
    component.writeValue({group: 'baseChars', value: 'A'});

    expect(component.activeIndex).toBe('baseChars');

    component.writeValue(undefined);

    expect(component.value).toBeUndefined();
    expect(component.activeIndex).toEqual([]);
    expect(component.allOptionsModel).toEqual(component.allOptions[0]);
  });

  it('should reset the visible state when resetKey changes and value is undefined', () => {
    component.writeValue({group: 'baseChars', value: 'A'});

    spectator.setInput('value', undefined);
    spectator.setInput('resetKey', 1);
    render();

    expect(component.value).toBeUndefined();
    expect(component.activeIndex).toEqual([]);
    expect(component.allOptionsModel).toEqual(component.allOptions[0]);
  });

  it('should register onChange callback', () => {
    const onChangeSpy = vi.fn();

    component.registerOnChange(onChangeSpy);
    component.onChange('A');

    expect(onChangeSpy).toHaveBeenCalled();
  });

  it('should register onTouched callback', () => {
    const onTouchedSpy = vi.fn();

    component.registerOnTouched(onTouchedSpy);
    component.onTouched();

    expect(onTouchedSpy).toHaveBeenCalled();
  });

  it('should disable the component when setDisabledState is called with true', () => {
    component.setDisabledState(true);

    expect(component.disabled).toBe(true);
  });

  it('should have undefined value after all button click', () => {
    const allSelectButton = spectator.query('.all-selectbutton') as HTMLButtonElement;

    component.writeValue({group: 'baseChars', value: 'A'});
    render();

    allSelectButton.click();
    render();

    expect(component.value).toBeUndefined();
  });

  describe('with custom aria-label properties', () => {
    it('should use default getAllButtonAriaLabel from configService when allButtonAriaLabel is not provided', () => {
      const result = component.getAllButtonAriaLabel();

      expect(result).toBe('Alle Zeichen wählen');
    });

    it('should use custom allButtonAriaLabel when provided', () => {
      spectator.setInput('allButtonAriaLabel', 'Custom all characters label');

      const result = component.getAllButtonAriaLabel();

      expect(result).toBe('Custom all characters label');
    });

    it('should use default getBaseCharsAriaLabel from configService when baseCharsAriaLabel is not provided', () => {
      const result = component.getBaseCharsAriaLabel();

      expect(result).toBe('Basis-Zeichen wählen');
    });

    it('should use custom baseCharsAriaLabel when provided', () => {
      spectator.setInput('baseCharsAriaLabel', 'Custom base chars label');

      const result = component.getBaseCharsAriaLabel();

      expect(result).toBe('Custom base chars label');
    });

    it('should use default getGroupsAriaLabel from configService when groupsAriaLabel is not provided', () => {
      const result = component.getGroupsAriaLabel();

      expect(result).toBe('Zeichengruppen wählen');
    });

    it('should use custom groupsAriaLabel when provided', () => {
      spectator.setInput('groupsAriaLabel', 'Custom groups label');

      const result = component.getGroupsAriaLabel();

      expect(result).toBe('Custom groups label');
    });
  });
});

describe('Integration Tests: MultiSelectButtonComponent', () => {
  const createComponent = createComponentFactory({
    component: MultiSelectButtonComponent
  });

  beforeEach(() => {
    spectator = createComponent({props});
    component = spectator.component;
    fixture = spectator.fixture;
    spectator.detectChanges();
  });

  const selectOption = (groupClass: string, value: string): void => {
    const selectButton = fixture.debugElement
      .queryAll(By.css(`${groupClass} [data-filter-value]`))
      .find((elem) => (elem.nativeElement.textContent ?? '').trim() === value)?.nativeElement as HTMLElement;

    expect(selectButton).toBeTruthy();
    selectButton.click();
    fixture.detectChanges();
  };

  const selectSchriftzeichengruppe = (schriftzeichengruppe: Schriftzeichengruppe): void => {
    selectOption('.charset-selectbutton-1', String(schriftzeichengruppe));
  };

  const selectBasis = (basis: string): void => {
    selectOption('.charset-selectbutton-0', basis);
  };

  it('should always have the correct value when clicking through multiple selections', () => {
    bases.forEach((base: string) => {
      selectBasis(base);
      expect(component.value).toEqual({group: 'baseChars', value: base});
    });

    groups.forEach((schriftzeichengruppe: Schriftzeichengruppe) => {
      selectSchriftzeichengruppe(schriftzeichengruppe);
      expect(component.value).toEqual({group: 'groups', value: schriftzeichengruppe});
    });
  });

  bases.forEach((base: string) => {
    it(`should show 'baseChars' and ${base} in value with those present in input`, () => {
      selectBasis(base);

      expect(component.value?.group).toEqual('baseChars');
      expect(component.value?.value).toEqual(base);
    });
  });

  groups.forEach((group: Schriftzeichengruppe) => {
    it(`should show 'groups' and ${group} in value with those present in input`, () => {
      selectSchriftzeichengruppe(group);

      expect(component.value?.group).toEqual('groups');
      expect(component.value?.value).toEqual(group);
    });
  });

  it('should order the accordions according to input', () => {
    const accordionHeaders = spectator.queryAll('.input-char-filter-header');

    expect(accordionHeaders[0].textContent).toContain(inputData.baseChars.label);
    expect(accordionHeaders[1].textContent).toContain(inputData.groups.label);
  });

  it('expands one filter group and exposes its selected value', () => {
    const headers = spectator.queryAll('.input-char-filter-header');
    headers[0].click();
    fixture.detectChanges();
    expect(headers[0].getAttribute('aria-expanded')).toBe('true');
    expect(spectator.query('.charset-selectbutton-0')?.hasAttribute('hidden')).toBe(false);

    selectBasis('A');
    const selected = spectator.query('.charset-selectbutton-0 [aria-checked="true"]');
    expect(selected?.textContent?.trim()).toBe('A');

    headers[1].click();
    fixture.detectChanges();
    expect(headers[0].getAttribute('aria-expanded')).toBe('false');
    expect(spectator.query('.charset-selectbutton-0')?.hasAttribute('hidden')).toBe(true);
    expect(headers[1].getAttribute('aria-expanded')).toBe('true');
  });

  it('clears a selected filter when the same value is activated again', () => {
    selectBasis('A');
    expect(component.value).toEqual({group: 'baseChars', value: 'A'});
    selectBasis('A');
    expect(component.value).toBeUndefined();
    expect(spectator.query('.all-selectbutton')?.getAttribute('aria-pressed')).toBe('true');
  });

  it('should show the correct text on select all button', () => {
    const allSelectButton = spectator.debugElement.query(By.css('.all-selectbutton'));

    expect((allSelectButton.nativeElement.textContent ?? '').trim()).toEqual(headerStr);
  });
});
