import { Observable } from 'rxjs';

import { Catalog } from '../models';

/**
 * Source of the restaurant catalogue. Features depend on this abstraction, never on where the
 * data comes from: today mock JSON, later an HTTP API, with no feature changes (DIP).
 */
export abstract class MenuRepository {
  /** Emits the validated catalogue once, then completes. Errors if the data is unusable. */
  abstract getCatalog(): Observable<Catalog>;
}
