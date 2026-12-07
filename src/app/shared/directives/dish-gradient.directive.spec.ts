import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { makeItem } from '@testing/catalog.fixture';

import { DishGradientDirective } from './dish-gradient.directive';

@Component({
  standalone: true,
  imports: [DishGradientDirective],
  template: `<div [appDishGradient]="item"></div>`,
})
class HostComponent {
  item = makeItem({ color: '#e5483a' });
}

describe('DishGradientDirective', () => {
  let fixture: ComponentFixture<HostComponent>;

  const background = (): string => {
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('div').style.backgroundImage;
  };

  beforeEach(() => {
    fixture = TestBed.createComponent(HostComponent);
  });

  it("should tint the element with a gradient in the dish's colour", () => {
    expect(background()).toContain('linear-gradient');
    expect(background()).toContain('229, 72, 58');
  });

  it('should leave a dish without a colour plain', () => {
    fixture.componentInstance.item = makeItem();

    expect(background()).toBe('');
  });

  it('should leave a sold-out dish plain', () => {
    fixture.componentInstance.item = makeItem({ color: '#e5483a', isAvailable: false });

    expect(background()).toBe('');
  });
});
