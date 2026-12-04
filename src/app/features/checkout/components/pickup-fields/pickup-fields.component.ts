import { NgFor, NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  inject,
  Input,
  OnDestroy,
  OnInit,
} from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { Restaurant } from '@domain/models';
import { FieldErrorPipe } from '@shared/pipes/field-error.pipe';
import { merge, Subject, takeUntil } from 'rxjs';

import { CHECKOUT_MESSAGES, PickupForm } from '../../forms/checkout-form';
import { FormFieldComponent } from '../form-field/form-field.component';

export interface PickupSlotOption {
  readonly value: string;
  readonly label: string;
}

export interface PickupSlotGroup {
  readonly label: string;
  readonly slots: readonly PickupSlotOption[];
}

export interface PickupView {
  readonly asapAvailable: boolean;
  readonly groups: readonly PickupSlotGroup[];
  readonly slotValues: ReadonlySet<string>;
}

/** Where and when to collect a pickup order: ASAP (while open) or a scheduled time. */
@Component({
  selector: 'app-pickup-fields',
  standalone: true,
  imports: [NgIf, NgFor, ReactiveFormsModule, FieldErrorPipe, FormFieldComponent],
  templateUrl: './pickup-fields.component.html',
  styleUrls: ['./pickup-fields.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PickupFieldsComponent implements OnInit, OnDestroy {
  @Input() group!: PickupForm;
  @Input() restaurant!: Restaurant;
  @Input() pickup: PickupView | null = null;
  @Input() submitted = false;

  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroy$ = new Subject<void>();

  readonly messages = CHECKOUT_MESSAGES;

  get isScheduled(): boolean {
    return this.group.controls.when.value === 'scheduled';
  }

  get noSlots(): boolean {
    return this.pickup !== null && this.pickup.groups.length === 0;
  }

  /** The page may change these controls (e.g. ASAP is unavailable while closed). */
  ngOnInit(): void {
    merge(this.group.valueChanges, this.group.statusChanges)
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.cdr.markForCheck());
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  trackByLabel(_index: number, group: PickupSlotGroup): string {
    return group.label;
  }

  trackByValue(_index: number, slot: PickupSlotOption): string {
    return slot.value;
  }
}
