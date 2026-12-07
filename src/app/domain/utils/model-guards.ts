import {
  Address,
  CartLine,
  CartState,
  Category,
  CustomerDetails,
  DeliveryAddress,
  FeeRules,
  Fulfilment,
  FULFILMENT_TYPES,
  ImageAsset,
  Ingredient,
  MENU_ITEM_TAGS,
  MenuItem,
  MinuteRange,
  OpeningHours,
  Order,
  OrderLine,
  PAYMENT_METHODS,
  PriceBreakdown,
  Restaurant,
} from '../models';
import {
  isArrayOf,
  isBoolean,
  isIsoDateString,
  isNonEmptyString,
  isNonNegativeInteger,
  isNullable,
  isOneOf,
  isPositiveInteger,
  isRecord,
  isString,
  isTimeOfDay,
} from './type-guards';

/**
 * Runtime validators for every shape that crosses a trust boundary:
 * mock JSON (assets/data) and LocalStorage (engineering_requirement §3.4, §7).
 */

const HEX_COLOR = /^#[0-9a-f]{6}$/;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isImageAsset(v: unknown): v is ImageAsset {
  return (
    isRecord(v) &&
    isNonEmptyString(v['src']) &&
    isString(v['alt']) &&
    isPositiveInteger(v['width']) &&
    isPositiveInteger(v['height'])
  );
}

export function isMinuteRange(v: unknown): v is MinuteRange {
  return (
    isRecord(v) &&
    isNonNegativeInteger(v['min']) &&
    isNonNegativeInteger(v['max']) &&
    v['min'] <= v['max']
  );
}

function isOpeningHours(v: unknown): v is OpeningHours {
  return (
    isRecord(v) &&
    isNonNegativeInteger(v['day']) &&
    v['day'] <= 6 &&
    isTimeOfDay(v['opens']) &&
    isTimeOfDay(v['closes'])
  );
}

function isAddress(v: unknown): v is Address {
  return (
    isRecord(v) &&
    isNonEmptyString(v['line1']) &&
    isNonEmptyString(v['city']) &&
    isString(v['region']) &&
    isString(v['postalCode'])
  );
}

function isFeeRules(v: unknown): v is FeeRules {
  return (
    isRecord(v) &&
    isNonNegativeInteger(v['deliveryFeeMinor']) &&
    isNullable(isNonNegativeInteger)(v['freeDeliveryThresholdMinor']) &&
    isNonNegativeInteger(v['minimumOrderMinor']) &&
    isNonNegativeInteger(v['taxRateBasisPoints']) &&
    v['taxRateBasisPoints'] <= 10_000
  );
}

export function isRestaurant(v: unknown): v is Restaurant {
  return (
    isRecord(v) &&
    isNonEmptyString(v['id']) &&
    isNonEmptyString(v['name']) &&
    isString(v['tagline']) &&
    isString(v['description']) &&
    isString(v['cuisine']) &&
    isAddress(v['address']) &&
    isNonEmptyString(v['phone']) &&
    isImageAsset(v['heroImage']) &&
    isArrayOf(v['openingHours'], isOpeningHours) &&
    isFeeRules(v['fees']) &&
    isMinuteRange(v['pickupMinutes']) &&
    isMinuteRange(v['deliveryMinutes'])
  );
}

export function isCategory(v: unknown): v is Category {
  return (
    isRecord(v) &&
    isNonEmptyString(v['id']) &&
    isNonEmptyString(v['slug']) &&
    SLUG.test(v['slug']) &&
    isNonEmptyString(v['name']) &&
    isString(v['description']) &&
    isNonEmptyString(v['icon']) &&
    isNonNegativeInteger(v['sortOrder'])
  );
}

function isIngredient(v: unknown): v is Ingredient {
  return isRecord(v) && isNonEmptyString(v['name']) && isString(v['art']) && SLUG.test(v['art']);
}

