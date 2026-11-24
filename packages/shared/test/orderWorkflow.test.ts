import { describe, it, expect } from 'vitest';
import { isValidTransition, ORDER_STATUSES } from '../src/index';

describe('Order Lifecycle State Machine', () => {
  it('allows valid sequential forward transitions', () => {
    expect(isValidTransition(ORDER_STATUSES.ORDER_RECEIVED, ORDER_STATUSES.ADMIN_REVIEW)).toBe(true);
    expect(isValidTransition(ORDER_STATUSES.ADMIN_REVIEW, ORDER_STATUSES.DESIGN_REVIEW)).toBe(true);
    expect(isValidTransition(ORDER_STATUSES.DESIGN_REVIEW, ORDER_STATUSES.DESIGN_PROOF_SENT)).toBe(true);
    expect(isValidTransition(ORDER_STATUSES.DESIGN_PROOF_SENT, ORDER_STATUSES.CUSTOMER_DESIGN_APPROVED)).toBe(true);
    expect(isValidTransition(ORDER_STATUSES.CUSTOMER_CONFIRMED, ORDER_STATUSES.ADVANCE_PAYMENT_PENDING)).toBe(true);
    expect(isValidTransition(ORDER_STATUSES.ADVANCE_PAYMENT_PENDING, ORDER_STATUSES.PRODUCTION_PROCESSING)).toBe(true);
    expect(isValidTransition(ORDER_STATUSES.PRODUCTION_PROCESSING, ORDER_STATUSES.PROCESSING_COMPLETED)).toBe(true);
    expect(isValidTransition(ORDER_STATUSES.PROCESSING_COMPLETED, ORDER_STATUSES.BALANCE_PAYMENT_PENDING)).toBe(true);
    expect(isValidTransition(ORDER_STATUSES.BALANCE_PAYMENT_PENDING, ORDER_STATUSES.FULLY_PAID)).toBe(true);
    expect(isValidTransition(ORDER_STATUSES.FULLY_PAID, ORDER_STATUSES.DISPATCHED)).toBe(true);
    expect(isValidTransition(ORDER_STATUSES.DISPATCHED, ORDER_STATUSES.DELIVERED)).toBe(true);
  });

  it('rejects illegal jumps and backwards transitions', () => {
    // Jump straight to production from order received
    expect(isValidTransition(ORDER_STATUSES.ORDER_RECEIVED, ORDER_STATUSES.PRODUCTION_PROCESSING)).toBe(false);

    // Jump straight to dispatched from advance payment
    expect(isValidTransition(ORDER_STATUSES.ADVANCE_PAYMENT_PENDING, ORDER_STATUSES.DISPATCHED)).toBe(false);

    // Backwards transition from delivered to production
    expect(isValidTransition(ORDER_STATUSES.DELIVERED, ORDER_STATUSES.PRODUCTION_PROCESSING)).toBe(false);

    // Transition from cancelled
    expect(isValidTransition(ORDER_STATUSES.CANCELLED, ORDER_STATUSES.ORDER_RECEIVED)).toBe(false);

    // Self transition
    expect(isValidTransition(ORDER_STATUSES.PRODUCTION_PROCESSING, ORDER_STATUSES.PRODUCTION_PROCESSING)).toBe(false);
  });
});
