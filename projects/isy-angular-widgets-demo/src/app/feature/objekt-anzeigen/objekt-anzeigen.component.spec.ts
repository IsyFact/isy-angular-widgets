import {ObjektAnzeigenComponent} from './objekt-anzeigen.component';
import {By} from '@angular/platform-browser';
import {SecurityService} from '@isy-angular-widgets/security/security-service';
import {UserInfoPublicService} from '../../core/user/userInfoPublicService';
import {permissions} from '../../app.permission';
import {DebugElement} from '@angular/core';
import {ComponentFixture} from '@angular/core/testing';
import {FormControl} from '@angular/forms';
import {MessageService} from 'primeng/api';
import {createComponentFactory, Spectator} from '@ngneat/spectator/vitest';
import {FileUploadHandlerEvent} from 'primeng/fileupload';
import {provideHttpClient, withXhr} from '@angular/common/http';
import {
  TranslateModule,
  TranslateLoader,
  TranslateNoOpLoader,
  TranslateService,
  provideTranslateService
} from '@ngx-translate/core';

interface ObjektAnzeigenComponentTestAccess {
  lastTrigger?: HTMLElement;
}

interface ObjektAnzeigenComponentPrivateAccess {
  mapInitialNationalities(initialNationality?: string): string[];
  maxSelectedNationalitiesValidator(max: number): (control: FormControl) => Record<string, unknown> | null;
}

