/**
 * An amount of money as an integer number of minor units (cents for USD).
 * Never use floating-point values for money (engineering_requirement §5).
 */
export type MinorUnits = number;

/** A tax rate in basis points: 800 = 8.00 %. Integers keep tax maths exact. */
export type BasisPoints = number;
