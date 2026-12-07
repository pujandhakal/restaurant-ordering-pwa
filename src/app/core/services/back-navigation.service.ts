import { Location } from '@angular/common';
import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';

/** "Back" buttons inside pages. They matter most in the installed app, which has no browser chrome. */
@Injectable({ providedIn: 'root' })
export class BackNavigationService {
  private readonly location = inject(Location);
  private readonly router = inject(Router);

  /** Returns to where the customer came from in the app, or to `fallbackUrl` after a direct visit. */
  back(fallbackUrl: string): void {
    const state = this.location.getState() as { navigationId?: number } | null;
    if ((state?.navigationId ?? 1) > 1) {
      this.location.back();
    } else {
      void this.router.navigateByUrl(fallbackUrl);
    }
  }
}
