import { ComponentFixture, TestBed } from '@angular/core/testing';

import { QuantityStepperComponent } from './quantity-stepper.component';

describe('QuantityStepperComponent', () => {
  let fixture: ComponentFixture<QuantityStepperComponent>;
  let emitted: number[];

  const button = (testId: string): HTMLButtonElement =>
    fixture.nativeElement.querySelector(`[data-testid="${testId}"]`);

  function render(
    inputs: Partial<Pick<QuantityStepperComponent, 'quantity' | 'min' | 'max' | 'itemName'>>,
  ): void {
    Object.entries(inputs).forEach(([name, value]) => fixture.componentRef.setInput(name, value));
    fixture.detectChanges();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [QuantityStepperComponent] });
    fixture = TestBed.createComponent(QuantityStepperComponent);
    emitted = [];
    fixture.componentInstance.quantityChange.subscribe((q) => emitted.push(q));
  });

  it('should show the quantity and emit the next values on +/-', () => {
    render({ quantity: 3, itemName: 'Margherita' });

    button('qty-increment').click();
    button('qty-decrement').click();

    expect(button('qty-decrement').parentElement?.textContent).toContain('3');
    expect(emitted).toEqual([4, 2]);
  });

  it('should disable increment at the maximum', () => {
    render({ quantity: 99, max: 99 });

    button('qty-increment').click();

    expect(button('qty-increment').disabled).toBeTrue();
    expect(emitted).toEqual([]);
  });

  it('should disable decrement at the minimum', () => {
    render({ quantity: 1, min: 1 });

    expect(button('qty-decrement').disabled).toBeTrue();
  });

  it('should turn decrement into "remove" when the minimum is 0', () => {
    render({ quantity: 1, min: 0, itemName: 'Garlic bread' });

    button('qty-decrement').click();

    expect(button('qty-decrement').getAttribute('aria-label')).toBe('Remove Garlic bread');
    expect(button('qty-decrement').querySelector('.pi-trash')).not.toBeNull();
    expect(emitted).toEqual([0]);
  });

  it('should provide accessible labels for the group and buttons', () => {
    render({ quantity: 2, itemName: 'Tiramisu' });
    const group = fixture.nativeElement.querySelector('[role="group"]') as HTMLElement;

    expect(group.getAttribute('aria-label')).toBe('Quantity of Tiramisu');
    expect(button('qty-increment').getAttribute('aria-label')).toBe(
      'Increase quantity of Tiramisu',
    );
    expect(button('qty-decrement').getAttribute('aria-label')).toBe(
      'Decrease quantity of Tiramisu',
    );
  });
});
