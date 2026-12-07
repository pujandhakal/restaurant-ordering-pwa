import { AsyncPipe, DOCUMENT, formatDate, NgFor, NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  inject,
  LOCALE_ID,
  OnDestroy,
  OnInit,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CLOCK } from '@core/config/platform.tokens';
import { NotificationService } from '@core/services/notification.service';
import { StorageService } from '@core/services/storage.service';
import {
  CartLineView,
  CheckoutDetails,
  FulfilmentType,
  PriceBreakdown,
  Restaurant,
} from '@domain/models';
import { CartStore } from '@domain/state/cart.store';
import { LoadStatus, MenuStore } from '@domain/state/menu.store';
import { OrderStore } from '@domain/state/order.store';
import { getOpenStatus } from '@domain/utils/opening-hours';
import { OrderPlacementError } from '@domain/utils/order-validation';
import { getPickupSlots } from '@domain/utils/pickup-slots';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { OrderSummaryComponent } from '@shared/components/order-summary/order-summary.component';
import { SkeletonCardComponent } from '@shared/components/skeleton-card/skeleton-card.component';
import { StickyActionBarComponent } from '@shared/components/sticky-action-bar/sticky-action-bar.component';
import { FieldErrorPipe } from '@shared/pipes/field-error.pipe';
import { MoneyPipe } from '@shared/pipes/money.pipe';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputTextareaModule } from 'primeng/inputtextarea';
import {
  BehaviorSubject,
  combineLatest,
  debounceTime,
  distinctUntilChanged,
  map,
  Observable,
  shareReplay,
  startWith,
  Subject,
  takeUntil,
} from 'rxjs';

import { CheckoutEntriesComponent } from '../../components/checkout-entries/checkout-entries.component';
import {
  CheckoutStep,
  CheckoutStepsComponent,
} from '../../components/checkout-steps/checkout-steps.component';
import { CheckoutReviewComponent } from '../../components/checkout-review/checkout-review.component';
import { FormFieldComponent } from '../../components/form-field/form-field.component';
import {
  PickupFieldsComponent,
  PickupSlotOption,
  PickupView,
} from '../../components/pickup-fields/pickup-fields.component';
import {
  applyFulfilmentType,
  applyPickupWhen,
  CHECKOUT_LIMITS,
  CHECKOUT_MESSAGES,
  createCheckoutForm,
  isCheckoutDraft,
  toCheckoutDetails,
} from '../../forms/checkout-form';
import {
  CHECKOUT_DRAFT_KEY,
  CHECKOUT_STEP_TITLES,
  CHECKOUT_STEPS,
  CheckoutStepId,
  furthestStep,
  isStepValid,
  stepIndex,
  toCheckoutStep,
} from '../../forms/checkout-progress';
import { describeOrderError } from '../../order-error-message';

const DRAFT_SAVE_DEBOUNCE_MS = 400;

interface FulfilmentOption {
  readonly value: FulfilmentType;
  readonly label: string;
  readonly icon: string;
}

interface CheckoutContent {
  readonly lines: readonly CartLineView[];
  readonly pricing: PriceBreakdown;
  readonly restaurant: Restaurant;
}

export interface CheckoutViewModel {
  readonly status: LoadStatus;
  readonly isPlacing: boolean;
  readonly fulfilmentType: FulfilmentType;
  readonly step: CheckoutStepId;
  readonly steps: readonly CheckoutStep[];
  /** What was entered so far, for the review step. */
  readonly details: CheckoutDetails | null;
  /** Label of the button that leaves this step. */
  readonly submitLabel: string;
  readonly content: CheckoutContent | null;
  readonly pickup: PickupView | null;
}

/**
 * Checkout (journey steps 10–14), one page per step: details, delivery or pickup, payment, review and
 * place order. The step comes from the URL (`/checkout/<step>`); the form lives across all of them.
 */
