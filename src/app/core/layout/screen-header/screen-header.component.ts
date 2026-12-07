import { NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  inject,
  Input,
  OnDestroy,
  OnInit,
  ViewChild,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NavigationEnd, Router } from '@angular/router';
import { debounceTime, filter, startWith, Subject, takeUntil } from 'rxjs';

import { APP_CONFIG } from '../../config/app-config';

const MENU_PATH = '/menu';

/**
 * App bar content on phones and tablets: the name of the screen and, on the menu, a search icon.
 * Tapping the icon swaps them for a search field that filters the menu while typing. The term lives in
 * the URL (`/menu?q=`), like the menu's own search on large screens.
 */
@Component({
  selector: 'app-screen-header',
  standalone: true,
  imports: [NgIf, ReactiveFormsModule],
  templateUrl: './screen-header.component.html',
  styleUrls: ['./screen-header.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScreenHeaderComponent implements OnInit, OnDestroy {
  @Input() screenName = '';

  @ViewChild('input') private readonly inputRef?: ElementRef<HTMLInputElement>;
  @ViewChild('openButton') private readonly openButtonRef?: ElementRef<HTMLButtonElement>;

  readonly search = new FormControl('', { nonNullable: true });
  isSearching = false;

  private readonly router = inject(Router);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly debounceMs = inject(APP_CONFIG).searchDebounceMs;
  private readonly destroy$ = new Subject<void>();
  private path = '';

  get isOnMenu(): boolean {
    return this.path === MENU_PATH;
  }

  private get urlTerm(): string {
    const term = this.router.parseUrl(this.router.url).queryParamMap.get('q') ?? '';
    return this.isOnMenu ? term.trim() : '';
  }

  ngOnInit(): void {
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        startWith(null),
        takeUntil(this.destroy$),
      )
      .subscribe(() => this.syncWithUrl());

    this.search.valueChanges
      .pipe(debounceTime(this.debounceMs), takeUntil(this.destroy$))
      .subscribe((term) => {
        // Not while the customer is already on the way to another page.
        if (this.isOnMenu && !this.router.getCurrentNavigation()) {
          this.showResults(term);
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  open(): void {
    this.isSearching = true;
    // Render and focus within the tap itself: iOS only opens the keyboard then.
    this.changeDetector.detectChanges();
    // The bar is always on screen: the page must not scroll to show it.
    this.inputRef?.nativeElement.focus({ preventScroll: true });
  }

  close(): void {
    this.isSearching = false;
    this.search.setValue('');
    this.showResults('');
    this.changeDetector.detectChanges();
    this.openButtonRef?.nativeElement.focus({ preventScroll: true });
  }

  submit(event: Event): void {
    event.preventDefault();
    this.inputRef?.nativeElement.blur(); // closes the on-screen keyboard
    this.showResults(this.search.value);
  }

  /** A search in the URL shows its field (deep links, back button); a new page without one closes it. */
  private syncWithUrl(): void {
    const path = this.router.url.split(/[?#]/)[0];
    const isNewPage = path !== this.path;
    this.path = path;

    const input = this.inputRef?.nativeElement;
    if (!isNewPage && input && input === input.ownerDocument.activeElement) {
      return; // never change the text under someone who is typing
    }
    const term = this.urlTerm;
    this.isSearching = term !== '';
    this.search.setValue(term, { emitEvent: false });
    this.changeDetector.markForCheck();
  }

  /** Starting a search adds a history entry; refining or clearing it replaces that entry. */
  private showResults(value: string): void {
    const term = value.trim();
    if (term === this.urlTerm) {
      return;
    }
    void this.router.navigate([MENU_PATH], {
      queryParams: { q: term || null },
      queryParamsHandling: 'merge',
      replaceUrl: this.urlTerm !== '',
    });
  }
}
