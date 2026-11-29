import {NgTemplateOutlet} from '@angular/common';
import {Component, ElementRef, Input, ChangeDetectionStrategy} from '@angular/core';
import {fakeAsync, tick} from '@angular/core/testing';
import {provideRouter, RouterLink} from '@angular/router';
import {createComponentFactory, createSpyObject, Spectator} from '@ngneat/spectator/vitest';
import {BehaviorSubject} from 'rxjs';
import {UserInfo} from '../api/userinfo';
import {BrowserSupportCheckResult, BrowserVersionService} from '../browser-support/browser-version.service';
import {WidgetsConfigService} from '../i18n/widgets-config.service';
import {WidgetsTranslation} from '../i18n/widgets-translation';
import {HauptfensterComponent} from './hauptfenster.component';
import {SkipTarget} from './model/model';
import {KernAlert, KernBody, KernIcon, KernLabel, KernTitle} from '@kern-ux-annex/kern-angular-kit';

@Component({selector: 'isy-skip-links', standalone: true, changeDetection: ChangeDetectionStrategy.Eager, template: ''})
class SkipLinksStubComponent {
  @Input() links: SkipTarget[] = [];
}

interface HauptfensterComponentTestAccess {
  linksNavigationHeader?: ElementRef<HTMLElement>;
  openLinksNavigation?: ElementRef<HTMLElement>;
  informationsbereichHeader?: ElementRef<HTMLElement>;
  openInformationsbereich?: ElementRef<HTMLElement>;
}

