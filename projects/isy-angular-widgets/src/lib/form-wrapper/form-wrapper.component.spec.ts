import {Component, Directive, ElementRef, inject, ChangeDetectionStrategy} from '@angular/core';
import {createComponentFactory, createHostFactory, Spectator, SpectatorHost} from '@ngneat/spectator/vitest';
import {SimpleChange} from '@angular/core';
import {FormControl, ReactiveFormsModule, Validators} from '@angular/forms';
import {FormWrapperComponent} from './form-wrapper.component';
import {FormWrapperFieldDirective} from './form-wrapper-field.directive';
import {FORM_WRAPPER_FIELD_ADAPTER, FormWrapperFieldAdapter} from './form-wrapper-field-adapter';
import {WidgetsConfigService} from '../i18n/widgets-config.service';
import {it} from 'vitest';

@Component({
  standalone: true,
  selector: 'fake-custom-field',
  changeDetection: ChangeDetectionStrategy.Eager,
  template: ''
})
class FakeCustomFieldComponent {}

@Directive({
  standalone: true,
  selector: 'fake-custom-field[isyFormWrapperField]',
  providers: [
    {
      provide: FORM_WRAPPER_FIELD_ADAPTER,
      useExisting: FakeCustomFieldAdapterDirective
    }
  ]
})
class FakeCustomFieldAdapterDirective implements FormWrapperFieldAdapter {
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  setFieldId(id: string): void {
    this.elementRef.nativeElement.setAttribute('id', id);
  }

  setAriaDescribedBy(value: string | null): void {
    this.setOrRemoveAttribute('aria-describedby', value);
  }

  setAriaInvalid(value: 'true' | null): void {
    this.setOrRemoveAttribute('aria-invalid', value);
  }

  setAriaErrorMessage(value: string | null): void {
    this.setOrRemoveAttribute('aria-errormessage', value);
  }

  private setOrRemoveAttribute(name: string, value: string | null): void {
    if (value) {
      this.elementRef.nativeElement.setAttribute(name, value);
    } else {
      this.elementRef.nativeElement.removeAttribute(name);
    }
  }
}

