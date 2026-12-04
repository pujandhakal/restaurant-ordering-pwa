import { NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';

import { ImageCredit, IMAGE_CREDITS } from '../../image-credits';

/** Attribution page for the third-party food photography (required by the CC BY licences). */
@Component({
  selector: 'app-credits-page',
  standalone: true,
  imports: [NgFor, NgIf],
  templateUrl: './credits-page.component.html',
  styleUrls: ['./credits-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreditsPageComponent {
  readonly credits = IMAGE_CREDITS;

  trackByUse(_index: number, credit: ImageCredit): string {
    return credit.usedFor;
  }
}
