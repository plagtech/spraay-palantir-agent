/**
 * Spraay × Palantir Foundry — Shared Type Definitions
 *
 * Types for ontology objects (Palantir side) and payment
 * operations (Spraay side) used across all examples.
 */

// ─── Palantir Ontology Object Types ───────────────────────

export interface PayrollRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  walletAddress: string;
  preferredChain: SupportedChain;
  netPay: number;
  currency: string;
  period: string;
  status: "pending" | "approved" | "settled" | "failed";
  approvedBy?: string;
  approvedAt?: string;
  settledTxHash?: string;
  settledAt?: string;
}

export interface Invoice {
  id: string;
  vendorId: string;
  vendorName: string;
  totalAmount: number;
  currency: string;
  dueDate: string;
  status: "draft" | "submitted" | "approved" | "settled" | "overdue";
  lineItems: InvoiceLineItem[];
  vendor: VendorProfile;
  approvalChain: ApprovalRecord[];
}

export interface InvoiceLineItem {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface VendorProfile {
  id: string;
  name: string;
  walletAddress: string;
  preferredChain: SupportedChain;
  paymentTerms: number; // days
  tier: "standard" | "preferred" | "strategic";
}

export interface SupplyChainOrder {
  id: string;
  supplierId: string;
  supplierName: string;
  orderAmount: number;
  milestones: Milestone[];
  currentMilestone: number;
  supplier: VendorProfile;
}

export interface Milestone {
  id: string;
  name: string;
  percentage: number; // percentage of total to release
  status: "pending" | "completed" | "verified" | "paid";
  completedAt?: string;
  verifiedBy?: string;
  paymentTxHash?: string;
}

export interface ApprovalRecord {
  approver: string;
  role: string;
  decision: "approved" | "rejected" | "pending";
  timestamp: string;
  notes?: string;
}

// ─── Spraay Payment Types ─────────────────────────────────

export type SupportedChain =
  | "base"
  | "ethereum"
  | "polygon"
  | "solana"
  | "arbitrum"
  | "optimism"
  | "bnb"
  | "avalanche"
  | "stellar"
  | "xrp"
  | "bitcoin"
  | "stacks"
  | "unichain";

export interface BatchPaymentRequest {
  chain: SupportedChain;
  token: string;
  recipients: PaymentRecipient[];
  memo?: string;
  idempotencyKey?: string;
}

export interface PaymentRecipient {
  address: string;
  amount: number;
  reference?: string; // ontology object ID for traceability
}

export interface BatchPaymentResult {
  transactionHash: string;
  chain: SupportedChain;
  totalAmount: number;
  recipientCount: number;
  status: "confirmed" | "pending" | "failed";
  blockNumber?: number;
  gasUsed?: string;
  timestamp: string;
}

// ─── Agent Orchestration Types ────────────────────────────

export interface AgentContext {
  omcp: OmcpClient;
  spraay: SpraayClient;
}

export interface OmcpClient {
  searchObjects<T>(objectType: string, filter: Record<string, unknown>): Promise<T[]>;
  getObject<T>(objectType: string, id: string): Promise<T>;
  executeAction(actionType: string, params: Record<string, unknown>): Promise<ActionResult>;
}

export interface SpraayClient {
  batchPayment(request: BatchPaymentRequest): Promise<BatchPaymentResult>;
  getQuote(chain: SupportedChain, token: string, amount: number): Promise<PaymentQuote>;
  getBalance(chain: SupportedChain, address: string): Promise<BalanceResult>;
}

export interface ActionResult {
  success: boolean;
  actionId: string;
  message?: string;
}

export interface PaymentQuote {
  chain: SupportedChain;
  token: string;
  amount: number;
  estimatedGas: string;
  estimatedFee: number;
  exchangeRate?: number;
}

export interface BalanceResult {
  chain: SupportedChain;
  address: string;
  balance: string;
  token: string;
}

// ─── Settlement Report ────────────────────────────────────

export interface SettlementReport {
  batchId: string;
  initiatedAt: string;
  completedAt: string;
  totalRecipients: number;
  totalAmount: number;
  byChain: ChainSettlement[];
  failedPayments: FailedPayment[];
}

export interface ChainSettlement {
  chain: SupportedChain;
  txHash: string;
  recipientCount: number;
  totalAmount: number;
  status: "confirmed" | "pending" | "failed";
}

export interface FailedPayment {
  recipientAddress: string;
  amount: number;
  chain: SupportedChain;
  reason: string;
  ontologyObjectId: string;
}