describe('FormWrapperComponent', () => {
  let spectator: Spectator<FormWrapperComponent>;

  const createComponent = createComponentFactory({
    component: FormWrapperComponent,
    imports: [ReactiveFormsModule, FormWrapperFieldDirective]
  });

  const createRequiredProps = (): {
    label: string;
    fieldId: string;
    control: FormControl;
    validationMessages: {required: string};
  } => ({
    label: 'Required Label',
    fieldId: 'requiredField',
    control: new FormControl('', Validators.required),
    validationMessages: {required: 'Field is required'}
  });

  const createOptionalProps = (): {
    label: string;
    fieldId: string;
    control: FormControl;
    validationMessages: Record<string, never>;
  } => ({
    label: 'Optional Label',
    fieldId: 'optionalField',
    control: new FormControl(''),
    validationMessages: {}
  });

  describe('label content projection', () => {
    const createHost = createHostFactory({
      component: FormWrapperComponent,
      imports: [ReactiveFormsModule, FormWrapperFieldDirective]
    });

    for (const ifta of [false, true]) {
      it(`should preserve accessible labeling and validation with label content (ifta=${ifta})`, async () => {
        const control = new FormControl('', Validators.required);
        const host = createHost(
          `<isy-form-wrapper label="Email" labelId="email-label" fieldId="email"
            [control]="control" [ifta]="ifta" [validationMessages]="{required: 'Email is required'}">
            <span isyFormWrapperLabel>Additional information</span>
            <button isyFormWrapperLabel type="button" aria-label="Help for email">Help</button>
            <input isyFormWrapperField [formControl]="control" />
          </isy-form-wrapper>`,
          {hostProps: {control, ifta}}
        );
        await host.fixture.whenStable();
        host.detectChanges();

        const label = host.query<HTMLLabelElement>('label')!;
        const additionalText = host.query<HTMLElement>('.label-content span')!;
        const button = host.query<HTMLButtonElement>('button')!;
        const field = host.query<HTMLInputElement>('input')!;
        expect(host.query('.label-region button')).toBe(button);
        expect(host.query('[data-form-wrapper-field-container] button')).toBeNull();
        expect(host.query('[data-form-wrapper-field-container] input')).toBe(field);
        expect(label.id).toBe('email-label');
        expect(label.htmlFor).toBe(field.id);
        expect(field.labels?.item(0)).toBe(label);
        expect(label.textContent).toContain('Email');
        expect(label.textContent).not.toContain('Help');
        if (ifta) {
          expect(getComputedStyle(additionalText).fontSize).toBe(getComputedStyle(label).fontSize);
        }
        expect(label.querySelector('[aria-hidden="true"]')?.textContent).toBe('*');
        expect(label.querySelector('.visually-hidden')?.textContent).toBe('Pflichtfeld');
        expect(button.tabIndex).toBe(0);
        expect(getComputedStyle(button).pointerEvents).not.toBe('none');
        const valueTop = field.getBoundingClientRect().top + parseFloat(getComputedStyle(field).paddingTop);
        expect(valueTop).toBeGreaterThanOrEqual(button.getBoundingClientRect().bottom);
        button.focus();
        expect(document.activeElement).toBe(button);

        control.markAsTouched();
        host.detectChanges();
        expect(host.query('#email-error')).toHaveText('Email is required');
        expect(field).toHaveAttribute('aria-describedby', 'email-error');
        expect(field).toHaveAttribute('aria-invalid', 'true');
        expect(field).toHaveAttribute('aria-errormessage', 'email-error');

        control.setValue('test@example.org');
        host.detectChanges();
        expect(host.query('#email-error')).toBeNull();
        expect(field.hasAttribute('aria-invalid')).toBe(false);
      });
    }
  });

  describe('basic component behavior', () => {
    it('should create required component', () => {
      spectator = createComponent({props: createRequiredProps()});
      expect(spectator.component).toBeTruthy();
    });

    it('should create optional component', () => {
      spectator = createComponent({props: createOptionalProps()});
      expect(spectator.component).toBeTruthy();
    });

    it('should throw an error if control is not provided', () => {
      expect(() =>
        createComponent({
          props: {
            ...createOptionalProps(),
            control: undefined as unknown as FormControl
          }
        })
      ).toThrowError('control input is required and must be an instance of FormControl');
    });

    it('should display the label text', () => {
      spectator = createComponent({
        props: {
          ...createRequiredProps(),
          label: 'Test Label'
        }
      });

      const labelElement = spectator.query('label');
      expect(labelElement).toBeTruthy();
      expect(labelElement?.textContent).toContain('Test Label');
    });

    it('should use generated label id by default', () => {
      spectator = createComponent({props: createRequiredProps()});

      expect(spectator.component.computedLabelId).toBe('requiredField-label');

      const label = spectator.query('label');
      expect(label).toHaveAttribute('id', 'requiredField-label');
    });

    it('should use custom labelId when provided', () => {
      spectator = createComponent({
        props: {
          ...createRequiredProps(),
          labelId: 'custom-label-id'
        }
      });

      expect(spectator.component.computedLabelId).toBe('custom-label-id');

      const label = spectator.query('label');
      expect(label).toHaveAttribute('id', 'custom-label-id');
    });

    it('should generate error id from fieldId', () => {
      spectator = createComponent({props: createRequiredProps()});
      expect(spectator.component.errorId).toBe('requiredField-error');
    });
  });

  describe('required indicator', () => {
    it('should not include "*" if field is optional', () => {
      spectator = createComponent({props: createOptionalProps()});

      const label = spectator.query('label[for="optionalField"]') as HTMLElement;

      expect(label.textContent).toContain('Optional Label');
      expect(label.querySelector('span[aria-hidden="true"]')).toBeNull();
      expect(label.textContent).not.toContain('*');
    });

    it('should include an asterisk and visually hidden required text if field is required', async () => {
      spectator = createComponent({props: createRequiredProps()});

      spectator.detectChanges();
      await spectator.fixture.whenStable();
      spectator.detectChanges();

      const label = spectator.query('label[for="requiredField"]') as HTMLElement;

      expect(label.textContent).toContain('Required Label');
      expect(label.querySelector('span[aria-hidden="true"]')?.textContent?.trim()).toBe('*');
      expect(label.querySelector('.visually-hidden')?.textContent?.trim()).toBe('Pflichtfeld');
    });

    it('should update the visually hidden required text when translations change', async () => {
      spectator = createComponent({props: createRequiredProps()});

      spectator.detectChanges();
      await spectator.fixture.whenStable();
      spectator.detectChanges();

      expect(spectator.query('.visually-hidden')?.textContent?.trim()).toBe('Pflichtfeld');

      spectator.component.configService.setTranslation({
        formWrapper: {
          required: 'Required field'
        }
      });

      spectator.detectChanges();
      await spectator.fixture.whenStable();
      spectator.detectChanges();

      expect(spectator.query('.visually-hidden')?.textContent?.trim()).toBe('Required field');

      spectator.component.configService.setTranslation({
        formWrapper: {
          required: 'Pflichtfeld'
        }
      });
    });

    it('should still include required marker even if validationMessages change dynamically', async () => {
      spectator = createComponent({props: createRequiredProps()});

      spectator.detectChanges();
      await spectator.fixture.whenStable();
      spectator.detectChanges();

      let label = spectator.query('label[for="requiredField"]') as HTMLElement;
      expect(label.querySelector('span[aria-hidden="true"]')?.textContent?.trim()).toBe('*');

      spectator.setInput('validationMessages', {required: 'true'});
      spectator.detectChanges();
      await spectator.fixture.whenStable();
      spectator.detectChanges();

      label = spectator.query('label[for="requiredField"]') as HTMLElement;
      expect(label.querySelector('span[aria-hidden="true"]')?.textContent?.trim()).toBe('*');

      spectator.setInput('validationMessages', {});
      spectator.detectChanges();
      await spectator.fixture.whenStable();
      spectator.detectChanges();

      label = spectator.query('label[for="requiredField"]') as HTMLElement;
      expect(label.querySelector('span[aria-hidden="true"]')?.textContent?.trim()).toBe('*');
    });

    it('should return true for required when Validators.required is present', () => {
      spectator = createComponent({props: createRequiredProps()});
      expect(spectator.component.required).toBe(true);
    });

    it('should return false for required when Validators.required is not present', () => {
      spectator = createComponent({props: createOptionalProps()});
      expect(spectator.component.required).toBe(false);
    });

    it('should return true for required when Validators.requiredTrue is present', () => {
      spectator = createComponent({
        props: {
          ...createOptionalProps(),
          control: new FormControl(false, Validators.requiredTrue)
        }
      });

      expect(spectator.component.required).toBe(true);
    });
  });

  describe('error message behavior', () => {
    it('renders the KERN error state and removes it when the control becomes valid', () => {
      spectator = createComponent({props: createRequiredProps()});
      spectator.component.control.markAsTouched();
      spectator.detectChanges();

      expect(spectator.query('.kern-form-input--error')).toExist();
      expect(spectator.query('#requiredField-error')).toHaveAttribute('role', 'alert');
      expect(spectator.query('kern-input-error')).toExist();
      expect(spectator.query('#requiredField-error.kern-error .kern-icon--danger')).toHaveAttribute(
        'aria-hidden',
        'true'
      );
      expect(spectator.query('#requiredField-error .kern-body')).toHaveText('Field is required');
      expect(spectator.query('p-message')).not.toExist();

      spectator.component.control.setValue('valid');
      spectator.detectChanges();
      expect(spectator.query('.kern-form-input--error')).not.toExist();
      expect(spectator.query('#requiredField-error')).not.toExist();
    });

    it('updates the kit error ID and message when the wrapper inputs change', () => {
      spectator = createComponent({props: createRequiredProps()});
      spectator.component.control.markAsTouched();
      spectator.detectChanges();

      spectator.setInput({fieldId: 'updatedField', validationMessages: {required: 'Updated message'}});
      expect(spectator.query('#requiredField-error')).not.toExist();
      expect(spectator.query('#updatedField-error')).toHaveText('Updated message');
      expect(spectator.query('#updatedField-error')).toHaveAttribute('role', 'alert');
      expect(spectator.query('label')).toHaveAttribute('for', 'updatedField');
      expect(spectator.query('label')).toHaveClass('kern-label');
    });

    it('should display the correct error message for validation failure', () => {
      spectator = createComponent({props: createRequiredProps()});

      const control = spectator.component.control;
      control.markAsTouched();
      control.updateValueAndValidity();
      spectator.detectChanges();

      const errorContainer = spectator.query('#requiredField-error');
      expect(errorContainer).toExist();
      expect(errorContainer).toHaveText('Field is required');
    });

    it('should not render error container when there are no validation errors', () => {
      spectator = createComponent({props: createRequiredProps()});

      const control = spectator.component.control;
      control.setValue('some valid value');
      control.markAsTouched();
      control.updateValueAndValidity();
      spectator.detectChanges();

      expect(spectator.query('#requiredField-error')).toBeNull();
    });

    it('should show error if errorMessage exists, control is invalid and touched', () => {
      spectator = createComponent({props: createRequiredProps()});

      const control = spectator.component.control;
      control.markAsTouched();
      control.updateValueAndValidity();
      spectator.detectChanges();

      expect(spectator.component.showError).toBe(true);
    });

    it('should show error if errorMessage exists, control is invalid and dirty', () => {
      spectator = createComponent({props: createRequiredProps()});

      const control = spectator.component.control;
      control.markAsDirty();
      control.updateValueAndValidity();
      spectator.detectChanges();

      expect(spectator.component.showError).toBe(true);
    });

    it('should not show error when control is invalid but neither touched nor dirty', () => {
      spectator = createComponent({props: createRequiredProps()});

      const control = spectator.component.control;
      control.markAsPristine();
      control.markAsUntouched();
      control.setErrors({required: true});
      control.updateValueAndValidity();
      spectator.detectChanges();

      expect(control.touched).toBe(false);
      expect(control.dirty).toBe(false);
      expect(control.invalid).toBe(true);
      expect(spectator.component.showError).toBe(false);
      expect(spectator.query('#requiredField-error')).toBeNull();
    });

    it('should return null when control has no errors', () => {
      spectator = createComponent({
        props: {
          ...createRequiredProps(),
          control: new FormControl('valid value', Validators.required)
        }
      });

      expect(spectator.component.errorMessage).toBeNull();
    });

    it('should return fallback error message when control errors exist but no validation messages are defined', () => {
      spectator = createComponent({
        props: {
          ...createRequiredProps(),
          control: new FormControl('', Validators.required),
          validationMessages: {}
        }
      });

      expect(spectator.component.errorMessage).toBe('Ungültige Eingabe');
    });

    it('should use translated invalid message from WidgetsConfigService', () => {
      spectator = createComponent({
        props: {
          ...createRequiredProps(),
          control: new FormControl('', Validators.required),
          validationMessages: {}
        }
      });

      expect(spectator.component.errorMessage).toBe('Ungültige Eingabe');

      const configService = spectator.inject(WidgetsConfigService);
      configService.setTranslation({
        formWrapper: {
          invalid: 'Custom invalid message'
        }
      });
      spectator.detectChanges();

      expect(spectator.component.errorMessage).toBe('Custom invalid message');
    });

    it('should return the correct error message when multiple validators fail', () => {
      spectator = createComponent({
        props: {
          ...createRequiredProps(),
          control: new FormControl('', [Validators.required, Validators.minLength(5)]),
          validationMessages: {
            required: 'Field is required',
            minlength: 'Minimum length is 5'
          }
        }
      });

      expect(spectator.component.errorMessage).toBe('Field is required');
    });

    it('should prioritize validation messages in the order they are defined', () => {
      spectator = createComponent({
        props: {
          ...createRequiredProps(),
          control: new FormControl('abc', [Validators.minLength(5), Validators.pattern(/^\d+$/)]),
          validationMessages: {
            pattern: 'Only digits allowed',
            minlength: 'Minimum length is 5'
          }
        }
      });

      expect(spectator.component.errorMessage).toBe('Only digits allowed');
    });

    it('should return first available configured error message when multiple validators fail', () => {
      spectator = createComponent({
        props: {
          ...createRequiredProps(),
          control: new FormControl('', [Validators.required, Validators.minLength(5)]),
          validationMessages: {
            required: 'Field is required'
          }
        }
      });

      expect(spectator.component.errorMessage).toBe('Field is required');
    });
  });

  describe('label css classes', () => {
    it('should set the ifta input correctly', () => {
      spectator = createComponent({props: createRequiredProps()});

      spectator.setInput('ifta', true);
      spectator.detectChanges();

      expect(spectator.component.ifta).toBe(true);
    });

    it('should default the ifta input to false', () => {
      spectator = createComponent({props: createRequiredProps()});
      expect(spectator.component.ifta).toBe(false);
    });

    it.each<[string, string, boolean, string]>([
      ['when control has value and ifta is true', 'test value', true, 'label-filled'],
      ['when control has no value', '', true, ''],
      ['when ifta is false', 'test value', false, '']
    ])('should return correct labelFilledClass $0', (_description, value, ifta, expected) => {
      spectator = createComponent({props: createRequiredProps()});

      spectator.component.control.setValue(value);
      spectator.component.ifta = ifta;

      expect(spectator.component.labelFilledClass).toBe(expected);
    });

    it.each<[boolean, string]>([
      [true, 'ifta'],
      [false, 'static-label']
    ])('should return correct labelOptionClass when ifta is %s', (ifta, expected) => {
      spectator = createComponent({props: createRequiredProps()});

      spectator.component.ifta = ifta;

      expect(spectator.component.labelOptionClass).toBe(expected);
    });
  });
});

