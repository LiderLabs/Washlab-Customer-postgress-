export interface CustomerProfileDto {
  id: string;
  name: string;
  phoneNumber: string;
  email: string | null;
  branchId: string | null;
  status: string;
  loyaltyPoints: number;
  isVerified: boolean;
  orderCount: number;
  completedOrderCount: number;
  createdAt: string;
}

export interface CustomerBranchDto {
  id: string;
  name: string;
  city: string;
  address?: string;
}

export interface CustomerServiceDto {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  price?: number;
  imageUrl?: string | null;
  basePrice?: number;
  pricingType?: string;
  showOnCustomerSide?: boolean;
}

export interface CustomerNotificationDto {
  id: string;
  title: string;
  message: string;
  type: string;
  priority: string;
  entityType: string | null;
  entityId: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface CustomerPaymentDto {
  id: string;
  orderId: string | null;
  orderNumber: string | null;
  amountPesewas: string;
  currency: string;
  method: string;
  status: string;
  createdAt: string;
}

export interface SubscriptionPlanDto {
  id: string;
  name: string;
  description: string | null;
  pricePesewas: number | string;
  loadsIncluded: number;
  validityDays: number;
  applicableBranches: string[];
  applicableServiceTypes: string[];
  template: string | null;
  headline: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerSubscriptionDto {
  id: string;
  code: string;
  customerName: string;
  phoneNumber: string;
  planId: string;
  planName: string;
  planPricePesewas: number | string;
  loadsTotal: number;
  loadsUsed: number;
  loadsRemaining: number;
  status: 'pending_payment' | 'active' | 'expired' | 'exhausted' | 'cancelled';
  purchaseBranchId: string | null;
  applicableServiceTypes: string[];
  applicableBranches: string[];
  source: 'online' | 'admin_grant';
  paidAt: string | null;
  activatedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  validAtThisBranch?: boolean;
}

export interface SubscriptionPromoImageDto {
  id: string;
  title: string;
  imageUrl: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface SubscriptionPurchaseResponseDto {
  subscriptionId: string;
  reference: string;
  amountPesewas: number | string;
  email: string | null;
  planName: string;
}

export interface SubscriptionPurchaseStatusDto {
  reference: string;
  paymentStatus: 'pending' | 'success' | 'failed' | 'abandoned' | 'ongoing' | 'unknown';
  subscriptionStatus: 'pending_payment' | 'active' | 'cancelled' | null;
  subscriptionId: string | null;
  subscription: {
    code: string;
    planName: string;
    loadsTotal: number;
  } | null;
}

export interface TrackedOrderDto extends Omit<CustomerOrderDto, 'createdAt' | 'updatedAt'> {
  branch: {
    id: string;
    name: string;
    code: string;
    phoneNumber: string;
    address: string;
    city: string;
  };
  customer: {
    id: string;
    name: string;
    phoneNumber: string;
  };
  history: Array<{
    fromStatus: string | null;
    toStatus: string;
    notes: string | null;
    createdAt: string;
  }>;
}

export interface CustomerOrderDto {
  id: string;
  orderNumber: string;
  orderType: string;
  serviceType: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string | null;
  weightKg: number | null;
  itemCount: number | null;
  estimatedLoads: number | null;
  isDelivery: boolean;
  deliveryAddress: string | null;
  deliveryPhone: string | null;
  deliveryHall: string | null;
  deliveryRoom: string | null;
  basePricePesewas: number;
  deliveryFeePesewas: number;
  discountPesewas: number;
  finalPricePesewas: number;
  placedAt: string;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerLoyaltyBalanceDto {
  points: number;
  totalEarned: number;
  totalRedeemed: number;
}

export interface CustomerLoyaltyTransactionDto {
  id: string;
  pointsDelta: number;
  balanceAfter: number;
  reason: string;
  orderId: string | null;
  createdAt: string;
}
