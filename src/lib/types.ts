export type SubscriptionStatus = 'pending' | 'active' | 'paused' | 'cancelled';
export type DeliveryStatus = 'scheduled' | 'skipped' | 'packed' | 'out' | 'delivered' | 'failed';
export type DeliveryKind = 'subscription' | 'one_off';

export type OrderItems = {
  loaves: number;
  pizzaPacks: number;
  milkQty: number;
  dimplesQty: number;
  cookiesQty: number;
  rollsQty: number;
};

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

export type Subscription = OrderItems & {
  id: string;
  customerId: string;
  createdAt: string;
  updatedAt: string;
  status: SubscriptionStatus;
  startDate: string;
  deliveryWeekdays: number[];
  cancelledAt: string;
};

export type Delivery = OrderItems & {
  id: string;
  customerId: string;
  subscriptionId: string | null;
  kind: DeliveryKind;
  createdAt: string;
  updatedAt: string;
  date: string;
  status: DeliveryStatus;
  tubsIssued: number;
  tubsReturned: number;
  notes: string;
};

export type TubLedgerEntry = {
  id: string;
  customerId: string;
  deliveryId: string | null;
  createdAt: string;
  deltaTubs: number;
  depositPence: number;
  reason: string;
  notes: string;
};

export type TubBalance = {
  tubsHeld: number;
  depositPence: number;
  entries: TubLedgerEntry[];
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

export type UpcomingDrop = {
  date: string;
  kind: DeliveryKind;
  status: DeliveryStatus;
  deliveryId: string | null;
  items: OrderItems;
  notes: string;
};
