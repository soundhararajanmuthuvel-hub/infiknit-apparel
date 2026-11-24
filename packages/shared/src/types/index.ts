import { OrderStatus, PaymentStatus } from '../constants/orderWorkflow';
import { RoleName } from '../constants/roles';

export interface UserSession {
  userId: string;
  email: string;
  fullName: string;
  role: RoleName;
  permissions: string[];
  businessId?: string | null;
  businessName?: string | null;
  businessApproved?: boolean;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
  errors?: Record<string, string[]>;
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
}

export interface PriceSnapshot {
  unitPrice: number;
  subtotal: number;
  taxAmount: number;
  taxRatePercent: number;
  total: number;
}
