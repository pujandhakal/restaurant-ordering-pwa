import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  Output,
  ViewChild,
} from '@angular/core';
import { ButtonModule } from 'primeng/button';

let nextId = 0;

/**
 * Asks before a destructive action. Built on the native modal <dialog>: the browser traps focus,
 * makes the page behind it inert, closes on Escape and returns focus to the button that opened it.
 * The safe choice comes first, so it has initial focus; a click on the backdrop also cancels.
 */
@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [ButtonModule],
  templateUrl: './confirm-dialog.component.html',
  styleUrls: ['./confirm-dialog.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialogComponent {
  @Input() heading = '';
  @Input() message = '';
  @Input() acceptLabel = 'Confirm';
  @Input() rejectLabel = 'Cancel';
  /** PrimeIcons class for the accept button. */
  @Input() acceptIcon = 'pi pi-check';
  @Output() readonly confirmed = new EventEmitter<void>();

  @ViewChild('dialog', { static: true }) private readonly dialogRef?: ElementRef<HTMLDialogElement>;

  readonly id = `confirm-dialog-${++nextId}`;

  open(): void {
    const dialog = this.dialogRef?.nativeElement;
    if (dialog && !dialog.open) {
      dialog.returnValue = '';
      dialog.showModal();
    }
  }

  /** The form's buttons set `returnValue`; Escape and the backdrop leave it empty. */
  onClose(): void {
    if (this.dialogRef?.nativeElement.returnValue === 'confirm') {
      this.confirmed.emit();
    }
  }

  /**
   * A click on the dialog element itself (not its content) is a click on the backdrop. Keyboard
   * users have Escape, which the browser handles.
   */
  @HostListener('click', ['$event'])
  onClick(event: MouseEvent): void {
    const dialog = this.dialogRef?.nativeElement;
    if (dialog && event.target === dialog) {
      dialog.close('');
    }
  }
}