describe('FormWrapperComponent multiple fields', () => {
  const createHost = createHostFactory({
    component: FormWrapperComponent,
    imports: [ReactiveFormsModule, FormWrapperFieldDirective]
  });

  it('keeps label, hint and error associations independent and follows required validators', async () => {
    const first = new FormControl('', Validators.required);
    const second = new FormControl('');
    const host = createHost(
      `<isy-form-wrapper label="First" fieldId="first" describedbyId="first-hint" [control]="first"
          [validationMessages]="{required: 'First is required'}">
        <span isyFormWrapperLabel>Extra</span>
        <input isyFormWrapperField [formControl]="first">
        <span id="first-hint">Help</span>
      </isy-form-wrapper>
      <isy-form-wrapper label="Second" fieldId="second" [control]="second">
        <input isyFormWrapperField [formControl]="second">
      </isy-form-wrapper>`,
      {hostProps: {first, second}}
    );
    await host.fixture.whenStable();
    host.detectChanges();

    const root: HTMLElement = host.fixture.nativeElement;
    const fields = root.querySelectorAll<HTMLInputElement>('input');
    const labels = root.querySelectorAll<HTMLLabelElement>('label');
    expect(fields[0].labels?.item(0)).toBe(labels[0]);
    expect(fields[1].labels?.item(0)).toBe(labels[1]);
    expect(labels[0].textContent).not.toContain('Extra');
    expect(fields[0]).toHaveAttribute('aria-describedby', 'first-hint');
    expect(fields[0]).toHaveAttribute('aria-required', 'true');
    expect(fields[1]).not.toHaveAttribute('aria-required');
    expect(labels[0].querySelector('[aria-hidden="true"]')).toHaveText('*');
    expect(labels[1].querySelector('[aria-hidden="true"]')).toBeNull();

    first.markAsTouched();
    second.addValidators(Validators.required);
    second.updateValueAndValidity();
    second.markAsTouched();
    host.detectChanges();
    await host.fixture.whenStable();
    host.detectChanges();

    expect(fields[0]).toHaveAttribute('aria-describedby', 'first-hint first-error');
    expect(fields[1]).toHaveAttribute('aria-describedby', 'second-error');
    expect(fields[1]).toHaveAttribute('aria-required', 'true');
    expect(labels[1].querySelector('[aria-hidden="true"]')).toHaveText('*');
    const ids = Array.from(root.querySelectorAll<HTMLElement>('[id]'), (element) => element.id);
    expect(new Set(ids).size).toBe(ids.length);

    second.removeValidators(Validators.required);
    second.updateValueAndValidity();
    host.detectChanges();
    expect(labels[1].querySelector('[aria-hidden="true"]')).toBeNull();
    expect(fields[1]).not.toHaveAttribute('aria-describedby');
    expect(fields[1]).not.toHaveAttribute('aria-required');
  });
});