@Component({
  selector: 'app-checkout-page',
  standalone: true,
  imports: [
    AsyncPipe,
    NgIf,
    NgFor,
    ReactiveFormsModule,
    RouterLink,
    ButtonModule,
    InputTextModule,
    InputTextareaModule,
    EmptyStateComponent,
    OrderSummaryComponent,
    SkeletonCardComponent,
    FieldErrorPipe,
    MoneyPipe,
    StickyActionBarComponent,
    CheckoutEntriesComponent,
    CheckoutStepsComponent,
    CheckoutReviewComponent,
    FormFieldComponent,
    PickupFieldsComponent,
  ],
  templateUrl: './checkout-page.component.html',
  styleUrls: ['./checkout-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckoutPageComponent implements OnInit, OnDestroy {
  private readonly cart = inject(CartStore);
  private readonly menu = inject(MenuStore);
  private readonly orders = inject(OrderStore);
  private readonly storage = inject(StorageService);
  private readonly notifications = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly clock = inject(CLOCK);
  private readonly locale = inject(LOCALE_ID);
  private readonly document = inject(DOCUMENT);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroy$ = new Subject<void>();
  /** Re-computes pickup times (e.g. after the chosen one has passed). */
  private readonly refreshSlots$ = new BehaviorSubject<void>(undefined);
  private readonly step$ = new BehaviorSubject<CheckoutStepId>('details');
  /** Steps the customer tried to leave: every invalid field on them shows its error. */
  private readonly attempted = new Set<CheckoutStepId>();
  /** Index of the furthest step opened so far. */
  private furthestVisited = 0;
  /** Changing an answer from the review: "continue" returns there, not to the next step. */
  private editing = false;

  readonly form = createCheckoutForm(inject(NonNullableFormBuilder));
  /** Stable control references for the template. */
  readonly c = {
    ...this.form.controls.customer.controls,
    ...this.form.controls.address.controls,
    ...this.form.controls.pickup.controls,
    fulfilmentType: this.form.controls.fulfilmentType,
  };
  readonly titles = CHECKOUT_STEP_TITLES;
  readonly messages = CHECKOUT_MESSAGES;
  readonly limits = CHECKOUT_LIMITS;
  readonly skeletons = [0, 1];
  readonly fulfilmentOptions: readonly FulfilmentOption[] = [
    { label: 'Delivery', value: 'delivery', icon: 'pi pi-truck' },
    { label: 'Pickup', value: 'pickup', icon: 'pi pi-shopping-bag' },
  ];
  /** Announced to screen readers when an attempt to continue finds errors. */
  errorAnnouncement = '';

  private readonly pickupView$: Observable<PickupView> = combineLatest([
    this.menu.restaurant$,
    this.refreshSlots$,
  ]).pipe(
    map(([restaurant]) => this.toPickupView(restaurant)),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  private readonly progress$ = combineLatest([
    this.step$,
    this.form.statusChanges.pipe(startWith(this.form.status)),
  ]).pipe(
    map(([step]) => ({
      step,
      steps: this.toSteps(step),
      details: step === 'review' ? toCheckoutDetails(this.form.getRawValue()) : null,
      submitLabel: this.submitLabel(step),
    })),
  );

  readonly vm$: Observable<CheckoutViewModel> = combineLatest([
    this.menu.status$,
    this.orders.isPlacing$,
    this.cart.fulfilmentType$,
    this.progress$,
    combineLatest([this.cart.lineViews$, this.cart.pricing$, this.menu.restaurant$]).pipe(
      map(([lines, pricing, restaurant]) => ({ lines, pricing, restaurant })),
      startWith(null),
    ),
    this.pickupView$.pipe(startWith(null)),
  ]).pipe(
    map(([status, isPlacing, fulfilmentType, progress, content, pickup]) => ({
      ...progress,
      status,
      isPlacing,
      fulfilmentType,
      content,
      pickup,
    })),
  );

  get submitted(): boolean {
    return this.attempted.has(this.step$.value);
  }

  ngOnInit(): void {
    this.restoreDraft();
    this.syncFulfilmentType();

    this.route.paramMap
      .pipe(
        map((params) => toCheckoutStep(params.get('step')) ?? 'details'),
        takeUntil(this.destroy$),
      )
      .subscribe((step) => this.showStep(step));

    this.c.when.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => applyPickupWhen(this.form.controls.pickup));

    // ASAP needs the kitchen to be open; a restored slot must still be on offer.
    this.pickupView$.pipe(takeUntil(this.destroy$)).subscribe((pickup) => {
      if (!pickup.asapAvailable && this.c.when.value === 'asap') {
        this.c.when.setValue('scheduled');
      }
      if (this.c.slot.value && !pickup.slotValues.has(this.c.slot.value)) {
        this.c.slot.setValue('');
      }
      this.returnToIncompleteStep();
    });

    this.form.valueChanges
      .pipe(debounceTime(DRAFT_SAVE_DEBOUNCE_MS), takeUntil(this.destroy$))
      .subscribe(() => this.saveDraft());
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /** The main button (and Enter in a field): on to the next step, or place the order from the last. */
  submit(): void {
    const step = this.step$.value;
    if (step === 'review') {
      this.placeOrder();
      return;
    }
    this.attempted.add(step);
    if (!isStepValid(this.form, step)) {
      this.reportErrors();
      return;
    }
    this.goToStep(this.editing ? 'review' : CHECKOUT_STEPS[stepIndex(step) + 1]);
  }

  goToStep(step: CheckoutStepId): void {
    this.saveDraft(); // the route guard checks the earlier steps against it
    void this.router.navigate(['/checkout', step]);
  }

  /** "Edit" on the review. */
  editStep(step: CheckoutStepId): void {
    this.editing = true;
    this.goToStep(step);
  }

  /**
   * One step back (the cart before the first), or to the review while editing from there. Not the
   * browser history: after jumping between steps, its last entry may be a later step.
   */
  goBack(): void {
    const index = stepIndex(this.step$.value);
    const previous = this.editing ? 'review' : CHECKOUT_STEPS[index - 1];
    this.saveDraft();
    void this.router.navigate(previous ? ['/checkout', previous] : ['/cart'], {
      replaceUrl: true,
    });
  }

  placeOrder(): void {
    if (this.orders.isPlacingNow) {
      return; // double-submit protection (the store rejects it too)
    }
    if (this.form.invalid) {
      this.returnToIncompleteStep();
      return;
    }
    this.orders
      .placeOrder(toCheckoutDetails(this.form.getRawValue()))
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (order) => {
          this.storage.remove(CHECKOUT_DRAFT_KEY);
          // Replace the checkout in history: "back" from the confirmation must not resubmit.
          void this.router.navigate(['/orders', order.id], { replaceUrl: true });
        },
        error: (error: unknown) => this.handlePlacementError(error),
      });
  }

  retry(): void {
    this.menu.load();
  }

  trackByValue(_index: number, option: { readonly value: string }): string {
    return option.value;
  }

  trackByIndex(index: number): number {
    return index;
  }

  private showStep(step: CheckoutStepId): void {
    this.furthestVisited = Math.max(this.furthestVisited, stepIndex(step));
    if (step === 'review') {
      this.editing = false;
    }
    this.errorAnnouncement = '';
    this.step$.next(step);
  }

  /** An earlier answer stopped being valid (e.g. the pickup time has passed): ask for it again. */
  private returnToIncompleteStep(): void {
    const step = furthestStep(this.form);
    if (stepIndex(step) < stepIndex(this.step$.value)) {
      this.attempted.add(step);
      this.editStep(step);
    }
  }

  private saveDraft(): void {
    this.storage.write(CHECKOUT_DRAFT_KEY, this.form.getRawValue());
  }

  private restoreDraft(): void {
    const draft = this.storage.read(CHECKOUT_DRAFT_KEY, isCheckoutDraft);
    if (draft) {
      this.form.patchValue(draft, { emitEvent: false });
    }
  }

  /** The cart owns the fulfilment type (it prices the delivery fee); the form mirrors it. */
  private syncFulfilmentType(): void {
    const apply = (type: FulfilmentType): void => {
      this.c.fulfilmentType.setValue(type, { emitEvent: false });
      applyFulfilmentType(this.form, type);
    };
    apply(this.cart.currentState.fulfilmentType);

    this.c.fulfilmentType.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((type) => this.cart.setFulfilmentType(type));
    this.cart.fulfilmentType$
      .pipe(distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe((type) => apply(type));
  }

  /** Shows every error, announces the count and moves focus to the first invalid field. */
  private reportErrors(): void {
    this.cdr.detectChanges();
    const invalid = Array.from(
      this.document.querySelectorAll<HTMLElement>('app-checkout-page [aria-invalid="true"]'),
    );
    const count = invalid.length;
    this.errorAnnouncement = `${count} ${count === 1 ? 'field needs' : 'fields need'} attention.`;
    invalid[0]?.scrollIntoView({ block: 'center' });
    invalid[0]?.focus({ preventScroll: true });
    this.cdr.markForCheck();
  }

  private handlePlacementError(error: unknown): void {
    if (error instanceof OrderPlacementError && error.code === 'INVALID_PICKUP_TIME') {
      this.c.slot.setValue('');
      this.refreshSlots$.next();
    }
    const { message, retryable } = describeOrderError(error);
    this.notifications.error(
      "We couldn't place your order",
      message,
      retryable ? { label: 'Try again', run: () => this.placeOrder() } : undefined,
    );
    this.cdr.markForCheck();
  }

  private submitLabel(step: CheckoutStepId): string {
    if (step === 'review') {
      return 'Place order';
    }
    return this.editing ? 'Save and review' : 'Continue';
  }

  private toSteps(current: CheckoutStepId): CheckoutStep[] {
    const isDelivery = this.form.controls.fulfilmentType.value === 'delivery';
    const labels: Readonly<Record<CheckoutStepId, string>> = {
      details: 'Details',
      fulfilment: isDelivery ? 'Delivery' : 'Pickup',
      payment: 'Payment',
      review: 'Review',
    };
    const furthest = Math.min(this.furthestVisited, stepIndex(furthestStep(this.form)));
    return CHECKOUT_STEPS.map((id, index) => ({
      id,
      label: labels[id],
      current: id === current,
      complete: index < this.furthestVisited && isStepValid(this.form, id),
      reachable: index <= furthest,
    }));
  }

  private toPickupView(restaurant: Restaurant): PickupView {
    const now = this.clock();
    const slots = getPickupSlots(restaurant.openingHours, now, {
      leadMinutes: restaurant.pickupMinutes.max,
    });
    const groups = new Map<string, PickupSlotOption[]>();
    for (const slot of slots) {
      const label = this.dayLabel(slot, now);
      const options = groups.get(label) ?? [];
      options.push({
        value: slot.toISOString(),
        label: formatDate(slot, 'shortTime', this.locale),
      });
      groups.set(label, options);
    }
    return {
      asapAvailable: getOpenStatus(restaurant.openingHours, now).isOpen,
      groups: [...groups].map(([label, options]) => ({ label, slots: options })),
      slotValues: new Set(slots.map((slot) => slot.toISOString())),
    };
  }

  private dayLabel(date: Date, now: Date): string {
    const startOfDay = (d: Date): number =>
      new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const days = Math.round((startOfDay(date) - startOfDay(now)) / 86_400_000);
    if (days === 0) {
      return 'Today';
    }
    return days === 1 ? 'Tomorrow' : formatDate(date, 'EEEE', this.locale);
  }
}