describe('Integration Tests: ObjektAnzeigenComponent', () => {
  let userInfoService: UserInfoPublicService;
  let securityService: SecurityService;
  const inputFields: {[key: string]: DebugElement & {disabled?: boolean}} = {};

  let component: ObjektAnzeigenComponent;
  let fixture: ComponentFixture<ObjektAnzeigenComponent>;
  let debugElement: DebugElement;
  let spectator: Spectator<ObjektAnzeigenComponent>;
  const createComponent = createComponentFactory({
    component: ObjektAnzeigenComponent,
    imports: [ObjektAnzeigenComponent, TranslateModule],
    providers: [
      MessageService,
      provideHttpClient(withXhr()),
      provideTranslateService(),
      {provide: TranslateLoader, useClass: TranslateNoOpLoader}
    ]
  });

  const getComponentAccess = (): ObjektAnzeigenComponentTestAccess =>
    component as unknown as ObjektAnzeigenComponentTestAccess;

  const getPrivateAccess = (): ObjektAnzeigenComponentPrivateAccess =>
    component as unknown as ObjektAnzeigenComponentPrivateAccess;

  beforeEach(() => {
    spectator = createComponent();

    component = spectator.component;
    const translate = spectator.inject(TranslateService);
    translate.setTranslation(
      'de',
      {
        'isyAngularWidgetsDemo.labels.optionMale': 'Männlich',
        'isyAngularWidgetsDemo.labels.nationalityGerman': 'Deutsch',
        'isyAngularWidgetsDemo.labels.nationalityFrench': 'Französisch',
        'isyAngularWidgetsDemo.labels.nationalitySpanish': 'Spanisch',
        'isyAngularWidgetsDemo.labels.nationalityItalian': 'Italienisch',
        'isyAngularWidgetsDemo.labels.nationalityPolish': 'Polnisch',
        'isyAngularWidgetsDemo.messages.nationalitiesHint':
          'Mindestens 1, maximal {{count}} Einträge. Aktuell: {{current}}.',
        'isyAngularWidgetsDemo.messages.nationalitiesRequired': 'Mindestens eine Staatsangehörigkeit ist erforderlich.',
        'isyAngularWidgetsDemo.messages.nationalitiesMaxReached':
          'Es können maximal {{count}} Staatsangehörigkeiten erfasst werden.'
      },
      true
    );
    translate.use('de');

    spectator.detectChanges();
    fixture = spectator.fixture;
    debugElement = fixture.debugElement;

    userInfoService = new UserInfoPublicService();
    securityService = new SecurityService();

    inputFields.lastName = debugElement.query(By.css('#last-name'));
    inputFields.firstName = debugElement.query(By.css('#first-name'));
    inputFields.birthName = debugElement.query(By.css('#birth-name'));
    inputFields.birthplace = debugElement.query(By.css('#birth-place'));
    inputFields.nationalities = debugElement.query(By.css('p-multiselect'));
    inputFields.gender = debugElement.query(By.css('#gender'));
    inputFields.phoneNumber = debugElement.query(By.css('#phone-number'));
    inputFields.birthDate = debugElement.query(By.css('#birth-date'));
    inputFields.dateOfEntry = debugElement.query(By.css('#date-of-entry'));
    inputFields.dateOfDeparture = debugElement.query(By.css('#date-of-departure'));
    inputFields.identityCardExpirationDate = debugElement.query(By.css('#identity-card-expiration-date'));
    inputFields.passportExpirationDate = debugElement.query(By.css('#passport-expiration-date'));
    inputFields.creditCardNumber = debugElement.query(By.css('#credit-card-number'));
    inputFields.creditCardExpirationDate = debugElement.query(By.css('#credit-card-expiration-date'));
  });

  /**
   * Initializes roles and permissions for the tests.
   */
  function setupRolesAndPermissions(): void {
    const userInfoData = userInfoService.getUserInfo();
    securityService.setRoles(userInfoData);
    securityService.setPermissions(permissions);
    component.showSecretFields = true;
  }

  it('creates', () => {
    expect(component).toBeTruthy();
  });

  it('should display data for Max Mustermann', async () => {
    await fixture.whenStable();

    expect(inputFields.lastName.nativeElement.value).toEqual('Mustermann');
    expect(inputFields.firstName.nativeElement.value).toEqual('Max');
    expect(inputFields.birthName.nativeElement.value.trim()).toEqual('Mustermann');
    expect(inputFields.birthplace.nativeElement.value).toEqual('Köln');
    expect(component.personalInfoForm.get('nationalities')?.value).toEqual(['DE']);
    expect(component.getSelectedNationalitiesCount()).toBe(1);
    expect(inputFields.nationalities).toBeTruthy();
    expect(inputFields.gender.nativeElement.innerText).toEqual('Männlich');
    expect(inputFields.phoneNumber.nativeElement.value).toEqual('');
    expect(inputFields.birthDate.nativeElement.value).toEqual('03.08.1980');
    const dateOfEntryParts = ['#date-of-entry', '#date-of-entry-month', '#date-of-entry-year'].map(
      (selector) => (debugElement.query(By.css(selector)).nativeElement as HTMLInputElement).value
    );
    expect(dateOfEntryParts.join('.')).toEqual('xx.xx.2000');
    expect(inputFields.dateOfDeparture.nativeElement.value).toEqual('xx.xx.2024');
    expect(inputFields.identityCardExpirationDate.nativeElement.value).toEqual('');
    expect(inputFields.passportExpirationDate.nativeElement.value).toEqual('');
    expect(inputFields.creditCardNumber.nativeElement.value).toEqual('');
    expect(inputFields.creditCardExpirationDate.nativeElement.value).toEqual('');
  });

  it('should mark date of entry as required for accessibility', () => {
    const dateOfEntry = inputFields.dateOfEntry.nativeElement as HTMLInputElement;

    expect(dateOfEntry.hasAttribute('required')).toBe(true);
    expect(dateOfEntry.getAttribute('aria-required')).toBe('true');
  });

  it('should hide button group for saving changes if not in edit mode', () => {
    const saveButtonGroup = debugElement.query(By.css('#divSaveCancel'));
    expect(saveButtonGroup).toBeNull();
  });

  it('should hide secret fields by default', () => {
    const secretFieldsContainer = debugElement.query(By.css('#divShowSecretFields'));
    expect(secretFieldsContainer).toBeNull();
  });

  it('should set secret fields visible', () => {
    setupRolesAndPermissions();
    component.showSecretFields = securityService.checkElementPermission('secretFieldsInputSwitch');
    expect(component.showSecretFields).toBe(true);
    fixture.detectChanges();
    const secretFieldsContainer = debugElement.query(By.css('#div-show-secret-fields'));
    expect(secretFieldsContainer).toBeTruthy();
  });

  it('should have show secret field label', () => {
    const secretFieldsLabel = debugElement.query(By.css('label[for="show-secret-fields"]'));
    expect(secretFieldsLabel).toBeTruthy();
    expect(secretFieldsLabel.nativeElement.textContent).not.toEqual('');
  });

  it('should have checkbox id required label', () => {
    setupRolesAndPermissions();
    component.showSecretFields = securityService.checkElementPermission('secretFieldsInputSwitch');
    fixture.detectChanges();
    const idRequiredLabel = debugElement.query(By.css('label[for="id-required"]'));
    expect(idRequiredLabel).toBeTruthy();
    expect(idRequiredLabel.nativeElement.textContent).not.toEqual('');
  });

  it('should set tab view index', () => {
    const tab = fixture.nativeElement.querySelector('p-tab');
    tab.index = 0;
    expect(tab.index).toBe(0);
    tab.index = 1;
    expect(tab.index).toBe(1);
  });

  it('should preserve the visible object state and exclude edit actions from print', () => {
    const printableTabs = spectator.query('p-tabs.isy-print-current-state');
    const printableForm = spectator.query('form.isy-print-form');
    const visibleTabPanels = spectator.queryAll('p-tabpanel:not([hidden])');
    const hiddenTabPanels = spectator.queryAll('p-tabpanel[hidden]');

    expect(printableTabs).toBeTruthy();
    expect(printableForm).toBeTruthy();
    expect(visibleTabPanels).toHaveLength(1);
    expect(hiddenTabPanels).toHaveLength(1);
    expect(spectator.query('.address-delete-button.isy-print-hide')).toBeTruthy();
    expect(spectator.query('#button-add-residence.isy-print-hide')).toBeTruthy();
    expect(spectator.query('#show-secret-fields-action.isy-print-hide')).toBeTruthy();
    expect(spectator.query('#div-save.isy-print-hide')).toBeTruthy();
    expect(spectator.query('#edit-facts-button.isy-print-hide')).toBeTruthy();

    spectator.click(spectator.queryAll('[role="tab"]')[1]);
    spectator.detectChanges();

    expect(spectator.query('.isy-print-table')).toBeTruthy();
    expect(spectator.query('p-toast.isy-print-hide')).toBeTruthy();
  });

  it('should display permitted secret fields element', () => {
    expect(component.showSecretFields).toBe(false);
    setupRolesAndPermissions();
    expect(component.showSecretFields).toBe(true);
  });

  it('should not display non permitted element', () => {
    expect(component.showSecretFields).toBe(false);
    const secretFields = fixture.nativeElement.querySelector('show-secret-fields');
    expect(secretFields).toBeNull();
  });

  it('should display notification message if personalien have been saved', () => {
    const messageService = spectator.inject(MessageService);
    const addSpy = spyOn(messageService, 'add');

    component.savePersonalien();
    fixture.detectChanges();

    expect(addSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        severity: 'success',
        summary: expect.any(String),
        detail: expect.any(String)
      })
    );
  });

  it('should upload file', () => {
    const fileName = 'test.txt';
    const event: FileUploadHandlerEvent = {
      files: [new File(['test'], fileName, {type: 'text/plain'})]
    };

    expect(component.personalInfoForm.get('identityDocument')?.value).not.toEqual(fileName);
    component.uploadFile(event);
    expect(component.personalInfoForm.get('identityDocument')?.value).toEqual(fileName);
  });

  it('should check the file upload HTML element', () => {
    const fileUpload = spectator.query('#identity-document') as HTMLElement;
    expect(fileUpload.tagName).toContain('P-FILEUPLOAD');

    const fileUploadArray = spectator.queryAll('p-button');
    expect(fileUploadArray).not.toBeUndefined();

    const fileUploadRow = spectator.query('.p-fileupload-row');
    expect(fileUploadRow).not.toBeUndefined();
  });

  it('should add a new address to the FormArray when addNewAddress is called', () => {
    const initialLength = component.getAddresses().length;
    component.addNewAddress();
    expect(component.getAddresses().length).toBe(initialLength + 1);

    const newAddress = component.getAddresses().at(initialLength);
    expect(newAddress.get('streetName')?.value).toBe('');
    expect(newAddress.get('streetNumber')?.value).toBe('');
    expect(newAddress.get('zip')?.value).toBe('');
    expect(newAddress.get('city')?.value).toBe('');
    expect(newAddress.get('country')?.value).toBe('');
  });

  it('should return true if there is only one address', () => {
    const addresses = component.getAddresses();
    addresses.clear();
    addresses.push(component.createNewAddressFormGroup());
    expect(component.disableDeleteButton()).toBe(true);
  });

  it('should return false if there are multiple addresses', () => {
    const addresses = component.getAddresses();
    addresses.push(component.createNewAddressFormGroup());
    expect(component.getAddresses().length).toBeGreaterThan(1);
    expect(component.disableDeleteButton()).toBe(false);
  });

  it('should remove the address at the given index from the FormArray', () => {
    const addresses = component.getAddresses();
    addresses.push(
      component.createNewAddressFormGroup({
        street: 'Street 1',
        number: '1',
        zip: 123456,
        city: 'City A',
        country: 'Country A'
      })
    );

    addresses.push(
      component.createNewAddressFormGroup({
        street: 'Street 2',
        number: '2',
        zip: 654321,
        city: 'City B',
        country: 'Country B'
      })
    );

    const initialCount = component.getAddresses().length;
    component.removeAddress(0);
    expect(component.getAddresses().length).toBe(initialCount - 1);
    const remainingAddress = component.getAddresses().at(0).value;
    expect(remainingAddress.streetName).toEqual('Street 1');
    expect(remainingAddress.city).toEqual('City A');
  });

  it('should render nationality multiselect', () => {
    expect(inputFields.nationalities).toBeTruthy();
  });

  it('should provide translated nationality options', () => {
    expect(component.nationalityOptions).toEqual([
      {label: 'Deutsch', value: 'DE'},
      {label: 'Französisch', value: 'FR'},
      {label: 'Spanisch', value: 'ES'},
      {label: 'Italienisch', value: 'IT'},
      {label: 'Polnisch', value: 'PL'}
    ]);
  });

  it('should initialize nationalities with one required entry', () => {
    const nationalitiesControl = component.personalInfoForm.get('nationalities');

    expect(nationalitiesControl?.value).toEqual(['DE']);
    expect(component.getSelectedNationalitiesCount()).toBe(1);
    expect(component.showNationalitiesError('required')).toBe(false);
  });

  it('should update selected nationalities in the form control', () => {
    const nationalitiesControl = component.personalInfoForm.get('nationalities');

    nationalitiesControl?.setValue(['DE', 'FR']);
    nationalitiesControl?.markAsTouched();
    nationalitiesControl?.updateValueAndValidity();
    fixture.detectChanges();

    expect(nationalitiesControl?.value).toEqual(['DE', 'FR']);
    expect(component.getSelectedNationalitiesCount()).toBe(2);
  });

  it('should allow up to the configured maximum number of nationalities', () => {
    const nationalitiesControl = component.personalInfoForm.get('nationalities');

    nationalitiesControl?.setValue(['DE', 'FR', 'ES', 'IT', 'PL']);
    nationalitiesControl?.markAsTouched();
    nationalitiesControl?.updateValueAndValidity();
    fixture.detectChanges();

    expect(nationalitiesControl?.value).toEqual(['DE', 'FR', 'ES', 'IT', 'PL']);
    expect(component.getSelectedNationalitiesCount()).toBe(component.maxNationalities);
    expect(nationalitiesControl?.valid).toBe(true);
  });

  it('should show required error when no nationality is selected', () => {
    const nationalitiesControl = component.personalInfoForm.get('nationalities');

    nationalitiesControl?.setValue([]);
    nationalitiesControl?.markAsTouched();
    nationalitiesControl?.updateValueAndValidity();
    fixture.detectChanges();

    expect(nationalitiesControl?.hasError('required')).toBe(true);
    expect(component.showNationalitiesError('required')).toBe(true);
  });

  it('should not show required error before the control was touched or dirtied', () => {
    const nationalitiesControl = component.personalInfoForm.get('nationalities');

    nationalitiesControl?.setValue([]);
    nationalitiesControl?.markAsUntouched();
    nationalitiesControl?.markAsPristine();
    nationalitiesControl?.updateValueAndValidity();
    fixture.detectChanges();

    expect(nationalitiesControl?.hasError('required')).toBe(true);
    expect(component.showNationalitiesError('required')).toBe(false);
  });

  it('should show maxSelected error if maximum count is exceeded', () => {
    const nationalitiesControl = component.personalInfoForm.get('nationalities');

    nationalitiesControl?.setValue(['DE', 'FR', 'ES', 'IT', 'PL', 'XX']);
    nationalitiesControl?.markAsTouched();
    nationalitiesControl?.updateValueAndValidity();
    fixture.detectChanges();

    expect(nationalitiesControl?.hasError('maxSelected')).toBe(true);
    expect(component.showNationalitiesError('maxSelected')).toBe(true);
  });

  it('should not show maxSelected error before the control was touched or dirtied', () => {
    const nationalitiesControl = component.personalInfoForm.get('nationalities');

    nationalitiesControl?.setValue(['DE', 'FR', 'ES', 'IT', 'PL', 'XX']);
    nationalitiesControl?.markAsUntouched();
    nationalitiesControl?.markAsPristine();
    nationalitiesControl?.updateValueAndValidity();
    fixture.detectChanges();

    expect(nationalitiesControl?.hasError('maxSelected')).toBe(true);
    expect(component.showNationalitiesError('maxSelected')).toBe(false);
  });

  it('should render nationality hint with current count', () => {
    const pageText = fixture.nativeElement.textContent;

    expect(pageText).toContain('Mindestens 1, maximal 5 Einträge. Aktuell: 1.');
  });

  it('should return zero selected nationalities if control value is null', () => {
    const nationalitiesControl = component.personalInfoForm.get('nationalities');

    nationalitiesControl?.setValue(null);
    nationalitiesControl?.updateValueAndValidity();

    expect(component.getSelectedNationalitiesCount()).toBe(0);
  });

  it('should map known legacy nationality to option value', () => {
    const privateAccess = getPrivateAccess();

    expect(privateAccess.mapInitialNationalities('Deutsch')).toEqual(['DE']);
  });

  it('should keep unknown legacy nationality value during mapping', () => {
    const privateAccess = getPrivateAccess();

    expect(privateAccess.mapInitialNationalities('Unbekannt')).toEqual(['Unbekannt']);
  });

  it('should return an empty array for empty legacy nationality values', () => {
    const privateAccess = getPrivateAccess();

    expect(privateAccess.mapInitialNationalities(undefined)).toEqual([]);
    expect(privateAccess.mapInitialNationalities('')).toEqual([]);
    expect(privateAccess.mapInitialNationalities('   ')).toEqual([]);
  });

  it('should return null from maxSelected validator when limit is not exceeded', () => {
    const privateAccess = getPrivateAccess();
    const validator = privateAccess.maxSelectedNationalitiesValidator(component.maxNationalities);
    const result = validator(new FormControl(['DE', 'FR']));

    expect(result).toBeNull();
  });

  it('should return maxSelected error object from validator when limit is exceeded', () => {
    const privateAccess = getPrivateAccess();
    const validator = privateAccess.maxSelectedNationalitiesValidator(component.maxNationalities);
    const result = validator(new FormControl(['DE', 'FR', 'ES', 'IT', 'PL', 'XX']));

    expect(result).toEqual({
      maxSelected: {
        requiredLength: 5,
        actualLength: 6
      }
    });
  });

  it('should not restore focus when the last trigger is not connected', async () => {
    const trigger = document.createElement('button');
    const focusSpy = spyOn(trigger, 'focus');
    spyOnProperty(trigger, 'isConnected', 'get').mockReturnValue(false);

    const componentAccess = getComponentAccess();
    componentAccess.lastTrigger = trigger;

    component.onDialogVisibleChange(false);
    spectator.detectChanges();

    await fixture.whenStable();
    spectator.detectChanges();

    expect(focusSpy).not.toHaveBeenCalled();
  });
});