export function isMenuItem(v: unknown): v is MenuItem {
  return (
    isRecord(v) &&
    isNonEmptyString(v['id']) &&
    isNonEmptyString(v['slug']) &&
    SLUG.test(v['slug']) &&
    isNonEmptyString(v['categoryId']) &&
    isNonEmptyString(v['name']) &&
    isString(v['description']) &&
    isNonNegativeInteger(v['priceMinor']) &&
    isImageAsset(v['image']) &&
    (v['color'] === undefined || (isString(v['color']) && HEX_COLOR.test(v['color']))) &&
    (v['ingredients'] === undefined || isArrayOf(v['ingredients'], isIngredient)) &&
    isArrayOf(v['tags'], isOneOf(MENU_ITEM_TAGS)) &&
    isBoolean(v['isAvailable']) &&
    isNullable(isNonNegativeInteger)(v['calories'])
  );
}

export function isCartLine(v: unknown): v is CartLine {
  return (
    isRecord(v) &&
    isNonEmptyString(v['itemId']) &&
    isPositiveInteger(v['quantity']) &&
    isString(v['note'])
  );
}

export function isCartState(v: unknown): v is CartState {
  return (
    isRecord(v) &&
    isArrayOf(v['lines'], isCartLine) &&
    isOneOf(FULFILMENT_TYPES)(v['fulfilmentType'])
  );
}

function isCustomerDetails(v: unknown): v is CustomerDetails {
  return (
    isRecord(v) &&
    isNonEmptyString(v['fullName']) &&
    isNonEmptyString(v['phone']) &&
    isString(v['email'])
  );
}

function isDeliveryAddress(v: unknown): v is DeliveryAddress {
  return (
    isRecord(v) &&
    isNonEmptyString(v['street']) &&
    isNonEmptyString(v['area']) &&
    isNonEmptyString(v['city']) &&
    isString(v['landmark']) &&
    isString(v['instructions'])
  );
}

function isFulfilment(v: unknown): v is Fulfilment {
  if (!isRecord(v)) {
    return false;
  }
  if (v['type'] === 'delivery') {
    return isDeliveryAddress(v['address']);
  }
  return v['type'] === 'pickup' && isNullable(isIsoDateString)(v['pickupAt']);
}

function isOrderLine(v: unknown): v is OrderLine {
  return (
    isRecord(v) &&
    isNonEmptyString(v['itemId']) &&
    isNonEmptyString(v['name']) &&
    isNonNegativeInteger(v['unitPriceMinor']) &&
    isPositiveInteger(v['quantity']) &&
    isString(v['note']) &&
    isNonNegativeInteger(v['lineTotalMinor'])
  );
}

function isPriceBreakdown(v: unknown): v is PriceBreakdown {
  return (
    isRecord(v) &&
    isNonNegativeInteger(v['itemCount']) &&
    isNonNegativeInteger(v['subtotalMinor']) &&
    isNonNegativeInteger(v['deliveryFeeMinor']) &&
    isNonNegativeInteger(v['taxMinor']) &&
    isNonNegativeInteger(v['totalMinor']) &&
    isBoolean(v['meetsMinimumOrder']) &&
    isNonNegativeInteger(v['amountToMinimumMinor']) &&
    isNullable(isNonNegativeInteger)(v['amountToFreeDeliveryMinor'])
  );
}

export function isOrder(v: unknown): v is Order {
  return (
    isRecord(v) &&
    isNonEmptyString(v['id']) &&
    isIsoDateString(v['placedAt']) &&
    v['status'] === 'confirmed' &&
    isCustomerDetails(v['customer']) &&
    isFulfilment(v['fulfilment']) &&
    isOneOf(PAYMENT_METHODS)(v['paymentMethod']) &&
    isArrayOf(v['lines'], isOrderLine) &&
    v['lines'].length > 0 &&
    isPriceBreakdown(v['pricing']) &&
    isMinuteRange(v['estimatedMinutes'])
  );
}

export function isOrderList(v: unknown): v is Order[] {
  return isArrayOf(v, isOrder);
}