describe('FormWrapperComponent A11y integration - directive path', () => {
  let spectator: SpectatorHost<FormWrapperComponent>;
  let control: FormControl;

  const createHost = createHostFactory({
    component: FormWrapperComponent,
    imports: [ReactiveFormsModule, FormWrapperFieldDirective]
  });

  beforeEach(async () => {
    control = new FormControl('', Validators.required);

    spectator = createHost(
      `
        <isy-form-wrapper
          [label]="label"
          [fieldId]="fieldId"
          [control]="control"
          [validationMessages]="validationMessages"
          [describedbyId]="describedbyId"
          [labelId]="labelId"
          [ifta]="ifta"
        >
          <input isyFormWrapperField type="text" />
        </isy-form-wrapper>
      `,
      {
        hostProps: {
          label: 'Test Label',
          fieldId: 'testField',
          control,
          validationMessages: {required: 'Pflichtfeld'},
          describedbyId: undefined,
          labelId: undefined,
          ifta: false
        }
      }
    );

    spectator.detectChanges();
    await spectator.fixture.whenStable();
    spectator.detectChanges();
  });

  it('should set the projected field id to fieldId', () => {
    const input = spectator.query('input');
    expect(input).toHaveAttribute('id', 'testField');
  });

  it('should set the label for attribute to fieldId', () => {
    const label = spectator.query('label');
    expect(label).toHaveAttribute('for', 'testField');
  });

  it('should not set aria-describedby initially when no describedbyId and no error is shown', () => {
    const input = spectator.query('input');
    expect(input).not.toHaveAttribute('aria-describedby');
  });

  it('should set aria-describedby to describedbyId when provided', async () => {
    spectator.component.describedbyId = 'hint-id';
    spectator.component.ngOnChanges({
      describedbyId: new SimpleChange(undefined, 'hint-id', false)
    });
    spectator.fixture.detectChanges(false);
    await spectator.fixture.whenStable();
    spectator.fixture.detectChanges(false);

    const input = spectator.query('input');
    expect(input).toHaveAttribute('aria-describedby', 'hint-id');
  });

  it('should render the error container when error is shown after touched state change', async () => {
    control.markAsTouched();
    spectator.detectChanges();
    await spectator.fixture.whenStable();
    spectator.detectChanges();

    const errorContainer = spectator.query('#testField-error');
    expect(errorContainer).toExist();
    expect(errorContainer).toHaveText('Pflichtfeld');
  });

  it('should set aria-invalid and aria-errormessage when error is shown', async () => {
    control.markAsTouched();
    spectator.detectChanges();
    await spectator.fixture.whenStable();
    spectator.detectChanges();

    const input = spectator.query('input');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-errormessage', 'testField-error');
  });

  it('should set aria-describedby to errorId when error is shown and describedbyId is not set', async () => {
    control.markAsTouched();
    spectator.detectChanges();
    await spectator.fixture.whenStable();
    spectator.detectChanges();

    const input = spectator.query('input');
    expect(input).toHaveAttribute('aria-describedby', 'testField-error');
  });

  it('should include both describedbyId and errorId in aria-describedby when both exist', async () => {
    spectator.component.describedbyId = 'hint-id';
    spectator.component.ngOnChanges({
      describedbyId: new SimpleChange(undefined, 'hint-id', false)
    });
    control.markAsTouched();
    spectator.fixture.detectChanges(false);
    await spectator.fixture.whenStable();
    spectator.fixture.detectChanges(false);

    const input = spectator.query('input');
    expect(input).toHaveAttribute('aria-describedby', 'hint-id testField-error');
  });

  it('should remove aria-invalid and aria-errormessage when error is no longer shown', async () => {
    control.markAsTouched();
    spectator.detectChanges();
    await spectator.fixture.whenStable();
    spectator.detectChanges();

    let input = spectator.query('input');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-errormessage', 'testField-error');

    control.setValue('valid value');
    spectator.detectChanges();
    await spectator.fixture.whenStable();
    spectator.detectChanges();

    input = spectator.query('input');
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(input).not.toHaveAttribute('aria-errormessage');
  });

  it('should keep describedbyId after error disappears', async () => {
    spectator.component.describedbyId = 'hint-id';
    spectator.component.ngOnChanges({
      describedbyId: new SimpleChange(undefined, 'hint-id', false)
    });
    spectator.fixture.detectChanges(false);
    await spectator.fixture.whenStable();
    spectator.fixture.detectChanges(false);

    control.markAsTouched();
    spectator.detectChanges();
    await spectator.fixture.whenStable();
    spectator.detectChanges();

    let input = spectator.query('input');
    expect(input).toHaveAttribute('aria-describedby', 'hint-id testField-error');

    control.setValue('valid value');
    spectator.detectChanges();
    await spectator.fixture.whenStable();
    spectator.detectChanges();

    input = spectator.query('input');
    expect(input).toHaveAttribute('aria-describedby', 'hint-id');
  });

  it('should remove aria-describedby when neither describedbyId nor error exists', async () => {
    spectator.component.describedbyId = 'hint-id';
    spectator.component.ngOnChanges({
      describedbyId: new SimpleChange(undefined, 'hint-id', false)
    });
    spectator.fixture.detectChanges(false);
    await spectator.fixture.whenStable();
    spectator.fixture.detectChanges(false);

    let input = spectator.query('input');
    expect(input).toHaveAttribute('aria-describedby', 'hint-id');

    spectator.component.describedbyId = undefined;
    spectator.component.ngOnChanges({
      describedbyId: new SimpleChange('hint-id', undefined, false)
    });
    spectator.fixture.detectChanges(false);
    await spectator.fixture.whenStable();
    spectator.fixture.detectChanges(false);

    input = spectator.query('input');
    expect(input).not.toHaveAttribute('aria-describedby');
  });

  it('should not show error for invalid control when it is untouched and not dirty', async () => {
    control.markAsPristine();
    control.markAsUntouched();
    control.setErrors({required: true});
    spectator.detectChanges();
    await spectator.fixture.whenStable();
    spectator.detectChanges();

    const input = spectator.query('input');
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(input).not.toHaveAttribute('aria-errormessage');
    expect(input).not.toHaveAttribute('aria-describedby', 'testField-error');
    expect(spectator.query('#testField-error')).toBeNull();
  });

  it('should also show error when control is dirty', async () => {
    control.markAsDirty();
    spectator.detectChanges();
    await spectator.fixture.whenStable();
    spectator.detectChanges();

    const input = spectator.query('input');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-errormessage', 'testField-error');
    expect(input).toHaveAttribute('aria-describedby', 'testField-error');
    expect(spectator.query('#testField-error')).toExist();
  });
});

