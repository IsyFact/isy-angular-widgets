import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  HostListener,
  inject,
  Injector,
  OnDestroy,
  viewChild
} from '@angular/core';
import {CdkDrag, CdkDragHandle} from '@angular/cdk/drag-drop';
import {KernIcon, KernTitle} from '@kern-ux-annex/kern-angular-kit';
import {InputCharDialogComponent} from '../input-char-dialog/input-char-dialog.component';
import {CharacterService} from '../../services/character.service';
import {WidgetsConfigService} from '../../../i18n/widgets-config.service';
import {InputCharPickerService} from '../../services/input-char-picker.service';
import type {InputCharSelection} from '../../model/model';

@Component({
  standalone: true,
  selector: 'isy-input-char-picker-host',
  templateUrl: './input-char-picker-host.component.html',
  styleUrls: ['./input-char-picker-host.component.scss'],
  imports: [CdkDrag, CdkDragHandle, InputCharDialogComponent, KernIcon, KernTitle],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class InputCharPickerHostComponent implements OnDestroy {
  readonly pickerService = inject(InputCharPickerService);

  readonly configService = inject(WidgetsConfigService);

  private readonly charService = inject(CharacterService);

  private readonly injector = inject(Injector);

  private triggerCheckTimer?: ReturnType<typeof setTimeout>;

  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');

  private readonly drag = viewChild(CdkDrag);

  private wasVisible = false;

  private openModal?: boolean;

  constructor() {
    afterRenderEffect({
      mixedReadWrite: () => {
        const dialog = this.dialog()?.nativeElement;
        const state = this.pickerService.state();
        const visible = this.pickerService.visible();

        if (visible && state && dialog) {
          if (dialog.open && this.openModal !== state.modal) {
            dialog.close();
          }
          if (!dialog.open) {
            this.drag()?.reset();
            dialog.style.width = state.width;
            dialog.style.height = state.height;
            if (state.modal) {
              dialog.showModal();
            } else {
              dialog.show();
            }
            this.openModal = state.modal;
          }
          this.wasVisible = true;
        } else if (!visible && this.wasVisible) {
          this.onDialogClose();
        }
      }
    });
  }

  readonly allCharacters = computed(() => {
    const state = this.pickerService.state();

    if (!state) {
      return [];
    }

    return this.charService.getCharactersByDataType(state.datentyp);
  });

  @HostListener('document:click')
  onDocumentClick(): void {
    if (!this.pickerService.visible()) {
      return;
    }

    if (this.triggerCheckTimer) {
      clearTimeout(this.triggerCheckTimer);
    }

    this.triggerCheckTimer = setTimeout(() => {
      this.triggerCheckTimer = undefined;
      this.closeWhenTriggerIsUnavailable();
    });
  }

  ngOnDestroy(): void {
    if (this.triggerCheckTimer) {
      clearTimeout(this.triggerCheckTimer);
      this.triggerCheckTimer = undefined;
    }
  }

  updateSelection(selection: InputCharSelection | undefined): void {
    this.pickerService.updateSelection(selection);
  }

  updateSelectedCharacter(zeichen: string | undefined): void {
    this.pickerService.updateSelectedCharacter(zeichen);
  }

  insertCharacter(zeichen: string): void {
    this.pickerService.insertCharacter(zeichen);
  }

  onDialogClose(): void {
    const state = this.pickerService.state();
    const triggerElement = this.pickerService.getTriggerElement();

    this.wasVisible = false;
    this.openModal = undefined;
    const dialog = this.dialog()?.nativeElement;
    if (dialog?.open) {
      dialog.close();
    }
    this.pickerService.close();

    if (triggerElement && this.isElementAvailable(triggerElement) && !this.isDisabledButton(triggerElement)) {
      afterNextRender({write: () => triggerElement.focus()}, {injector: this.injector});
    }

    this.pickerService.finishClose(state);
  }

  onDialogKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape') {
      return;
    }
    event.preventDefault();
    if (this.pickerService.state()?.closeOnEscape) {
      this.onDialogClose();
    }
  }

  onDialogCancel(event: Event): void {
    event.preventDefault();
    if (this.pickerService.state()?.closeOnEscape) {
      this.onDialogClose();
    }
  }

  onBackdropClick(event: MouseEvent): void {
    const state = this.pickerService.state();
    const dialog = event.currentTarget;
    if (!(dialog instanceof HTMLDialogElement) || event.target !== dialog || !state?.modal || !state.dismissableMask) {
      return;
    }
    const bounds = dialog.getBoundingClientRect();
    if (
      event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top ||
      event.clientY > bounds.bottom
    ) {
      this.onDialogClose();
    }
  }

  private closeWhenTriggerIsUnavailable(): void {
    const triggerElement = this.pickerService.getTriggerElement();

    if (triggerElement && this.isElementAvailable(triggerElement)) {
      return;
    }

    const state = this.pickerService.state();

    this.pickerService.close();
    this.pickerService.finishClose(state);
  }

  private isElementAvailable(element: HTMLElement): boolean {
    return (
      element.isConnected && element.getClientRects().length > 0 && getComputedStyle(element).visibility !== 'hidden'
    );
  }

  private isDisabledButton(element: HTMLElement): boolean {
    return element instanceof HTMLButtonElement && element.disabled;
  }
}
