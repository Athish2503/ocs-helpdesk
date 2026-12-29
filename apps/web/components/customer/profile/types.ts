export interface ProfileUser {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CrmCustomerInfo {
  crmCustomerId: string;
  companyName: string | null;
  displayName: string;
  primaryEmail: string;
  secondaryEmail: string | null;
  primaryPhone: string | null;
  secondaryPhone: string | null;
  customerStatus: string;
  lastSyncedAt: string;
}

export interface CrmDomain {
  id: string;
  crmDomainId: string;
  domainName: string;
  registeredWith?: string;
}

export interface SubscriptionService {
  serviceId: string;
  serviceName: string;
  SKU: string;
  status?: string;
  domainName?: string | null;
}

export interface CrmSubscription {
  id: string;
  crmSubscriptionId: string;
  planName: string;
  status: string;
  startDate: string;
  endDate?: string | null;
  services?: SubscriptionService[];
}

export interface CrmService {
  id: string;
  crmServiceId: string;
  name: string;
  status: string;
  domainName?: string | null;
}

export interface CrmDetails {
  customer: CrmCustomerInfo | null;
  domains: CrmDomain[];
  subscriptions: CrmSubscription[];
  services: CrmService[];
}

export interface CreditTransaction {
  id: string;
  hours: number;
  type: string;
  description: string;
  createdAt: string;
  ticketId?: string | null;
}

export interface CustomerCredits {
  allocatedHours: number;
  usedHours: number;
  remainingHours: number;
  billableHours: number;
  transactions: CreditTransaction[];
}

export interface TicketSummary {
  id: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
}