describe('FormWrapperComponent A11y integration - fallback path', () => {
  let spectator: SpectatorHost<FormWrapperComponent>;
  let control: FormControl;

  const createHost = createHostFactory({
    component: FormWrapperComponent,
    imports: [ReactiveFormsModule, FormWrapperFieldDirective]
  });

  beforeEach(async () => {
    control = new FormControl('', Validators.required);

    spectator = createHost(
      `
        <isy-form-wrapper
          [label]="label"
          [fieldId]="fieldId"
          [control]="control"
          [validationMessages]="validationMessages"
          [describedbyId]="describedbyId"
        >
          <input type="text" />
        </isy-form-wrapper>
      `,
      {
        hostProps: {
          label: 'Test Label',
          fieldId: 'fallbackField',
          control,
          validationMessages: {required: 'Pflichtfeld'},
          describedbyId: undefined
        }
      }
    );

    spectator.detectChanges();
    await spectator.fixture.whenStable();
    spectator.detectChanges();
  });

  it('should set the projected field id via fallback lookup', () => {
    const input = spectator.query('input');
    expect(input).toHaveAttribute('id', 'fallbackField');
    expect(input).toHaveAttribute('aria-required', 'true');
  });

  it('should set aria-describedby via fallback lookup when describedbyId is provided', async () => {
    spectator.component.describedbyId = 'hint-id';
    spectator.component.ngOnChanges({
      describedbyId: new SimpleChange(undefined, 'hint-id', false)
    });
    spectator.fixture.detectChanges(false);
    await spectator.fixture.whenStable();
    spectator.fixture.detectChanges(false);

    const input = spectator.query('input');
    expect(input).toHaveAttribute('aria-describedby', 'hint-id');
  });

  it('should set fallback error attributes when error is shown', async () => {
    control.markAsTouched();
    spectator.detectChanges();
    await spectator.fixture.whenStable();
    spectator.detectChanges();

    const input = spectator.query('input');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-errormessage', 'fallbackField-error');
    expect(input).toHaveAttribute('aria-describedby', 'fallbackField-error');
    expect(spectator.query('#fallbackField-error')).toExist();
  });

  it('should remove fallback error attributes again when control becomes valid', async () => {
    control.markAsTouched();
    spectator.detectChanges();
    await spectator.fixture.whenStable();
    spectator.detectChanges();

    control.setValue('valid');
    spectator.detectChanges();
    await spectator.fixture.whenStable();
    spectator.detectChanges();

    const input = spectator.query('input');
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(input).not.toHaveAttribute('aria-errormessage');
    expect(input).not.toHaveAttribute('aria-describedby');
    expect(spectator.query('#fallbackField-error')).toBeNull();
  });
});

