import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  EventEmitter,
  forwardRef,
  inject,
  Injector,
  Input,
  Output,
  booleanAttribute
} from '@angular/core';
import {
  AbstractControl,
  ControlValueAccessor,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  NgControl,
  ValidationErrors,
  Validator,
  Validators
} from '@angular/forms';
import {KernLabel} from '@kern-ux-annex/kern-angular-kit';
import {FORM_WRAPPER_FIELD_ADAPTER, FormWrapperFieldAdapter} from '../form-wrapper/form-wrapper-field-adapter';
import {WidgetsConfigService} from '../i18n/widgets-config.service';
import {Validation} from '../validation/validation';
import {INPUT_MASK_REGEX_ISO_DATE} from '../validation/data/date-formats';
import {IncompleteDateService} from './incomplete-date.service';

let nextDateId = 0;
const DAY_MONTH_WIDTH = 2;
const YEAR_WIDTH = 4;

/** Eingabe vollständiger und unvollständiger Datumsangaben. */
@Component({
  standalone: true,
  selector: 'isy-incomplete-date',
  templateUrl: './incomplete-date.component.html',
  styleUrls: ['./incomplete-date.component.scss'],
  imports: [KernLabel],
  providers: [
    {provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => IncompleteDateComponent), multi: true},
    {provide: NG_VALIDATORS, useExisting: forwardRef(() => IncompleteDateComponent), multi: true},
    {provide: FORM_WRAPPER_FIELD_ADAPTER, useExisting: forwardRef(() => IncompleteDateComponent)}
  ],
  changeDetection: ChangeDetectionStrategy.Eager
})
export class IncompleteDateComponent
  implements ControlValueAccessor, Validator, FormWrapperFieldAdapter, AfterViewInit
{
  @Input({transform: booleanAttribute}) disabled = false;
  @Input({transform: booleanAttribute}) readonly = false;
  @Input() inputLabel = '';
  @Input() dateInPastConstraint = false;
  @Input() inputId?: string;
  @Input() transferISO8601 = false;
  @Input() allowZeroFormat = false;
  @Input({transform: booleanAttribute}) required = false;
  @Output() inputChange = new EventEmitter<Event>();

  inputValue = '';
  transferValue?: string;
  day = '';
  month = '';
  year = '';

  protected readonly configService = inject(WidgetsConfigService);
  protected readonly parts = [
    {key: 'day', width: DAY_MONTH_WIDTH},
    {key: 'month', width: DAY_MONTH_WIDTH},
    {key: 'year', width: YEAR_WIDTH}
  ] as const;
  protected wrapperLabel = '';
  protected wrapperFieldId = '';
  protected wrapperDescribedBy: string | null = null;
  protected wrapperInvalid: 'true' | null = null;
  protected wrapperErrorMessage: string | null = null;
  protected wrapperRequired = false;
  private readonly generatedId = `isy-incomplete-date-${nextDateId++}`;
  private readonly injector = inject(Injector);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly incompleteDateService = inject(IncompleteDateService);

  private get ngControl(): NgControl | null {
    return this.injector.get(NgControl, null, {self: true});
  }

  protected get fieldId(): string {
    return this.wrapperFieldId || (this.inputId ?? this.generatedId);
  }

  get isInvalid(): boolean {
    return !!this.ngControl?.invalid && (!!this.ngControl?.touched || !!this.ngControl?.dirty);
  }

  get isRequired(): boolean {
    return this.required || this.wrapperRequired || !!this.ngControl?.control?.hasValidator(Validators.required);
  }

  ngAfterViewInit(): void {
    if (this.transferISO8601 && this.inputValue) {
      this.updateModel();
    }
  }

  validate(control: AbstractControl): ValidationErrors | null {
    return this.transferISO8601
      ? Validation.validUnspecifiedISODate(control, this.allowZeroFormat)
      : Validation.validUnspecifiedDate(control, this.allowZeroFormat);
  }

  writeValue(value: string | null): void {
    let display = value ?? '';
    if (INPUT_MASK_REGEX_ISO_DATE.test(display) || (this.transferISO8601 && display.includes('-'))) {
      const [year, month, day] = display.split('-');
      display = `${day}.${month}.${year}`;
    }
    this.inputValue = display;
    [this.day = '', this.month = '', this.year = ''] = display.split('.');
    this.cdr.markForCheck();
  }

  protected onPartInput(part: 'day' | 'month' | 'year', event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      throw new TypeError('Date input event must originate from an input element');
    }
    this[part] = target.value;
    this.inputValue = this.day || this.month || this.year ? `${this.day}.${this.month}.${this.year}` : '';
    this.updateModel();
    this.inputChange.emit(event);
  }

  protected onGroupFocusOut(event: FocusEvent): void {
    const group = event.currentTarget;
    if (group instanceof HTMLElement && event.relatedTarget instanceof Node && group.contains(event.relatedTarget)) {
      return;
    }

    if (
      /^(?:\d{1,2}|x{1,2})$/i.test(this.day) &&
      /^(?:\d{1,2}|x{1,2})$/i.test(this.month) &&
      /^(?:\d{1,4}|x{1,4})$/i.test(this.year)
    ) {
      const day = this.normalizePart(this.day, DAY_MONTH_WIDTH);
      const month = this.normalizePart(this.month, DAY_MONTH_WIDTH);
      const year = this.normalizePart(this.year, YEAR_WIDTH);
      this.inputValue = this.incompleteDateService.transformValue(
        `${day}.${month}.${year}`,
        this.dateInPastConstraint,
        this.allowZeroFormat
      );
      [this.day, this.month, this.year] = this.inputValue.split('.');
      this.updateModel();
    }
    this.onTouched();
  }

  private normalizePart(value: string, width: number): string {
    if (/^x+$/i.test(value)) {
      return 'x'.repeat(width);
    }
    return width === DAY_MONTH_WIDTH && /^\d$/.test(value) ? `0${value}` : value;
  }

  updateModel(): void {
    this.transferValue = this.convertToTransferDateFormat(this.inputValue);
    this.onChange(this.transferValue);
  }

  convertToTransferDateFormat(value: string): string {
    if (!value || !this.transferISO8601 || INPUT_MASK_REGEX_ISO_DATE.test(value)) {
      return value;
    }
    const [day = '', month = '', year = ''] = value.split('.');
    return `${year}-${month}-${day}`;
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled = disabled;
    this.cdr.markForCheck();
  }

  setFieldId(id: string): void {
    this.wrapperFieldId = id;
    this.cdr.markForCheck();
  }

  setGroupLabel(value: string): void {
    this.wrapperLabel = value;
    this.cdr.markForCheck();
  }

  setAriaDescribedBy(value: string | null): void {
    this.wrapperDescribedBy = value;
    this.cdr.markForCheck();
  }

  setAriaInvalid(value: 'true' | null): void {
    this.wrapperInvalid = value;
    this.cdr.markForCheck();
  }

  setAriaErrorMessage(value: string | null): void {
    this.wrapperErrorMessage = value;
    this.cdr.markForCheck();
  }

  setAriaRequired(value: 'true' | null): void {
    this.wrapperRequired = value === 'true';
    this.cdr.markForCheck();
  }

  onChange: (value: string) => void = () => {};
  onTouched: () => void = () => {};
}