describe('Unit Tests: HauptfensterComponent', () => {
  let spectator: Spectator<HauptfensterComponent>;
  let component: HauptfensterComponent;
  let mockConfigService: ReturnType<typeof createSpyObject<WidgetsConfigService>>;
  let mockBrowserVersionService: ReturnType<typeof createSpyObject<BrowserVersionService>>;
  let translationSource: BehaviorSubject<WidgetsTranslation>;

  const supportedBrowserResult: BrowserSupportCheckResult = {
    supported: true,
    supportedBrowsers: [
      {
        label: 'Google Chrome',
        minimumVersion: '112'
      }
    ]
  };

  const unsupportedBrowserResult: BrowserSupportCheckResult = {
    supported: false,
    detectedBrowser: {
      name: 'chrome',
      label: 'Google Chrome',
      version: '1.0.0'
    },
    minimumVersion: '112',
    supportedBrowsers: [
      {
        label: 'Google Chrome',
        minimumVersion: '112'
      },
      {
        label: 'Microsoft Edge',
        minimumVersion: '112'
      }
    ]
  };

  const unsupportedUnknownBrowserResult: BrowserSupportCheckResult = {
    supported: false,
    supportedBrowsers: [
      {
        label: 'Google Chrome',
        minimumVersion: '112'
      },
      {
        label: 'Microsoft Edge',
        minimumVersion: '112'
      }
    ]
  };

  const createComponent = createComponentFactory({
    component: HauptfensterComponent,
    detectChanges: false,
    providers: [
      {provide: WidgetsConfigService, useValue: createSpyObject(WidgetsConfigService)},
      {provide: BrowserVersionService, useValue: createSpyObject(BrowserVersionService)},
      provideRouter([])
    ],
    overrideComponents: [
      [
        HauptfensterComponent,
        {
          set: {
            imports: [
              NgTemplateOutlet,
              RouterLink,
              SkipLinksStubComponent,
              KernAlert,
              KernBody,
              KernIcon,
              KernLabel,
              KernTitle
            ]
          }
        }
      ]
    ]
  });

  const userInfo: UserInfo = {displayName: 'Max Mustermann'};

  const getComponentAccess = (): HauptfensterComponentTestAccess =>
    component as unknown as HauptfensterComponentTestAccess;

  const setupComponent = (
    browserSupportResult: BrowserSupportCheckResult = supportedBrowserResult,
    props: Partial<HauptfensterComponent> = {}
  ): void => {
    spectator = createComponent({
      props: {
        userInfo,
        ...props
      }
    });

    component = spectator.component;

    mockConfigService = spectator.inject(WidgetsConfigService);
    mockBrowserVersionService = spectator.inject(BrowserVersionService);
    translationSource = new BehaviorSubject<WidgetsTranslation>({});

    Object.defineProperty(mockConfigService, 'translation$', {
      configurable: true,
      value: translationSource.asObservable()
    });

    mockConfigService.getTranslation.mockImplementation(
      (key: string, params: Record<string, string | number> = {}): string => {
        const translations: Record<string, string> = {
          'hauptfenster.logout': 'Abmelden',
          'hauptfenster.browserWarning.currentBrowserFallback': 'Ihr aktuell verwendeter Browser',
          'hauptfenster.browserWarning.message':
            '{{browser}} wird von dieser Anwendung nicht unterstützt. Bitte verwenden Sie eine unterstützte Browser-Version: {{supportedBrowsers}}.',
          'hauptfenster.browserWarning.supportedBrowser': '{{browser}} ab Version {{version}}'
        };

        return Object.entries(params).reduce(
          (result, [paramKey, replacement]) => result.replaceAll(`{{${paramKey}}}`, String(replacement)),
          translations[key] ?? key
        );
      }
    );

    mockBrowserVersionService.checkCurrentBrowser.mockReset();
    mockBrowserVersionService.checkCurrentBrowser.mockReturnValue(browserSupportResult);

    spectator.detectChanges();
  };

  beforeEach(() => {
    setupComponent();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // Print layout test migrated to TestCafe E2E: src/test/e2e/hauptfenster-print-layout.js
  // Reason: Testing viewport fill and media query behavior requires real browser rendering

  it('should check the browser version by default', () => {
    expect(mockBrowserVersionService.checkCurrentBrowser).toHaveBeenCalled();
  });

  it('should not check the browser version when checkBrowserVersion is disabled', () => {
    setupComponent(supportedBrowserResult, {
      checkBrowserVersion: false
    });

    expect(mockBrowserVersionService.checkCurrentBrowser).not.toHaveBeenCalled();
    expect(spectator.query('.isy-hauptfenster-browser-warning')).toBeNull();
  });

  it('should not display a browser warning when the browser is supported', () => {
    expect(spectator.query('.isy-hauptfenster-browser-warning')).toBeNull();
  });

  it('should display a browser warning when the browser is unsupported', () => {
    setupComponent(unsupportedBrowserResult);

    const warning = spectator.query('.isy-hauptfenster-browser-warning') as HTMLElement;

    expect(warning).not.toBeNull();
    const alert = warning.querySelector('.kern-alert--warning');
    expect(alert?.getAttribute('role')).toEqual('alert');
    expect(warning.querySelector('.kern-icon--warning')?.getAttribute('aria-hidden')).toBe('true');
    expect(warning.textContent).toContain('Google Chrome 1.0.0');
    expect(warning.textContent).toContain('wird von dieser Anwendung nicht unterstützt');
    expect(warning.textContent).toContain('Google Chrome ab Version 112');
    expect(warning.textContent).toContain('Microsoft Edge ab Version 112');
    spectator.detectChanges();
    expect(warning.querySelector('[role="alert"]')).toBe(alert);
  });

  it('should display the fallback browser text when the unsupported browser cannot be detected', () => {
    setupComponent(unsupportedUnknownBrowserResult);

    const warning = spectator.query('.isy-hauptfenster-browser-warning') as HTMLElement;

    expect(warning).not.toBeNull();
    expect(warning.textContent).toContain('Ihr aktuell verwendeter Browser');
    expect(warning.textContent).toContain('wird von dieser Anwendung nicht unterstützt');
    expect(warning.textContent).toContain('Google Chrome ab Version 112');
    expect(warning.textContent).toContain('Microsoft Edge ab Version 112');
  });

  it('should update the browser warning when translations change', () => {
    setupComponent(unsupportedBrowserResult);

    mockConfigService.getTranslation.mockImplementation(
      (key: string, params: Record<string, string | number> = {}): string => {
        const translations: Record<string, string> = {
          'hauptfenster.logout': 'Logout',
          'hauptfenster.browserWarning.currentBrowserFallback': 'Your current browser',
          'hauptfenster.browserWarning.message':
            '{{browser}} is not supported by this application. Please use a supported browser version: {{supportedBrowsers}}.',
          'hauptfenster.browserWarning.supportedBrowser': '{{browser}} version {{version}} or later'
        };

        return Object.entries(params).reduce(
          (result, [paramKey, replacement]) => result.replaceAll(`{{${paramKey}}}`, String(replacement)),
          translations[key] ?? key
        );
      }
    );

    translationSource.next({});

    const translatedMessage = (component as unknown as {unsupportedBrowserMessage: string}).unsupportedBrowserMessage;

    expect(translatedMessage).toContain('Google Chrome 1.0.0');
    expect(translatedMessage).toContain('is not supported by this application');
    expect(translatedMessage).toContain('Google Chrome version 112 or later');
    expect(translatedMessage).toContain('Microsoft Edge version 112 or later');

    spectator.fixture.changeDetectorRef.detectChanges();
    const alert = spectator.query('.isy-hauptfenster-browser-warning [role="alert"]');
    expect(alert).toHaveText(translatedMessage);
    spectator.fixture.changeDetectorRef.detectChanges();
    expect(spectator.query('.isy-hauptfenster-browser-warning [role="alert"]')).toBe(alert);
  });

  it('should display the title input in Titelzeile', () => {
    const customTitle = 'Custom Title';
    spectator.setInput('title', customTitle);
    spectator.detectChanges();

    const titelzeileEl = spectator.query('.isy-hauptfenster-titelzeile') as HTMLElement;
    expect((titelzeileEl.textContent ?? '').trim()).toEqual(customTitle);
  });

  it('renders navigation groups, links and commands with their states', () => {
    const command = vi.fn();
    spectator.setInput('items', [
      {
        label: 'Navigation',
        items: [
          {
            label: 'Group',
            items: [
              {label: 'Internal', routerLink: '/target', queryParams: {page: 2}, fragment: 'section'},
              {label: 'External', url: 'https://example.org', target: '_blank'},
              {label: 'Action', command},
              {label: 'Disabled', url: 'https://example.org', disabled: true},
              {label: 'Hidden', url: 'https://example.org', visible: false}
            ]
          }
        ]
      },
      {label: 'Hidden root', visible: false},
      {label: 'Disabled root', disabled: true}
    ]);

    const trigger = spectator.query<HTMLButtonElement>('.isy-hauptnavigation-item button')!;
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    spectator.click(trigger);
    spectator.detectChanges();

    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(spectator.query('.isy-hauptnavigation-group .kern-title')).toHaveText('Group');
    expect(spectator.query('a[href="/target?page=2#section"]')).toHaveText('Internal');
    expect(spectator.query('a[href="https://example.org"]')).toHaveAttribute('target', '_blank');
    expect(spectator.query('.isy-hauptnavigation-group button[disabled]')).toHaveText('Disabled');
    expect(spectator.query('.isy-hauptnavigation')?.textContent).not.toContain('Hidden');

    const action = spectator
      .queryAll<HTMLButtonElement>('.isy-hauptnavigation-group button')
      .find((button) => button.textContent?.includes('Action'))!;
    spectator.click(action);
    spectator.detectChanges();
    expect(command).toHaveBeenCalledOnce();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes the open navigation on Escape and returns focus to its trigger', () => {
    spectator.setInput('items', [{label: 'Navigation', items: [{label: 'Group', items: [{label: 'Item'}]}]}]);
    const trigger = spectator.query<HTMLButtonElement>('.isy-hauptnavigation-item button')!;
    const focus = spyOn(trigger, 'focus');
    spectator.click(trigger);
    spectator.detectChanges();
    spectator
      .query('.isy-hauptnavigation-panel')!
      .dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
    spectator.detectChanges();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(focus).toHaveBeenCalled();
  });

  it('closes the navigation when focus or a click leaves it', () => {
    spectator.setInput('items', [{label: 'Navigation', items: [{label: 'Group', items: [{label: 'Item'}]}]}]);
    const trigger = spectator.query<HTMLButtonElement>('.isy-hauptnavigation-item button')!;
    spectator.click(trigger);
    spectator.detectChanges();
    spectator
      .query('nav.isy-hauptnavigation')!
      .dispatchEvent(new FocusEvent('focusout', {relatedTarget: document.body}));
    spectator.detectChanges();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    spectator.click(trigger);
    spectator.detectChanges();
    document.body.click();
    spectator.detectChanges();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('should show "Abmelden" as the title of the logout button', () => {
    const logoutButton = spectator.query('#isy-hauptfenster-logout-button') as HTMLElement;
    expect((logoutButton.textContent ?? '').trim()).toEqual('Abmelden');
  });

  it('should call the logout function when the button is clicked', () => {
    const spy = spyOn(component.logoutEvent, 'emit');
    const logoutButton = spectator.query('#isy-hauptfenster-logout-button') as HTMLButtonElement;

    spectator.click(logoutButton);
    expect(spy).toHaveBeenCalledWith(component.userInfo);
  });

  it('should have a hidden linksnavigation by default', () => {
    const linksnavigation = spectator.query('.isy-hauptfenster-linksnavigation');
    expect(linksnavigation).toBeFalsy();
  });

  it('should have a hidden informationsbereich by default', () => {
    const informationsbereich = spectator.query('.isy-hauptfenster-informationsbereich');
    expect(informationsbereich).toBeFalsy();
  });

  it('should use the provided Linksnavigation width', () => {
    const customLinksnavigationWidth = '10%';
    spectator.setInput('linksNavigationWidth', customLinksnavigationWidth);
    spectator.setInput('showLinksnavigation', true);
    spectator.detectChanges();

    const linksnavigation = spectator.query('.isy-hauptfenster-linksnavigation') as HTMLElement;
    expect(linksnavigation.style.width).toEqual(customLinksnavigationWidth);
  });

  it('should use the provided Informationsbereich width', () => {
    const customInformationsbereichWidth = '10%';
    spectator.setInput('informationsbereichWidth', customInformationsbereichWidth);
    spectator.setInput('showInformationsbereich', true);
    spectator.detectChanges();

    const informationsbereich = spectator.query('.isy-hauptfenster-informationsbereich') as HTMLElement;
    expect(informationsbereich.style.width).toEqual(customInformationsbereichWidth);
  });

  it('should not change its Linksnavigation width when collapsed', fakeAsync(() => {
    spectator.setInput('showLinksnavigation', true);
    spectator.detectChanges();

    const linksnavigation = spectator.query('.isy-hauptfenster-linksnavigation') as HTMLElement;
    const collapseButton = linksnavigation.querySelector('button') as HTMLElement;

    spectator.click(collapseButton);
    spectator.detectChanges();
    tick();

    const width = linksnavigation.style.width;

    spectator.setInput('linksNavigationWidth', '20%');
    spectator.detectChanges();
    tick();
    expect(linksnavigation.style.width).toEqual(width);

    spectator.setInput('linksNavigationWidth', '10%');
    spectator.detectChanges();
    tick();
    expect(linksnavigation.style.width).toEqual(width);
  }));

  it('should not change its Informationsbereich width when collapsed', fakeAsync(() => {
    spectator.setInput('showInformationsbereich', true);
    spectator.detectChanges();

    const informationsbereich = spectator.query('.isy-hauptfenster-informationsbereich') as HTMLElement;
    const collapseButton = informationsbereich.querySelector('button') as HTMLElement;

    spectator.click(collapseButton);
    spectator.detectChanges();
    tick();

    const width = informationsbereich.style.width;

    spectator.setInput('informationsbereichWidth', '20%');
    spectator.detectChanges();
    tick();
    expect(informationsbereich.style.width).toEqual(width);

    spectator.setInput('informationsbereichWidth', '10%');
    spectator.detectChanges();
    tick();
    expect(informationsbereich.style.width).toEqual(width);
  }));

  it('should display the linksNavigationTitle when Linksnavigation is shown', () => {
    spectator.setInput('showLinksnavigation', true);
    spectator.setInput('linksNavigationTitle', 'Custom Title');
    spectator.detectChanges();

    const labelElement = spectator.query('.sidebar-nav-title span') as HTMLElement;
    expect(labelElement).toBeTruthy();
    expect(labelElement.textContent).toContain('Custom Title');
  });

  it('updates both sidebar controls and does not render null IDs', () => {
    spectator.setInput({showLinksnavigation: true, showInformationsbereich: true});
    const left = spectator.query<HTMLButtonElement>('.sidebar-nav-header button')!;
    const right = spectator.query<HTMLButtonElement>('.sidebar-info-header button')!;
    expect(spectator.query('[id="null"]')).toBeNull();
    expect(left).toHaveAttribute('type', 'button');
    expect(right).toHaveAttribute('type', 'button');
    expect(left).toHaveAttribute('aria-controls', 'open-links-navigation');
    expect(right).toHaveAttribute('aria-controls', 'open-informationsbereich');
    expect(left).toHaveAttribute('aria-expanded', 'true');
    expect(right).toHaveAttribute('aria-expanded', 'true');
    expect(left.querySelector('kern-icon .kern-icon--chevron-left')).toHaveAttribute('aria-hidden', 'true');
    expect(right.querySelector('kern-icon .kern-icon--chevron-right')).toHaveAttribute('aria-hidden', 'true');

    spectator.click(left);
    spectator.click(right);
    spectator.detectChanges();

    expect(left).toHaveAttribute('aria-expanded', 'false');
    expect(right).toHaveAttribute('aria-expanded', 'false');
    expect(left.querySelector('.kern-icon--chevron-right')).toBeTruthy();
    expect(right.querySelector('.kern-icon--chevron-left')).toBeTruthy();
    expect(spectator.query('#open-links-navigation')).toHaveAttribute('hidden');
    expect(spectator.query('#open-informationsbereich')).toHaveAttribute('hidden');

    spectator.click(left);
    spectator.click(right);
    spectator.detectChanges();

    expect(left).toHaveAttribute('aria-expanded', 'true');
    expect(right).toHaveAttribute('aria-expanded', 'true');
    expect(left.querySelector('.kern-icon--chevron-left')).toBeTruthy();
    expect(right.querySelector('.kern-icon--chevron-right')).toBeTruthy();
    expect(spectator.query('#open-links-navigation')).not.toHaveAttribute('hidden');
    expect(spectator.query('#open-informationsbereich')).not.toHaveAttribute('hidden');
    expect(spectator.query('[id="null"]')).toBeNull();
  });

  it('focuses the real sidebar header and projected content after toggling', fakeAsync(() => {
    spectator.setInput({showLinksnavigation: true, showInformationsbereich: true});
    const left = spectator.query<HTMLButtonElement>('.sidebar-nav-header button')!;
    const right = spectator.query<HTMLButtonElement>('.sidebar-info-header button')!;
    const leftLink = document.createElement('a');
    leftLink.href = '#left';
    const rightButton = document.createElement('button');
    spectator.query('#open-links-navigation')!.appendChild(leftLink);
    spectator.query('#open-informationsbereich')!.appendChild(rightButton);
    const leftHeaderFocus = spyOn(left, 'focus');
    const rightHeaderFocus = spyOn(right, 'focus');
    const leftContentFocus = spyOn(leftLink, 'focus');
    const rightContentFocus = spyOn(rightButton, 'focus');

    spectator.click(left);
    spectator.detectChanges();
    tick();
    expect(leftHeaderFocus).toHaveBeenCalled();
    spectator.click(left);
    spectator.detectChanges();
    tick();
    expect(leftContentFocus).toHaveBeenCalled();

    spectator.click(right);
    spectator.detectChanges();
    tick();
    expect(rightHeaderFocus).toHaveBeenCalled();
    spectator.click(right);
    spectator.detectChanges();
    tick();
    expect(rightContentFocus).toHaveBeenCalled();
  }));

  it('should focus the first focusable element in links navigation header when sidebar is collapsed', fakeAsync(() => {
    const container = document.createElement('div');
    const button = document.createElement('button');
    container.appendChild(button);

    const focusSpy = spyOn(button, 'focus');

    const componentAccess = getComponentAccess();
    componentAccess.linksNavigationHeader = {
      nativeElement: container
    };

    component.collapseSidebar();
    spectator.detectChanges();
    tick();

    expect(component.collapsedLinksnavigation).toBe(true);
    expect(focusSpy).toHaveBeenCalled();
  }));

  it('should focus the first focusable element in links navigation when sidebar is expanded', fakeAsync(() => {
    const container = document.createElement('div');
    const link = document.createElement('a');
    link.href = '#';
    container.appendChild(link);

    const focusSpy = spyOn(link, 'focus');

    const componentAccess = getComponentAccess();
    componentAccess.openLinksNavigation = {
      nativeElement: container
    };

    component.expandSidebar();
    spectator.detectChanges();
    tick();

    expect(component.collapsedLinksnavigation).toBe(false);
    expect(focusSpy).toHaveBeenCalled();
  }));

  it('should focus the first focusable element in information area header when information area is collapsed', fakeAsync(() => {
    const container = document.createElement('div');
    const button = document.createElement('button');
    container.appendChild(button);

    const focusSpy = spyOn(button, 'focus');

    const componentAccess = getComponentAccess();
    componentAccess.informationsbereichHeader = {
      nativeElement: container
    };

    component.collapseInformationsbereich();
    spectator.detectChanges();
    tick();

    expect(component.collapsedInformationsbereich).toBe(true);
    expect(focusSpy).toHaveBeenCalled();
  }));

  it('should focus the first focusable element in information area when information area is expanded', fakeAsync(() => {
    const container = document.createElement('div');
    const input = document.createElement('input');
    container.appendChild(input);

    const focusSpy = spyOn(input, 'focus');

    const componentAccess = getComponentAccess();
    componentAccess.openInformationsbereich = {
      nativeElement: container
    };

    component.expandInformationsbereich();
    spectator.detectChanges();
    tick();

    expect(component.collapsedInformationsbereich).toBe(false);
    expect(focusSpy).toHaveBeenCalled();
  }));

  it('banner landmark/tag should be available', () => {
    expect(spectator.query('header')).not.toBeNull();
  });

  it('main landmark/tag should be available', () => {
    expect(spectator.query('main')).not.toBeNull();
  });

  it('nav landmark/tag should be available', () => {
    expect(spectator.query('nav')).not.toBeNull();
  });

  it('aside (linksnavigation) landmark/tag should be available', () => {
    spectator.setInput('showLinksnavigation', true);
    spectator.detectChanges();

    expect(spectator.query('.isy-hauptfenster-linksnavigation')).not.toBeNull();
  });

  it('aside (informationsbereich) landmark/tag should be available', () => {
    spectator.setInput('showInformationsbereich', true);
    spectator.detectChanges();

    expect(spectator.query('.isy-hauptfenster-informationsbereich')).not.toBeNull();
  });
});

describe('Integration Test: HauptfensterComponent', () => {
  let spectator: Spectator<HauptfensterComponent>;

  const createComponent = createComponentFactory({
    component: HauptfensterComponent,
    providers: [
      provideRouter([]),
      {
        provide: BrowserVersionService,
        useValue: {
          checkCurrentBrowser: (): BrowserSupportCheckResult => ({
            supported: true,
            supportedBrowsers: [
              {
                label: 'Google Chrome',
                minimumVersion: '112'
              }
            ]
          })
        }
      }
    ]
  });

  /**
   * Returns the element matching the specified selector.
   * @param selector The CSS selector of the requested element.
   * @returns The matching HTML element.
   * @throws {Error} If no matching element can be found.
   */
  const getRequiredElement = (selector: string): HTMLElement => {
    const element = spectator.query(selector);

    if (!element) {
      throw new Error(`Element "${selector}" was not found.`);
    }

    return element as HTMLElement;
  };

  beforeEach(() => {
    spectator = createComponent();
  });

  it('should display custom title if titel input is used', () => {
    const customTitle = 'Custom Title';

    spectator = createComponent({
      props: {
        title: customTitle
      }
    });

    const titelzeileEl = spectator.query('.isy-hauptfenster-titelzeile') as HTMLElement;

    expect((titelzeileEl.textContent ?? '').trim()).toEqual(customTitle);
  });

  it('should have outlined style when outlinedLogoutButton is true', () => {
    spectator = createComponent({
      props: {
        outlinedLogoutButton: true
      }
    });

    const logoutButton = spectator.query('#isy-hauptfenster-logout-button') as HTMLButtonElement;

    expect(logoutButton).toHaveClass('kern-btn--secondary');
  });

  it('should not have outlined style when outlinedLogoutButton is false', () => {
    spectator = createComponent({
      props: {
        outlinedLogoutButton: false
      }
    });

    const logoutButton = spectator.query('#isy-hauptfenster-logout-button') as HTMLButtonElement;

    expect(logoutButton).toHaveClass('kern-btn--primary');
  });
});