describe('FormWrapperComponent control switching', () => {
  let spectator: SpectatorHost<FormWrapperComponent>;
  let firstControl: FormControl;
  let secondControl: FormControl;

  const createHost = createHostFactory({
    component: FormWrapperComponent,
    imports: [ReactiveFormsModule, FormWrapperFieldDirective]
  });

  beforeEach(async () => {
    firstControl = new FormControl('', Validators.required);
    secondControl = new FormControl('already valid', Validators.required);

    spectator = createHost(
      `
        <isy-form-wrapper
          [label]="label"
          [fieldId]="fieldId"
          [control]="control"
          [validationMessages]="validationMessages"
        >
          <input isyFormWrapperField type="text" />
        </isy-form-wrapper>
      `,
      {
        hostProps: {
          label: 'Test Label',
          fieldId: 'switchField',
          control: firstControl,
          validationMessages: {required: 'Pflichtfeld'}
        }
      }
    );

    spectator.detectChanges();
    await spectator.fixture.whenStable();
    spectator.detectChanges();
  });

  it('should react to a new control instance', async () => {
    firstControl.markAsTouched();
    spectator.detectChanges();
    await spectator.fixture.whenStable();
    spectator.detectChanges();

    expect(spectator.query('#switchField-error')).toExist();

    spectator.component.control = secondControl;
    spectator.fixture.detectChanges(false);
    await spectator.fixture.whenStable();
    spectator.fixture.detectChanges(false);

    expect(spectator.query('#switchField-error')).toBeNull();

    const input = spectator.query('input');
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(input).not.toHaveAttribute('aria-errormessage');
  });

  it('should stop reacting to the previous control after switch', async () => {
    spectator.component.control = secondControl;
    spectator.fixture.detectChanges(false);
    await spectator.fixture.whenStable();
    spectator.fixture.detectChanges(false);

    firstControl.markAsTouched();
    firstControl.updateValueAndValidity();
    spectator.detectChanges();
    await spectator.fixture.whenStable();
    spectator.detectChanges();

    expect(spectator.query('#switchField-error')).toBeNull();

    secondControl.setValue('');
    secondControl.markAsTouched();
    secondControl.updateValueAndValidity();
    spectator.detectChanges();
    await spectator.fixture.whenStable();
    spectator.detectChanges();

    expect(spectator.query('#switchField-error')).toExist();
  });
});

