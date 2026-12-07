import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * "Order your favourite food" as cartoon lettering: a pizza, a tomato and a donut stand in for some
 * of the o's, and a burger with a takeaway bag waves from on top of "food".
 *
 * Decorative (hidden from assistive technology): the heading around it carries the words as text.
 * Inline, not an image file, so it shows at once and its characters can move. They stay still when
 * the visitor prefers reduced motion.
 */
@Component({
  selector: 'app-headline-art',
  standalone: true,
  templateUrl: './headline-art.component.html',
  styleUrls: ['./headline-art.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeadlineArtComponent {}
