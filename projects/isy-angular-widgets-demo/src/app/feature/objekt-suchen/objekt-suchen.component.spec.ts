import {ObjektSuchenComponent} from './objekt-suchen.component';
import {FormControl, FormGroup} from '@angular/forms';
import {fakeAsync, tick} from '@angular/core/testing';
import {MessageService} from 'primeng/api';
import {Person} from '../../shared/model/person';
import {getEmptyPerson} from './person-data';
import {DateService} from './services/date.service';
import {Observable, of} from 'rxjs';
import {createComponentFactory, Spectator} from '@ngneat/spectator/vitest';
import {TranslateLoader, TranslateModule} from '@ngx-translate/core';
import {required} from '../../shared/validation/validator';
import {provideRouter} from '@angular/router';

/**
 * Checks the reset of a person
 * @param person the person who must be checked
 */
function expectPersonToBeReseted(person: Person): void {
  const emptyPerson = getEmptyPerson();
  expect(person).toEqual(emptyPerson);
}

/**
 * Checks the reset of a form
 * @param form the form who must be checked
 */
function expectFormControlsToBeReseted(form: FormGroup): void {
  Object.keys(form.controls).forEach((key) => {
    expect(form.controls[key].value).toBeNull();
  });
}

/**
 * Checks if a form is dirty
 * @param form the form who must be checked
 * @param isDirty the current dirty state
 */
function expectFormControlsToBeDirty(form: FormGroup, isDirty: boolean): void {
  Object.keys(form.controls).forEach((key) => {
    expect(form.controls[key].dirty).toEqual(isDirty);
  });
}

/**
 * Checks the validity of a form
 * @param form the form who must be checked
 */
function expectFormIsValid(form: FormGroup): void {
  expect(form.valid).toBe(true);
}

/**
 * Checks if the values of a form are empty
 * @param form the form who must be checked
 * @param checkEmpty is checking if equals or not
 */
function expectFormValuesAreEmpty(form: FormGroup, checkEmpty: boolean): void {
  Object.keys(form.controls).forEach((key) => {
    if (checkEmpty) {
      expect(form.get(key)?.value).toEqual('');
    } else {
      expect(form.get(key)?.value).not.toEqual('');
    }
  });
}

/**
 * Check if an array is empty
 * @param array an array of persons
 * @param checkEmpty is checking if equals or not
 */
function expectArrayIsEmpty(array: Observable<Person[]>, checkEmpty: boolean): void {
  array.subscribe((personen) => {
    if (checkEmpty) {
      expect(personen).toEqual([]);
      expect(personen.length).toEqual(0);
    }

    if (!checkEmpty) {
      expect(personen).not.toEqual([]);
      expect(personen.length).toBeGreaterThan(0);
    }
  });
}

/**
 * @returns an initialized person
 * Get an initialized person
 */
function getInitPerson(): Person {
  const person = getEmptyPerson();
  person.id = '0';
  person.personalien.vorname = 'vorname';
  person.personalien.nachname = 'nachname';
  person.personalien.geburtsname = 'geburtsname';
  person.personalien.gender = 'geschlecht';
  person.personalien.geburtsort = 'geburtsort';
  person.personalien.geburtsdatum = '01.01.2023';
  person.personalien.staatsangehoerigkeit = 'Deutschland';
  return person;
}

interface ObjektSuchenComponentTestAccess {
  lastTrigger?: HTMLElement;
}

