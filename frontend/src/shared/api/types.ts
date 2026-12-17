export type Role = 'CUSTOMER' | 'ADMIN';
export type ThemeMode = 'LIGHT' | 'DARK' | 'SYSTEM';

export interface UserResponse {
  id: number;
  email: string;
  role: Role;
  fullName: string;
  /** Convenience alias used by some legacy views. */
  name?: string;
  gstin: string | null;
  stateCode: string | null;
}

export interface TokenResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: UserResponse;
}

export interface ProblemResponse {
  type?: string;
  title: string;
  status: number;
  detail: string;
  instance?: string;
  code?: string;
  fieldErrors?: Record<string, string>;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface TourSummary {
  id: number;
  code: string;
  title: string;
  destination: string;
  summary: string | null;
  durationDays: number;
  heroImageUrl: string | null;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
}

export type DepartureStatus = 'SCHEDULED' | 'CANCELLED' | 'COMPLETED';

export interface DepartureResponse {
  id: number;
  departureDate: string;
  returnDate: string;
  capacity: number;
  seatsAvailable: number;
  pricePerSeat: string;
  gstRate: string;
  taxRateCode: string;
  status: DepartureStatus;
  soldOut: boolean;
}

export interface TourDetail extends TourSummary {
  description: string | null;
  inclusions: string | null;
  exclusions: string | null;
  departures: DepartureResponse[];
}

export interface CartItemResponse {
  id: number;
  departureId: number;
  tourCode: string;
  tourTitle: string;
  destination: string;
  departureDate: string;
  returnDate: string;
  seats: number;
  priceSnapshot: string;
  currentPrice: string;
  priceChanged: boolean;
  seatsAvailable: number;
  taxableValue: string;
  gstRate: string;
  cgst: string;
  sgst: string;
  igst: string;
  lineTotal: string;
}

export interface CartResponse {
  cartId: number;
  status: string;
  currency: string;
  seatCount: number;
  items: CartItemResponse[];
  subtotal: string;
  cgstTotal: string;
  sgstTotal: string;
  igstTotal: string;
  grandTotal: string;
  placeOfSupplyStateCode: string;
  warnings: string[];
}

export interface BillingDetails {
  fullName: string;
  phone: string;
  gstin: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  stateCode: string;
  postalCode: string;
}

export interface OrderItemResponse {
  id: number;
  departureId: number;
  tourTitle: string;
  departureDate: string;
  seats: number;
  unitPrice: string;
  taxableValue: string;
  gstRate: string;
  cgstAmount: string;
  sgstAmount: string;
  igstAmount: string;
  lineTotal: string;
}

export interface StatusHistoryResponse {
  fromStatus: string | null;
  toStatus: string;
  note: string | null;
  createdAt: string;
}

export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'CONFIRMED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'REFUNDED';

export interface OrderSummary {
  id: number;
  orderNumber: string;
  status: OrderStatus;
  currency: string;
  grandTotal: string;
  createdAt: string;
  itemCount: number;
}

export interface OrderDetail extends OrderSummary {
  placeOfSupplyStateCode: string;
  subtotal: string;
  cgstTotal: string;
  sgstTotal: string;
  igstTotal: string;
  roundOff: string;
  expiresAt: string | null;
  items: OrderItemResponse[];
  history: StatusHistoryResponse[];
  invoiceId: number | null;
}

export interface MockPaymentResponse {
  id: number;
  orderId: number;
  status: string;
  amount: string;
  currency: string;
  method: string;
  providerPaymentId: string;
  paidAt: string;
}

export interface InvoiceLine {
  id: number;
  description: string;
  sacCode: string;
  serviceDate: string;
  seats: number;
  unitPrice: string;
  taxableValue: string;
  gstRate: string;
  cgstAmount: string;
  sgstAmount: string;
  igstAmount: string;
  lineTotal: string;
}

export interface CreditNoteSummary {
  id: number;
  creditNoteNumber: string;
  reason: string;
  issuedAt: string;
  status: string;
  grandTotal: string;
  invoiceId: number;
}

export interface InvoiceResponse {
  id: number;
  invoiceNumber: string;
  financialYear: string;
  orderId: number;
  status: string;
  issuedAt: string;
  sellerName: string;
  sellerGstin: string;
  sellerAddress: string;
  sellerStateCode: string;
  buyerName: string;
  buyerGstin: string | null;
  buyerAddress: string;
  buyerStateCode: string;
  placeOfSupplyStateCode: string;
  reverseCharge: boolean;
  subtotal: string;
  discountTotal: string;
  taxableValue: string;
  cgstTotal: string;
  sgstTotal: string;
  igstTotal: string;
  roundOff: string;
  grandTotal: string;
  amountInWords: string;
  notes: string | null;
  lines: InvoiceLine[];
  creditNotes: CreditNoteSummary[];
}

export type RefundStatus = 'PENDING' | 'PROCESSED' | 'FAILED';

export interface RefundResponse {
  id: number;
  orderId: number;
  paymentId: number;
  amount: string;
  status: RefundStatus;
  reason: string | null;
  createdAt: string;
  processedAt: string | null;
  creditNoteId: number | null;
}

export interface AdminRefund extends RefundResponse {
  orderNumber?: string;
  buyerName?: string;
  currency?: string;
  requestedAt?: string;
  note?: string;
}

export type SupportCategory = 'BOOKING' | 'PAYMENT' | 'REFUND' | 'INVOICE' | 'OTHER';
export type SupportStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';

export interface SupportTicketSummary {
  id: number;
  subject: string;
  category: SupportCategory;
  status: SupportStatus;
  orderId: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface SupportMessage {
  id: number;
  authorId: number;
  authorRole: 'CUSTOMER' | 'ADMIN';
  body: string;
  createdAt: string;
}

export interface SupportTicketDetail extends SupportTicketSummary {
  closedAt: string | null;
  messages: SupportMessage[];
}

export interface PreferenceResponse {
  theme: ThemeMode;
  accent: string;
}

export interface DesignTokens {
  meta: { version: string; brand: string };
  radius: Record<string, number>;
  spacing: Record<string, number>;
  light: Record<string, string>;
  dark: Record<string, string>;
}

export interface AdminDepartureRow {
  id: number;
  tourId: number;
  tourCode: string;
  tourTitle: string;
  departureDate: string;
  returnDate: string;
  capacity: number;
  seatsAvailable: number;
  pricePerSeat: string;
  taxRateCode: string;
  status: DepartureStatus;
}
