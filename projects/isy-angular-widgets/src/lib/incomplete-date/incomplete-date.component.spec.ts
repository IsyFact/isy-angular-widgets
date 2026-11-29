import {ChangeDetectionStrategy, Component} from '@angular/core';
import {FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators} from '@angular/forms';
import {createComponentFactory} from '@ngneat/spectator/vitest';
import {IncompleteDateComponent} from './incomplete-date.component';
import {FormWrapperComponent} from '../form-wrapper/form-wrapper.component';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, IncompleteDateComponent, FormWrapperComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <form [formGroup]="form">
      <isy-form-wrapper label="Einreisedatum" fieldId="entry" [control]="form.controls.date" describedbyId="help">
        <isy-incomplete-date formControlName="date" [transferISO8601]="iso" [dateInPastConstraint]="true" />
      </isy-form-wrapper>
      <p id="help">Hilfetext</p>
    </form>
  `
})
class DateHostComponent {
  form = new FormGroup({date: new FormControl('', {nonNullable: true, validators: Validators.required})});
  iso = false;
}

@Component({
  standalone: true,
  imports: [FormsModule, IncompleteDateComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<isy-incomplete-date inputLabel="Geburtsdatum" [(ngModel)]="date" />`
})
class TemplateDateHostComponent {
  date = '';
}

