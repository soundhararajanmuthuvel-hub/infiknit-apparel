import React from 'react';
import { Badge } from './Badge';

export interface StatusBadgeProps {
  status: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const formatted = status ? status.replace(/_/g, ' ') : 'UNKNOWN';

  let variant: 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'gold' = 'neutral';

  switch (status?.toUpperCase()) {
    case 'FULLY_PAID':
    case 'DISPATCHED':
    case 'DELIVERED':
    case 'APPROVED':
    case 'CUSTOMER_DESIGN_APPROVED':
    case 'CUSTOMER_CONFIRMED':
      variant = 'success';
      break;

    case 'ADVANCE_PAID':
    case 'PROCESSING_COMPLETED':
    case 'PRODUCTION_PROCESSING':
      variant = 'info';
      break;

    case 'ADVANCE_PAYMENT_PENDING':
    case 'BALANCE_PAYMENT_PENDING':
    case 'PENDING':
    case 'PAYMENT_SUBMITTED':
    case 'DESIGN_PROOF_SENT':
    case 'QUOTATION_SENT':
      variant = 'warning';
      break;

    case 'CANCELLED':
    case 'REJECTED':
      variant = 'danger';
      break;

    case 'SAMPLE':
    case 'BULK':
      variant = 'gold';
      break;

    default:
      variant = 'neutral';
  }

  return (
    <Badge variant={variant} size="sm" className="font-mono text-[10px] uppercase font-semibold">
      {formatted}
    </Badge>
  );
};
