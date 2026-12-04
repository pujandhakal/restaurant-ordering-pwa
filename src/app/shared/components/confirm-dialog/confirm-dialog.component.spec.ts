import { Component, ViewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConfirmDialogComponent } from './confirm-dialog.component';

@Component({
  standalone: true,
  imports: [ConfirmDialogComponent],
  template: `
    <button type="button" id="opener" (click)="dialog.open()">Clear</button>
    <app-confirm-dialog
      #dialog
      heading="Clear your cart?"
      message="Every item will be removed."
      acceptLabel="Clear cart"
      rejectLabel="Keep items"
      (confirmed)="confirmed = confirmed + 1"
    ></app-confirm-dialog>
  `,
})
class HostComponent {
  @ViewChild('dialog') dialog?: ConfirmDialogComponent;
  confirmed = 0;
}

describe('ConfirmDialogComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  const el = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const dialog = (): HTMLDialogElement => el().querySelector('dialog') as HTMLDialogElement;
  const button = (testId: string): HTMLButtonElement =>
    el().querySelector(`[data-testid="${testId}"]`) as HTMLButtonElement;

  beforeEach(() => {
    fixture = TestBed.createComponent(HostComponent);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
  });

  afterEach(() => {
    if (dialog().open) {
      dialog().close();
    }
    (fixture.nativeElement as HTMLElement).remove();
  });

  /** The dialog's `close` event fires in a later task; resolves once it has been handled. */
  const closed = (): Promise<void> =>
    new Promise((resolve) => dialog().addEventListener('close', () => resolve(), { once: true }));

  function open(): void {
    el().querySelector<HTMLButtonElement>('#opener')?.click();
  }

  it('should open as a labelled modal with the safe choice focused', () => {
    expect(dialog().open).toBeFalse();
    open();

    expect(dialog().open).toBeTrue();
    expect(dialog().matches(':modal')).toBeTrue();
    const labelId = dialog().getAttribute('aria-labelledby') ?? '';
    expect(document.getElementById(labelId)?.textContent).toBe('Clear your cart?');
    expect(document.activeElement).toBe(button('confirm-reject'));
    expect(button('confirm-accept').textContent).toContain('Clear cart');
  });

  it('should emit only when the action is confirmed', async () => {
    open();
    let done = closed();
    button('confirm-reject').click();
    await done;
    expect(dialog().open).toBeFalse();
    expect(fixture.componentInstance.confirmed).toBe(0);

    open();
    done = closed();
    button('confirm-accept').click();
    await done;
    expect(dialog().open).toBeFalse();
    expect(fixture.componentInstance.confirmed).toBe(1);
  });

  it('should cancel on Escape and on a backdrop click', async () => {
    open();
    let done = closed();
    dialog().close(); // Escape closes the dialog without a return value
    await done;
    expect(fixture.componentInstance.confirmed).toBe(0);

    open();
    done = closed();
    dialog().dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await done;
    expect(dialog().open).toBeFalse();
    expect(fixture.componentInstance.confirmed).toBe(0);
  });

  it('should ignore clicks inside the panel and repeated opens', () => {
    open();
    open();
    el().querySelector<HTMLElement>('.dialog__message')?.click();

    expect(dialog().open).toBeTrue();
  });
});