describe('FormWrapperComponent custom adapter integration', () => {
  let spectator: SpectatorHost<FormWrapperComponent>;
  let control: FormControl;

  const createHost = createHostFactory({
    component: FormWrapperComponent,
    imports: [ReactiveFormsModule, FakeCustomFieldComponent, FakeCustomFieldAdapterDirective]
  });

  beforeEach(async () => {
    control = new FormControl('', Validators.required);

    spectator = createHost(
      `
        <isy-form-wrapper
          [label]="label"
          [fieldId]="fieldId"
          [control]="control"
          [validationMessages]="validationMessages"
          [describedbyId]="describedbyId"
        >
          <fake-custom-field isyFormWrapperField></fake-custom-field>
        </isy-form-wrapper>
      `,
      {
        hostProps: {
          label: 'Custom Label',
          fieldId: 'customField',
          control,
          validationMessages: {required: 'Pflichtfeld'},
          describedbyId: 'hint-id'
        }
      }
    );

    spectator.detectChanges();
    await spectator.fixture.whenStable();
    spectator.detectChanges();
  });

  it('should synchronize attributes through a custom field adapter', () => {
    const customField = spectator.query('fake-custom-field');

    expect(customField).toHaveAttribute('id', 'customField');
    expect(customField).toHaveAttribute('aria-describedby', 'hint-id');
    expect(customField).not.toHaveAttribute('aria-invalid');
    expect(customField).not.toHaveAttribute('aria-errormessage');
  });

  it('should update custom adapter attributes when error state changes', async () => {
    control.markAsTouched();
    spectator.detectChanges();
    await spectator.fixture.whenStable();
    spectator.detectChanges();

    const customField = spectator.query('fake-custom-field');

    expect(customField).toHaveAttribute('id', 'customField');
    expect(customField).toHaveAttribute('aria-invalid', 'true');
    expect(customField).toHaveAttribute('aria-errormessage', 'customField-error');
    expect(customField).toHaveAttribute('aria-describedby', 'hint-id customField-error');
    expect(spectator.query('#customField-error')).toExist();
  });
});