describe('IncompleteDateComponent', () => {
  const createHost = createComponentFactory(DateHostComponent);

  it('renders labelled KERN date fields and links them to the wrapper', async () => {
    const spectator = createHost();
    await spectator.fixture.whenStable();
    spectator.detectChanges();

    const inputs = spectator.queryAll<HTMLInputElement>('isy-incomplete-date input');
    expect(inputs.map((input) => input.id)).toEqual(['entry', 'entry-month', 'entry-year']);
    expect(spectator.query('legend')).toHaveText('Einreisedatum');
    expect(inputs.every((input) => input.required)).toBe(true);
    expect(inputs.every((input) => input.getAttribute('aria-describedby')?.includes('help'))).toBe(true);
    expect(spectator.query('label[for="entry"]')).toBeTruthy();
  });

  it('does not render a hint or leave stale hint references', () => {
    const spectator = createComponentFactory(IncompleteDateComponent)();
    spectator.setInput('inputId', 'birth');

    expect(spectator.query('kern-input-hint, .kern-hint')).toBeNull();
    expect(spectator.query('fieldset')).not.toHaveAttribute('aria-describedby');
    expect(
      spectator.queryAll<HTMLInputElement>('input').every((input) => !input.hasAttribute('aria-describedby'))
    ).toBe(true);
  });

  it('retains partial values and reports them as invalid when leaving the group', async () => {
    const spectator = createHost();
    await spectator.fixture.whenStable();
    spectator.detectChanges();
    const day = spectator.query<HTMLInputElement>('#entry')!;
    day.value = '12';
    day.dispatchEvent(new Event('input', {bubbles: true}));
    day.dispatchEvent(new FocusEvent('focusout', {bubbles: true}));
    spectator.detectChanges();
    await spectator.fixture.whenStable();
    spectator.detectChanges();

    expect(day.value).toBe('12');
    expect(spectator.component.form.controls.date.value).toBe('12..');
    expect(spectator.component.form.controls.date.touched).toBe(true);
    expect(spectator.component.form.controls.date.errors?.INVALIDUNSPECIFIEDDATE).toBeTruthy();
    const inputs = spectator.queryAll<HTMLInputElement>('isy-incomplete-date input');
    expect(inputs.every((input) => input.getAttribute('aria-invalid') === 'true')).toBe(true);
    expect(inputs.every((input) => input.getAttribute('aria-describedby')?.includes('entry-error'))).toBe(true);
  });

  it('normalizes short values and preserves unknown dates', async () => {
    const spectator = createHost();
    await spectator.fixture.whenStable();
    spectator.detectChanges();
    const inputs = spectator.queryAll<HTMLInputElement>('isy-incomplete-date input');
    for (const [index, value] of ['x', '1', '2024'].entries()) {
      inputs[index].value = value;
      inputs[index].dispatchEvent(new Event('input', {bubbles: true}));
    }
    inputs[2].dispatchEvent(new FocusEvent('focusout', {bubbles: true}));
    spectator.detectChanges();
    expect(spectator.component.form.controls.date.value).toBe('xx.01.2024');
    expect(spectator.component.form.controls.date.valid).toBe(true);
  });

  it('does not mark the group touched when focus moves between its fields', async () => {
    const spectator = createHost();
    await spectator.fixture.whenStable();
    const inputs = spectator.queryAll<HTMLInputElement>('isy-incomplete-date input');
    inputs[0].dispatchEvent(new FocusEvent('focusout', {bubbles: true, relatedTarget: inputs[1]}));
    expect(spectator.component.form.controls.date.touched).toBe(false);
  });

  it('supports ISO values, clearing and disabled state', async () => {
    const spectator = createHost();
    spectator.component.iso = true;
    spectator.fixture.changeDetectorRef.detectChanges();
    await spectator.fixture.whenStable();
    const control = spectator.component.form.controls.date;
    control.setValue('2024-05-15');
    spectator.detectChanges();
    const inputs = spectator.queryAll<HTMLInputElement>('isy-incomplete-date input');
    expect(inputs.map((input) => input.value)).toEqual(['15', '05', '2024']);
    control.disable();
    spectator.detectChanges();
    expect(inputs.every((input) => input.disabled)).toBe(true);
    control.enable();
    control.reset();
    spectator.detectChanges();
    expect(inputs.map((input) => input.value)).toEqual(['', '', '']);
    expect(control.value).toBe('');
  });

  it('converts an initial German value to ISO when ISO transfer is enabled', async () => {
    const spectator = createHost({detectChanges: false});
    spectator.component.iso = true;
    spectator.component.form.controls.date.setValue('01.02.2024');
    spectator.detectChanges();
    await spectator.fixture.whenStable();
    expect(spectator.component.form.controls.date.value).toBe('2024-02-01');
  });

  it('keeps invalid characters visible after leaving the fields', async () => {
    const spectator = createHost();
    await spectator.fixture.whenStable();
    const inputs = spectator.queryAll<HTMLInputElement>('isy-incomplete-date input');
    for (const [index, value] of ['a', '1', '2024'].entries()) {
      inputs[index].value = value;
      inputs[index].dispatchEvent(new Event('input', {bubbles: true}));
    }
    inputs[2].dispatchEvent(new FocusEvent('focusout', {bubbles: true}));
    spectator.detectChanges();
    expect(spectator.component.form.controls.date.value).toBe('a.1.2024');
    expect(spectator.component.form.controls.date.invalid).toBe(true);
    expect(inputs[0].value).toBe('a');
  });

  it('supports template-driven forms and preserves an empty value', async () => {
    const spectator = createComponentFactory(TemplateDateHostComponent)();
    await spectator.fixture.whenStable();
    spectator.detectChanges();
    const inputs = spectator.queryAll<HTMLInputElement>('input');
    for (const [index, value] of ['1', '2', '2024'].entries()) {
      inputs[index].value = value;
      inputs[index].dispatchEvent(new Event('input', {bubbles: true}));
    }
    inputs[2].dispatchEvent(new FocusEvent('focusout', {bubbles: true}));
    spectator.detectChanges();
    expect(spectator.component.date).toBe('01.02.2024');

    for (const input of inputs) {
      input.value = '';
      input.dispatchEvent(new Event('input', {bubbles: true}));
    }
    spectator.detectChanges();
    expect(spectator.component.date).toBe('');
  });

  it('creates distinct IDs for standalone instances and emits native input events', () => {
    const createDate = createComponentFactory(IncompleteDateComponent);
    const first = createDate();
    const second = createDate();
    const firstInput = first.query<HTMLInputElement>('input')!;
    const secondInput = second.query<HTMLInputElement>('input')!;
    expect(firstInput.id).not.toBe(secondInput.id);
    const event = new Event('input', {bubbles: true});
    const emit = vi.spyOn(first.component.inputChange, 'emit');
    firstInput.value = '2';
    firstInput.dispatchEvent(event);
    expect(emit).toHaveBeenCalledWith(event);
  });

  it('uses the existing date validators for German and ISO values', () => {
    const spectator = createComponentFactory(IncompleteDateComponent)();
    expect(spectator.component.validate(new FormControl('31.02.2024'))?.INVALIDUNSPECIFIEDDATE).toBeTruthy();
    expect(spectator.component.validate(new FormControl('xx.05.2024'))).toBeNull();
    spectator.component.transferISO8601 = true;
    expect(spectator.component.validate(new FormControl('2024-02-31'))?.INVALIDUNSPECIFIEDISODATE).toBeTruthy();
    expect(spectator.component.validate(new FormControl('2024-05-xx'))).toBeNull();
  });
});
