export type SubscriptionStatus = 'pending' | 'active' | 'paused' | 'cancelled';
export type DeliveryStatus = 'scheduled' | 'skipped' | 'packed' | 'out' | 'delivered' | 'failed';

export type Customer = {
  id: string;
  createdAt: string;
  updatedAt: string;
  name: string;
  phone: string;
  email: string;
  passwordHash: string;
  address: string;
  postcode: string;
  notes: string;
  adminNotes: string;
};

export type Subscription = {
  id: string;
  customerId: string;
  createdAt: string;
  updatedAt: string;
  status: SubscriptionStatus;
  loaves: number;
  cookies: boolean;
  rolls: boolean;
  milk: boolean;
  dimples: boolean;
  startDate: string;
  deliveryWeekdays: number[];
  cancelledAt: string;
};

export type Delivery = {
  id: string;
  customerId: string;
  subscriptionId: string;
  createdAt: string;
  updatedAt: string;
  date: string;
  status: DeliveryStatus;
  loaves: number;
  cookies: boolean;
  rolls: boolean;
  milk: boolean;
  dimples: boolean;
  notes: string;
};

export type Message = {
  id: string;
  createdAt: string;
  name: string;
  email: string;
  message: string;
};

export type DeliveryRow = Delivery & {
  name: string;
  phone: string;
  email: string;
  address: string;
  postcode: string;
};
