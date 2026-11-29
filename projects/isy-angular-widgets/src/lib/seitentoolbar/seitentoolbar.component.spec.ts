import {createComponentFactory, Spectator} from '@ngneat/spectator/vitest';
import {ChangeDetectionStrategy, Component} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {provideRouter, Router} from '@angular/router';
import {WidgetsConfigService} from '../i18n/widgets-config.service';
import {SeitentoolbarComponent} from './seitentoolbar.component';
import {expect, vi} from 'vitest';

@Component({
  standalone: true,
  imports: [SeitentoolbarComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <isy-seiten-toolbar [showSidebar]="showSidebar">
      <span middle>Middle content</span>
      <span right>Right content</span>
    </isy-seiten-toolbar>
  `
})
class SeitentoolbarHostComponent {
  showSidebar = true;
}

describe('SeitentoolbarComponent', () => {
  let spectator: Spectator<SeitentoolbarComponent>;
  let component: SeitentoolbarComponent;
  let mockRouter: Router;
  let configService: WidgetsConfigService;

  const createComponent = createComponentFactory({
    component: SeitentoolbarComponent,
    providers: [provideRouter([])]
  });

  beforeEach(() => {
    spectator = createComponent();
    component = spectator.component;
    mockRouter = spectator.inject(Router);
    configService = spectator.inject(WidgetsConfigService);
  });

  /**
   * Returns a required element from the rendered component.
   * @param selector The CSS selector of the required element.
   * @returns The matching element.
   */
  function getRequiredElement<T extends Element>(selector: string): T {
    const element = spectator.query<T>(selector);

    if (!element) {
      throw new Error(`Element "${selector}" was not found.`);
    }

    return element;
  }

  /**
   * Returns the text used as the home button's accessible name.
   * @returns The accessible label.
   */
  function getAccessibleLabel(): string | undefined {
    return getRequiredElement<HTMLButtonElement>('.isy-seiten-toolbar-home-button button')
      .querySelector('.isy-seiten-toolbar-accessible-label')
      ?.textContent?.trim();
  }

  it('should create', () => {
    expect(spectator).toBeTruthy();
    expect(component).toBeTruthy();
  });

  it('should display the Seitentoolbar when showSidebar is true', () => {
    spectator.setInput('showSidebar', true);

    expect(spectator.query('.isy-seiten-toolbar-left')).toExist();
  });

  it('should not display the Seitentoolbar when showSidebar is false', () => {
    spectator.setInput('showSidebar', false);

    expect(spectator.query('.isy-seiten-toolbar-left')).not.toExist();
  });

  it('should display the sidebarHomeButtonLabel input value', () => {
    const testLabel = 'Home';

    spectator.setInput({
      showSidebar: true,
      sidebarHomeButtonLabel: testLabel
    });

    const labelElement = getRequiredElement<HTMLElement>('.isy-seiten-toolbar-home-label');

    expect(labelElement.textContent?.trim()).toBe(testLabel);
  });

  it('should use the sidebarHomeButtonAriaLabel as accessible label', () => {
    const testAriaLabel = 'Navigate to Home';

    spectator.setInput({
      showSidebar: true,
      sidebarHomeButtonLabel: 'Home',
      sidebarHomeButtonAriaLabel: testAriaLabel
    });

    expect(getAccessibleLabel()).toBe(testAriaLabel);
    expect(getRequiredElement('.isy-seiten-toolbar-home-label').getAttribute('aria-hidden')).toBe('true');
  });

  it('updates the accessible name and retains it across renders', async () => {
    spectator.setInput({showSidebar: true, sidebarHomeButtonLabel: 'Home', sidebarHomeButtonAriaLabel: 'First'});
    await spectator.fixture.whenStable();
    spectator.detectChanges();
    expect(getAccessibleLabel()).toBe('First');

    spectator.setInput('sidebarHomeButtonAriaLabel', 'Second');
    await spectator.fixture.whenStable();
    spectator.detectChanges();
    expect(getAccessibleLabel()).toBe('Second');
  });

  it('should prefer sidebarHomeButtonAriaLabel over all fallback values', () => {
    configService.setTranslation({
      seitentoolbar: {
        back: 'Configured translation'
      }
    });

    spectator.setInput({
      showSidebar: true,
      sidebarHomeButtonLabel: 'Visible label',
      sidebarHomeButtonAriaLabel: 'Accessible label'
    });

    expect(getAccessibleLabel()).toBe('Accessible label');
  });

  it('should use sidebarHomeButtonLabel as accessible label fallback', () => {
    configService.setTranslation({
      seitentoolbar: {
        back: 'Configured translation'
      }
    });

    spectator.setInput({
      showSidebar: true,
      sidebarHomeButtonLabel: 'Back to home',
      sidebarHomeButtonAriaLabel: undefined
    });

    expect(getAccessibleLabel()).toBe('Back to home');
  });

  it('should use the default translation as accessible label fallback', () => {
    spectator.setInput({
      showSidebar: true,
      sidebarHomeButtonLabel: undefined,
      sidebarHomeButtonAriaLabel: undefined
    });

    expect(getAccessibleLabel()).toBe('Zurück zur Übersicht');
  });

  it('should use a custom translation as accessible label fallback', () => {
    configService.setTranslation({
      seitentoolbar: {
        back: 'Back to overview'
      }
    });

    spectator.setInput({
      showSidebar: true,
      sidebarHomeButtonLabel: undefined,
      sidebarHomeButtonAriaLabel: undefined
    });

    expect(getAccessibleLabel()).toBe('Back to overview');
  });

  it('should transform the empty responsive attribute value to true', () => {
    spectator.fixture.componentRef.setInput('responsive', '');
    spectator.detectChanges();

    expect(component.responsive).toBe(true);
  });

  it('should transform the string value false to false', () => {
    spectator.fixture.componentRef.setInput('responsive', 'false');
    spectator.detectChanges();

    expect(component.responsive).toBe(false);
  });

  it('should add the responsive CSS class when responsive is true', () => {
    spectator.setInput({
      showSidebar: true,
      responsive: true
    });

    const toolbarElement = getRequiredElement<HTMLElement>('.isy-seiten-toolbar');

    expect(toolbarElement.classList.contains('isy-seiten-toolbar-responsive')).toBe(true);
  });

  it('should not add the responsive CSS class when responsive is false', () => {
    spectator.setInput({
      showSidebar: true,
      responsive: false
    });

    const toolbarElement = getRequiredElement<HTMLElement>('.isy-seiten-toolbar');

    expect(toolbarElement.classList.contains('isy-seiten-toolbar-responsive')).toBe(false);
  });

  it('should render the home button with an icon', () => {
    spectator.setInput('showSidebar', true);

    const iconElement = getRequiredElement<HTMLElement>('.kern-icon');

    expect(iconElement.classList.contains('kern-icon--arrow-back')).toBe(true);
    expect(iconElement.getAttribute('aria-hidden')).toBe('true');
  });

  it('should keep an accessible label when responsive is enabled', () => {
    spectator.setInput({
      showSidebar: true,
      responsive: true,
      sidebarHomeButtonLabel: 'Zurück',
      sidebarHomeButtonAriaLabel: 'Zurück zur Übersicht'
    });

    expect(getAccessibleLabel()).toBe('Zurück zur Übersicht');
  });

  it('should navigate home when navigateHome is called', async () => {
    const navigateSpy = vi.spyOn(mockRouter, 'navigate').mockResolvedValue(true);

    await component.navigateHome();

    expect(navigateSpy).toHaveBeenCalledWith([component.sidebarHomeRoute]);
  });

  it('should navigate to the configured route when navigateHome is called', async () => {
    const testRoute = '/custom-home';
    spectator.setInput('sidebarHomeRoute', testRoute);

    const navigateSpy = vi.spyOn(mockRouter, 'navigate').mockResolvedValue(true);

    await component.navigateHome();

    expect(navigateSpy).toHaveBeenCalledWith([testRoute]);
  });

  it('should navigate to the configured route when the home button is clicked', async () => {
    const testRoute = '/custom-home';

    const navigateSpy = vi.spyOn(mockRouter, 'navigate').mockResolvedValue(true);

    spectator.setInput({
      showSidebar: true,
      sidebarHomeRoute: testRoute
    });

    spectator.click('.isy-seiten-toolbar-home-button button');
    await spectator.fixture.whenStable();

    expect(navigateSpy).toHaveBeenCalledWith([testRoute]);
  });
});

describe('Seitentoolbar projection', () => {
  it('keeps projected content in its slots after the toolbar is hidden and shown', () => {
    TestBed.configureTestingModule({imports: [SeitentoolbarHostComponent], providers: [provideRouter([])]});
    const fixture = TestBed.createComponent(SeitentoolbarHostComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.isy-seiten-toolbar-middle').textContent).toContain('Middle content');
    expect(fixture.nativeElement.querySelector('.isy-seiten-toolbar-right').textContent).toContain('Right content');
    expect(fixture.nativeElement.querySelector('[role="toolbar"]')).toBeNull();

    fixture.componentInstance.showSidebar = false;
    fixture.changeDetectorRef.detectChanges();
    expect(fixture.nativeElement.querySelector('.isy-seiten-toolbar')).toBeNull();

    fixture.componentInstance.showSidebar = true;
    fixture.changeDetectorRef.detectChanges();
    expect(fixture.nativeElement.querySelector('.isy-seiten-toolbar-middle').textContent).toContain('Middle content');
    expect(fixture.nativeElement.querySelector('.isy-seiten-toolbar-right').textContent).toContain('Right content');
  });
});