describe('Integration Tests: PersonenSuchenComponent', () => {
  const germanCharsStr = 'öäüÖÄÜß';
  const DOT = '.';
  const format = 'dd.mm.yyyy';
  const unconvertedDate = 'Wed Jan 01 1337 12:00:00 GMT+0053 (Mitteleuropäische Normalzeit)';
  const emptyEntry = '';

  let dateService: DateService;
  let component: ObjektSuchenComponent;
  let spectator: Spectator<ObjektSuchenComponent>;
  const createComponent = createComponentFactory({
    component: ObjektSuchenComponent,
    // The component maps the country list during construction, so the key has to resolve to an array.
    imports: [
      TranslateModule.forRoot({
        fallbackLang: 'de',
        loader: {provide: TranslateLoader, useValue: {getTranslation: () => of({primeng: {countries: []}})}}
      })
    ],
    providers: [MessageService, provideRouter([])]
  });

  const getComponentAccess = (): ObjektSuchenComponentTestAccess =>
    component as unknown as ObjektSuchenComponentTestAccess;

  beforeEach(() => {
    spectator = createComponent();
    component = spectator.component;
    dateService = new DateService();
  });

  afterEach(() => spectator.fixture.destroy());

  /**
   * Checks if a person is empty
   * @param person the person who must be checked
   */
  function expectPersonToBeEmpty(person: Person): void {
    expect(person.id).toEqual(emptyEntry);
    expect(person.personalien.vorname).toEqual(emptyEntry);
    expect(person.personalien.nachname).toEqual(emptyEntry);
    expect(person.personalien.gender).toEqual(emptyEntry);
    expect(person.personalien.geburtsname).toEqual(emptyEntry);
    expect(person.personalien.geburtsort).toEqual(emptyEntry);
    expect(person.personalien.geburtsdatum).toEqual(emptyEntry);
    expect(person.personalien.staatsangehoerigkeit).toEqual(emptyEntry);
  }

  /**
   * Set values to the form
   */
  function setupFormValues(): void {
    component.displayWizard();
    expect(component.openWizard).toBe(true);

    component.initReactiveForms();

    component.idForm.controls.id.setValue('0');

    const persoenlicheInfoForm = component.persoenlicheInformationenForm;
    persoenlicheInfoForm.controls.vorname.setValue('vorname');
    persoenlicheInfoForm.controls.nachname.setValue('nachname');
    persoenlicheInfoForm.controls.gender.setValue('geschlecht');

    const geburtsInfoForm = component.geburtsInformationenForm;
    geburtsInfoForm.controls.geburtsname.setValue('geburtsname');
    geburtsInfoForm.controls.geburtsort.setValue('geburtsort');
    geburtsInfoForm.controls.geburtsdatum.setValue('01.01.2023');
    geburtsInfoForm.controls.staatsangehoerigkeit.setValue('Deutschland');
  }

  /**
   * Set values to the edit form
   * @param person the person where used for initializing the form
   */
  function setupEditForm(person: Person): void {
    component.editSelectedPerson({
      person,
      trigger: document.createElement('button')
    });
    spectator.fixture.detectChanges();

    const editForm = component.editForm;

    editForm.controls.editID.setValue(person.id);
    editForm.controls.editVorname.setValue(person.personalien.vorname);
    editForm.controls.editNachname.setValue(person.personalien.nachname);
    editForm.controls.editGeburtsname.setValue(person.personalien.geburtsname);
    editForm.controls.editGender.setValue(person.personalien.gender);
    editForm.controls.editGeburtsort.setValue(person.personalien.geburtsort);
    editForm.controls.editGeburtsdatum.setValue(person.personalien.geburtsdatum);
    editForm.controls.editStaatsangehoerigkeit.setValue(person.personalien.staatsangehoerigkeit);
  }

  /**
   * Add a new person to the person list
   */
  function addNewEntryToPersonenList(): void {
    const person = getInitPerson();
    component.personen$.subscribe((list) => {
      list.unshift(person);
    });
  }

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should check the forms array length', () => {
    const numberOfForms = 3;
    expect(component.allWizardForms.length).toEqual(numberOfForms);
  });

  it('should check the forms array content', () => {
    expect(component.allWizardForms[0]).toEqual(component.idForm);
    expect(component.allWizardForms[1]).toEqual(component.persoenlicheInformationenForm);
    expect(component.allWizardForms[2]).toEqual(component.geburtsInformationenForm);
  });

  it('should check the status booleans on init', () => {
    expect(component.openWizard).toBe(false);
    expect(component.isFormValid).toBe(false);
  });

  it('should check the actions after closing the wizard', () => {
    component.onWizardClose(false);
    spectator.fixture.detectChanges();
    expectPersonToBeReseted(component.neuePerson);

    expectFormControlsToBeReseted(component.idForm);
    expectFormControlsToBeDirty(component.idForm, false);

    expectFormControlsToBeReseted(component.persoenlicheInformationenForm);
    expectFormControlsToBeDirty(component.persoenlicheInformationenForm, false);

    expectFormControlsToBeReseted(component.geburtsInformationenForm);
    expectFormControlsToBeDirty(component.geburtsInformationenForm, false);
  });

  it('should restore focus to the last trigger when the wizard closes', fakeAsync(() => {
    const trigger = document.createElement('button');
    document.body.appendChild(trigger);

    const focusSpy = spyOn(trigger, 'focus');
    const componentAccess = getComponentAccess();
    componentAccess.lastTrigger = trigger;

    component.onWizardClose(false);
    spectator.detectChanges();
    tick();

    expect(focusSpy).toHaveBeenCalled();

    trigger.remove();
  }));

  it('should check the incoming save status - false (never arrives)', () => {
    component.getSavedStatus(false);
    expect(component.openWizard).toBe(false);
  });

  it('should check the incoming save status - true (client clicks on wizard save button)', () => {
    const person = getInitPerson();
    setupEditForm(person);

    component.getSavedStatus(true);
    expect(component.openWizard).toBe(false);
  });

  it('should check the functionality on arriving wizard index (on init => index = 0)', () => {
    const wizardIndex = 0;
    component.getWizardIndex(wizardIndex);

    const idForm = component.allWizardForms[0];
    const id = idForm.get('id');
    expect(id?.errors).not.toBeNull();
    expectFormValuesAreEmpty(idForm, true);

    const personalInfoForm = component.allWizardForms[1];
    const vorname = personalInfoForm.get('vorname');
    expect(vorname?.errors).toBeNull();
    const nachname = personalInfoForm.get('nachname');
    expect(nachname?.errors).not.toBeNull();
    const gender = personalInfoForm.get('gender');
    expect(gender?.errors).not.toBeNull();
    expectFormValuesAreEmpty(personalInfoForm, true);

    const birthForm = component.allWizardForms[2];
    const geburtsname = personalInfoForm.get('geburtsname');
    expect(geburtsname?.errors).not.toBeNull();
    const geburtsort = personalInfoForm.get('geburtsort');
    expect(geburtsort?.errors).not.toBeNull();
    const staatsangehoerigkeit = personalInfoForm.get('staatsangehoerigkeit');
    expect(staatsangehoerigkeit?.errors).not.toBeNull();
    const geburtsdatum = personalInfoForm.get('geburtsdatum');
    expect(geburtsdatum?.errors).not.toBeNull();
    expectFormValuesAreEmpty(birthForm, true);

    expect(component.isFormValid).toBe(false);
  });

  it('should check the functionality on arriving wizard index (index = 1)', () => {
    const wizardIndex = 1;
    const currentForm = component.allWizardForms[wizardIndex - 1];
    currentForm.get('id')?.setValue('id');
    component.getWizardIndex(wizardIndex);

    expectFormIsValid(currentForm);
    expectFormValuesAreEmpty(currentForm, false);

    spectator.fixture.detectChanges();
    expect(component.isFormValid).toBe(false);
  });

  it('should check the functionality on arriving wizard index (index = 2)', () => {
    const wizardIndex = 2;
    const currentForm = component.allWizardForms[wizardIndex - 1];
    currentForm.get('vorname')?.setValue('vorname');
    currentForm.get('nachname')?.setValue('nachname');
    currentForm.get('gender')?.setValue('geschlecht');
    component.getWizardIndex(wizardIndex);

    expectFormIsValid(currentForm);
    expectFormValuesAreEmpty(currentForm, false);
    expect(component.isFormValid).toBe(false);
  });

  it('should check the functionality on arriving wizard index (index = 3)', () => {
    const wizardIndex = 2;
    const currentForm = component.allWizardForms[wizardIndex];
    currentForm.get('geburtsname')?.setValue('geburtsname');
    currentForm.get('geburtsort')?.setValue('geburtsort');
    currentForm.get('staatsangehoerigkeit')?.setValue('Malta');
    currentForm.get('geburtsdatum')?.setValue('01-01-2000');
    component.getWizardIndex(wizardIndex);

    expectFormIsValid(currentForm);
    expectFormValuesAreEmpty(currentForm, false);
    expect(component.isFormValid).toBe(true);
  });

  it('should check the id form validation on init', () => {
    const form = component.idForm;
    const id = component.idForm.get('id');

    id!.setValue('id');
    expect(id!.errors).toBeNull();
    expect(form.valid).toBe(true);

    id!.setValue(1);
    expect(id!.errors).toBeNull();
    expect(form.valid).toBe(true);

    id!.setValue('');
    expect(id!.errors).not.toBeNull();
    expect(form.valid).toBe(false);

    id!.setValue(' ');
    expect(id!.errors).not.toBeNull();
    expect(form.valid).toBe(false);

    id!.setValue('id');
    expect(id!.errors).toBeNull();
    expect(form.valid).toBe(true);

    id!.setValue(germanCharsStr);
    expect(id!.errors).toBeNull();
    expect(form.valid).toBe(true);

    id!.setValue(`${germanCharsStr}abcde12345`);
    expect(id!.errors).toBeNull();
    expect(form.valid).toBe(true);
  });

  it('should check for the id form the values change event', () => {
    const id = component.idForm.get('id');
    const validValue = 'id';

    id!.setValue(validValue);
    expect(component.neuePerson.id).toEqual(validValue);
    expect(component.idForm.valid).toBe(true);
    expect(id?.errors).toBeNull();
  });

  it('should check the birth form on init', () => {
    const form = component.geburtsInformationenForm;
    const geburtsname = component.geburtsInformationenForm.get('geburtsname');
    const geburtsort = component.geburtsInformationenForm.get('geburtsort');
    const staatsangehoerigkeit = component.geburtsInformationenForm.get('staatsangehoerigkeit');
    const geburtsdatum = component.geburtsInformationenForm.get('geburtsdatum');
    expect(form.valid).toBe(false);

    expect(geburtsname!.errors).not.toBeNull();
    expect(form.valid).toBe(false);

    expect(geburtsort!.errors).not.toBeNull();
    expect(form.valid).toBe(false);

    expect(staatsangehoerigkeit!.errors).not.toBeNull();
    expect(form.valid).toBe(false);

    expect(geburtsdatum!.errors).not.toBeNull();
    expect(form.valid).toBe(false);

    geburtsname?.setValue('geburtsname');
    expect(geburtsname!.errors).toBeNull();
    expect(form.valid).toBe(false);

    geburtsname!.setValue(germanCharsStr);
    expect(geburtsname!.errors).toBeNull();
    expect(form.valid).toBe(false);

    geburtsort?.setValue('geburtsort');
    expect(geburtsort!.errors).toBeNull();
    expect(form.valid).toBe(false);

    geburtsort!.setValue(germanCharsStr);
    expect(geburtsort!.errors).toBeNull();
    expect(form.valid).toBe(false);

    staatsangehoerigkeit?.setValue('staatsangehoerigkeit');
    expect(staatsangehoerigkeit!.errors).toBeNull();
    expect(form.valid).toBe(false);

    geburtsdatum?.setValue('11-10-2000');
    expect(geburtsdatum!.errors).toBeNull();
    expect(form.valid).toBe(true);
  });

  it('should check the incoming open wizard event', () => {
    expect(component.openWizard).toBe(false);

    component.displayWizard();
    expect(component.openWizard).toBe(true);

    expect(component.openWizard).toBe(true);

    component.displayWizard();
    expect(component.openWizard).toBe(false);
  });

  it('should check the reactive forms init', () => {
    component.initReactiveForms();

    const expectedLength = 3;
    expect(component.allWizardForms.length).toEqual(expectedLength);
    expect(component.allWizardForms[0]).toEqual(component.idForm);
    expect(component.allWizardForms[1]).toEqual(component.persoenlicheInformationenForm);
    expect(component.allWizardForms[2]).toEqual(component.geburtsInformationenForm);
  });

  it('should check the german date format', () => {
    const actual = '01.01.1337';
    const expected = dateService.convertToGermanDateFormat(unconvertedDate);
    expect(actual).toEqual(expected);

    const firstDot = expected.substring(2, 3);
    expect(firstDot).toEqual(DOT);

    const secondDot = expected.substring(5, 6);
    expect(secondDot).toEqual(DOT);

    expect(format.length).toEqual(expected.length);
  });

  it('should check the opening of the wizard while adding a new person', () => {
    expect(component.openWizard).toBe(false);
    component.displayWizard();
    expect(component.openWizard).toBe(true);
  });

  it('should check the opening of the wizard while adding a new person - embedded call', () => {
    expect(component.openWizard).toBe(false);
    component.openAddNewObjectDialog(document.createElement('button'));
    expect(component.openWizard).toBe(true);
  });

  it('should check the opening of the dialog for editing a person', () => {
    expect(component.openWizard).toBe(false);
    component.openAddNewObjectDialog(document.createElement('button'));
    expect(component.openWizard).toBe(true);
  });

  it('should check the cleared search functionality', () => {
    const person = getInitPerson();
    setupEditForm(person);
    component.clearSearch();
    expectPersonToBeEmpty(component.person);
    expectArrayIsEmpty(component.personen$, true);
  });

  it('should check the addition of a new person', () => {
    setupFormValues();
    expect(component.openWizard).toBe(true);

    const person = getInitPerson();
    setupEditForm(person);
    const newPerson = component.getNewAddedPerson();

    const idForm = component.idForm;
    expect(idForm.controls.id.value).toEqual(newPerson.id);

    const persoenlicheInfoForm = component.persoenlicheInformationenForm;
    expect(persoenlicheInfoForm.controls.vorname.value).toEqual(newPerson.personalien.vorname);
    expect(persoenlicheInfoForm.controls.nachname.value).toEqual(newPerson.personalien.nachname);
    expect(persoenlicheInfoForm.controls.gender.value).toEqual(newPerson.personalien.gender);

    const geburtsInfoForm = component.geburtsInformationenForm;
    expect(geburtsInfoForm.controls.geburtsname.value).toEqual(newPerson.personalien.geburtsname);
    expect(geburtsInfoForm.controls.geburtsort.value).toEqual(newPerson.personalien.geburtsort);
    expect(geburtsInfoForm.controls.geburtsdatum.value).toEqual(newPerson.personalien.geburtsdatum);
    expect(geburtsInfoForm.controls.staatsangehoerigkeit.value).toEqual(newPerson.personalien.staatsangehoerigkeit);

    const personenList = component.personen$;
    expectArrayIsEmpty(personenList, true);
    component.addNewPerson();
    expectArrayIsEmpty(personenList, false);
  });

  it('should check the edit of a person', () => {
    expect(component.openWizard).toBe(false);
    component.openAddNewObjectDialog(document.createElement('button'));
    expect(component.openWizard).toBe(true);

    const person = getInitPerson();
    expect(component.editForm).toBeUndefined();

    component.editSelectedPerson({
      person,
      trigger: document.createElement('button')
    });

    expect(component.selectedPerson).toEqual(person);
    expect(component.editForm).not.toBeUndefined();
  });

  it('should check saving of an existing edited person', () => {
    const person = getInitPerson();
    component.personen$.subscribe((list) => {
      list.unshift(person);
    });

    setupEditForm(person);
    component.editSelectedPerson({
      person,
      trigger: document.createElement('button')
    });

    expect(component.selectedPerson!.personalien.vorname).toEqual(person.personalien.vorname);
    expect(component.editForm).not.toBeUndefined();
    const newValue = 'edit';
    component.editForm.controls.editVorname.setValue(newValue);
    expect(component.selectedPerson!.personalien.vorname).not.toEqual(component.editForm.controls.editVorname.value);
    component.saveChanges();
    expect(component.selectedPerson!.personalien.vorname).toEqual(component.editForm.controls.editVorname.value);
    expect(component.openEditForm).toBe(false);
    expect(component.allowSave).toBe(false);
  });

  it('should check if save button is active', () => {
    const person = getInitPerson();
    component.personen$.subscribe((list) => {
      list.unshift(person);
    });

    setupEditForm(person);
    component.editSelectedPerson({
      person,
      trigger: document.createElement('button')
    });

    expect(component.allowSave).toBe(false);
    const storedValue = component.editForm.controls.editVorname.value;
    component.editForm.controls.editVorname.setValue('edit');
    expect(component.allowSave).toBe(true);
    component.editForm.controls.editVorname.setValue(storedValue);
    expect(component.allowSave).toBe(false);
  });

  it('should check if clear search button is active', () => {
    let enableClearSearch = component.enableClearSearch();
    expect(enableClearSearch).toBe(false);
    addNewEntryToPersonenList();
    enableClearSearch = component.enableClearSearch();
    expect(enableClearSearch).toBe(true);
  });

  it('should set loading to true immediately and false after delayed person search by id', fakeAsync(() => {
    const result = [getInitPerson()];
    const findPersonByIdSpy = spyOn(component.personService, 'findPersonById').mockReturnValue(of(result));

    component.person.id = '123';

    component.findPerson();

    expect(component.tbLoadingStatus).toBe(true);

    tick(2999);
    expect(component.tbLoadingStatus).toBe(true);
    expect(findPersonByIdSpy).not.toHaveBeenCalled();

    tick(1);
    expect(findPersonByIdSpy).toHaveBeenCalledWith('123');
    expect(component.tbLoadingStatus).toBe(false);

    let actualResult: Person[] | undefined;
    component.personen$.subscribe((personen) => {
      actualResult = personen;
    });

    expect(actualResult).toEqual(result);
  }));

  it('should search by parameters when no id is set', fakeAsync(() => {
    const result = [getInitPerson()];
    const findPersonenByParametersSpy = spyOn(component.personService, 'findPersonenByParameters').mockReturnValue(
      of(result)
    );

    component.person.id = '';

    component.findPerson();

    expect(component.tbLoadingStatus).toBe(true);

    tick(2999);
    expect(component.tbLoadingStatus).toBe(true);
    expect(findPersonenByParametersSpy).not.toHaveBeenCalled();

    tick(1);
    expect(findPersonenByParametersSpy).toHaveBeenCalledWith(component.person);
    expect(component.tbLoadingStatus).toBe(false);

    let actualResult: Person[] | undefined;
    component.personen$.subscribe((personen) => {
      actualResult = personen;
    });

    expect(actualResult).toEqual(result);
  }));

  it('should call findPerson when the search button is clicked', () => {
    const findPersonSpy = spyOn(component, 'findPerson').mockImplementation(() => undefined);

    const searchButton = spectator.query('#search-button button') as HTMLButtonElement;
    spectator.click(searchButton);

    expect(findPersonSpy).toHaveBeenCalled();
    expect(component.tbLoadingStatus).toBe(false);
  });

  it('form control should be dirty after focus', () => {
    const idSpy = spyOn(component, 'onFormControlFocus');

    component.openWizard = true;
    spectator.fixture.detectChanges();

    component.idForm = new FormGroup({
      id: new FormControl('', required)
    });

    const input = spectator.query('#person-id') as HTMLInputElement;
    input.focus();
    spectator.detectChanges();

    expect(idSpy).toHaveBeenCalledWith(component.idForm.controls.id);
  });

  it('should mark form as dirty on focus', () => {
    expect(component.idForm.controls.id.dirty).toBe(false);
    component.onFormControlFocus(component.idForm.controls.id);
    expect(component.idForm.controls.id.dirty).toBe(true);
  });

  it('should setup countries again after language change', () => {
    const setupCountriesSpy = spyOn(component, 'setupCountries');
    component.translate.use('en');
    spectator.detectChanges();
    expect(setupCountriesSpy).toHaveBeenCalled();
  });

  it('should find persons', () => {
    const searchButtonSpy = spyOn(component, 'findPerson').mockImplementation(() => undefined);

    spectator.click('#search-button button');

    expect(searchButtonSpy).toHaveBeenCalled();
  });

  it('the dialog header close icon should have an aria-label attribute', () => {
    spectator.component.displayEditDialog();
    spectator.detectChanges();
    const element = spectator.query('[role="dialog"] button[aria-label]') as HTMLElement;
    expect(element.hasAttribute('aria-label')).toBe(true);
  });

  it('should print the open edit dialog with current values and actions in its footer', () => {
    const person = getInitPerson();
    setupEditForm(person);
    const currentFirstName = 'Aktuell geändert';
    component.editForm.controls.editVorname.setValue(currentFirstName);
    spectator.detectChanges();

    const expectedFields = [
      ['edit-id', person.id],
      ['edit-vorname', currentFirstName],
      ['edit-nachname', person.personalien.nachname],
      ['edit-geburtsname', person.personalien.geburtsname],
      ['edit-geburtsdatum', person.personalien.geburtsdatum],
      ['edit-geburtsort', person.personalien.geburtsort],
      ['edit-gender', person.personalien.gender],
      ['edit-nationality', person.personalien.staatsangehoerigkeit]
    ];

    // Native DOM queries instead of spectator.query(): Spectator walks the whole DebugElement tree
    // and matches every node per query, which makes this many-query test several times slower.
    const host = spectator.element;

    expect(host.querySelector('[role="dialog"].isy-print-overlay')).toBeTruthy();
    expect(host.querySelector('.isy-print-overlay-mask')).toBeTruthy();
    expect(host.querySelector('.isy-print-form #edit-id')).toBeTruthy();
    expect(host.querySelector('.edit-dialog-actions.isy-print-hide')).toBeTruthy();
    expect(host.querySelectorAll('.edit-dialog-actions p-button')).toHaveLength(2);

    for (const [fieldId, value] of expectedFields) {
      expect(host.querySelector(`label[for="${fieldId}"]`), `label for ${fieldId}`).toBeTruthy();
      expect(host.querySelector<HTMLInputElement>(`#${fieldId}`)?.value, fieldId).toBe(value);
    }
  });

  it('should have isCollapsed set to false by default', () => {
    expect(spectator.component.isCollapsed).toBe(false);
  });

  it('should toggle isCollapsed to true when clicked', () => {
    const panelButton = spectator.query('button.p-panel-toggle-button') as HTMLButtonElement;
    panelButton.click();
    spectator.fixture.detectChanges();
    expect(spectator.component.isCollapsed).toBe(true);
  });

  it('should have table column multiselect checkbox label', () => {
    const multiselectTrigger = spectator.query('.p-multiselect-dropdown') as HTMLElement;
    multiselectTrigger.click();
    spectator.fixture.detectChanges();

    const multiselectItems = spectator.queryAll('.p-multiselect-option span');

    expect(multiselectItems.length).toBeGreaterThan(0);

    for (const item of multiselectItems) {
      expect(item.textContent?.trim()).not.toBe('');
    }
  });

  it('should exclude the search and filter panel from print', () => {
    const searchPanel = spectator.query('p-panel.isy-print-hide');

    expect(searchPanel).toBeTruthy();
  });
});
