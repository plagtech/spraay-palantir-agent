/**
 * Mock Palantir OMCP Client
 *
 * Simulates Palantir Ontology MCP responses for development
 * and demonstration purposes. In production, these calls go
 * through the real OMCP server connected to your Foundry
 * enrollment.
 *
 * The mock data shapes match Palantir's ontology object model:
 * - Object types with typed properties
 * - Action types with parameter schemas
 * - Query functions with filter support
 */

import type {
  OmcpClient,
  PayrollRecord,
  Invoice,
  SupplyChainOrder,
  VendorProfile,
  ActionResult,
} from "./types";

// ─── Sample Ontology Data ─────────────────────────────────

const SAMPLE_VENDORS: VendorProfile[] = [
  {
    id: "vendor-001",
    name: "Acme Manufacturing",
    walletAddress: "0x742d35Cc6634C0532925a3b844Bc9e7595f2bD18",
    preferredChain: "base",
    paymentTerms: 30,
    tier: "strategic",
  },
  {
    id: "vendor-002",
    name: "GlobalParts Ltd",
    walletAddress: "0x8ba1f109551bD432803012645Ac136ddd64DBA72",
    preferredChain: "polygon",
    paymentTerms: 45,
    tier: "preferred",
  },
  {
    id: "vendor-003",
    name: "TechSupply Co",
    walletAddress: "0x2546BcD3c84621e976D8185a91A922aE77ECEc30",
    preferredChain: "base",
    paymentTerms: 15,
    tier: "standard",
  },
  {
    id: "vendor-004",
    name: "Nordic Components AB",
    walletAddress: "0xbDA5747bFD65F08deb54cb465eB87D40e51B197E",
    preferredChain: "ethereum",
    paymentTerms: 60,
    tier: "preferred",
  },
];

const SAMPLE_PAYROLL: PayrollRecord[] = [
  {
    id: "pr-2026-q2-001",
    employeeId: "emp-101",
    employeeName: "Alice Chen",
    walletAddress: "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",
    preferredChain: "base",
    netPay: 8500.0,
    currency: "USDC",
    period: "2026-Q2",
    status: "approved",
    approvedBy: "manager-201",
    approvedAt: "2026-05-20T14:00:00Z",
  },
  {
    id: "pr-2026-q2-002",
    employeeId: "emp-102",
    employeeName: "Bob Martinez",
    walletAddress: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
    preferredChain: "base",
    netPay: 7200.0,
    currency: "USDC",
    period: "2026-Q2",
    status: "approved",
    approvedBy: "manager-201",
    approvedAt: "2026-05-20T14:00:00Z",
  },
  {
    id: "pr-2026-q2-003",
    employeeId: "emp-103",
    employeeName: "Carol Nakamura",
    walletAddress: "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC",
    preferredChain: "polygon",
    netPay: 9100.0,
    currency: "USDC",
    period: "2026-Q2",
    status: "approved",
    approvedBy: "manager-202",
    approvedAt: "2026-05-21T09:30:00Z",
  },
  {
    id: "pr-2026-q2-004",
    employeeId: "emp-104",
    employeeName: "David Park",
    walletAddress: "0x90F79bf6EB2c4f870365E785982E1f101E93b906",
    preferredChain: "base",
    netPay: 6800.0,
    currency: "USDC",
    period: "2026-Q2",
    status: "approved",
    approvedBy: "manager-201",
    approvedAt: "2026-05-20T14:00:00Z",
  },
  {
    id: "pr-2026-q2-005",
    employeeId: "emp-105",
    employeeName: "Elena Volkov",
    walletAddress: "0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65",
    preferredChain: "ethereum",
    netPay: 11200.0,
    currency: "USDC",
    period: "2026-Q2",
    status: "approved",
    approvedBy: "manager-203",
    approvedAt: "2026-05-22T11:00:00Z",
  },
];

const SAMPLE_INVOICES: Invoice[] = [
  {
    id: "inv-2026-0451",
    vendorId: "vendor-001",
    vendorName: "Acme Manufacturing",
    totalAmount: 45000.0,
    currency: "USDC",
    dueDate: "2026-06-15",
    status: "approved",
    lineItems: [
      { description: "Widget assemblies (500 units)", quantity: 500, unitPrice: 75, total: 37500 },
      { description: "Shipping & handling", quantity: 1, unitPrice: 7500, total: 7500 },
    ],
    vendor: SAMPLE_VENDORS[0],
    approvalChain: [
      { approver: "proc-mgr-01", role: "Procurement Manager", decision: "approved", timestamp: "2026-05-18T10:00:00Z" },
      { approver: "cfo-01", role: "CFO", decision: "approved", timestamp: "2026-05-19T16:30:00Z" },
    ],
  },
  {
    id: "inv-2026-0452",
    vendorId: "vendor-002",
    vendorName: "GlobalParts Ltd",
    totalAmount: 12800.0,
    currency: "USDC",
    dueDate: "2026-06-10",
    status: "approved",
    lineItems: [
      { description: "PCB boards (200 units)", quantity: 200, unitPrice: 64, total: 12800 },
    ],
    vendor: SAMPLE_VENDORS[1],
    approvalChain: [
      { approver: "proc-mgr-01", role: "Procurement Manager", decision: "approved", timestamp: "2026-05-17T08:00:00Z" },
    ],
  },
  {
    id: "inv-2026-0453",
    vendorId: "vendor-003",
    vendorName: "TechSupply Co",
    totalAmount: 3200.0,
    currency: "USDC",
    dueDate: "2026-06-01",
    status: "approved",
    lineItems: [
      { description: "Sensor modules (80 units)", quantity: 80, unitPrice: 40, total: 3200 },
    ],
    vendor: SAMPLE_VENDORS[2],
    approvalChain: [
      { approver: "proc-mgr-02", role: "Procurement Manager", decision: "approved", timestamp: "2026-05-20T13:00:00Z" },
    ],
  },
  {
    id: "inv-2026-0454",
    vendorId: "vendor-004",
    vendorName: "Nordic Components AB",
    totalAmount: 87500.0,
    currency: "USDC",
    dueDate: "2026-07-01",
    status: "approved",
    lineItems: [
      { description: "Precision bearings (1000 units)", quantity: 1000, unitPrice: 87.5, total: 87500 },
    ],
    vendor: SAMPLE_VENDORS[3],
    approvalChain: [
      { approver: "proc-mgr-01", role: "Procurement Manager", decision: "approved", timestamp: "2026-05-15T09:00:00Z" },
      { approver: "vp-ops-01", role: "VP Operations", decision: "approved", timestamp: "2026-05-16T14:00:00Z" },
      { approver: "cfo-01", role: "CFO", decision: "approved", timestamp: "2026-05-17T11:00:00Z" },
    ],
  },
];

const SAMPLE_ORDERS: SupplyChainOrder[] = [
  {
    id: "sco-2026-101",
    supplierId: "vendor-001",
    supplierName: "Acme Manufacturing",
    orderAmount: 150000,
    currentMilestone: 2,
    supplier: SAMPLE_VENDORS[0],
    milestones: [
      { id: "ms-1", name: "Design approval", percentage: 20, status: "paid", completedAt: "2026-03-01T00:00:00Z", verifiedBy: "eng-lead-01", paymentTxHash: "0xabc...001" },
      { id: "ms-2", name: "Prototype delivery", percentage: 30, status: "verified", completedAt: "2026-04-15T00:00:00Z", verifiedBy: "qa-lead-01" },
      { id: "ms-3", name: "Production run", percentage: 40, status: "pending" },
      { id: "ms-4", name: "Final delivery", percentage: 10, status: "pending" },
    ],
  },
  {
    id: "sco-2026-102",
    supplierId: "vendor-002",
    supplierName: "GlobalParts Ltd",
    orderAmount: 80000,
    currentMilestone: 1,
    supplier: SAMPLE_VENDORS[1],
    milestones: [
      { id: "ms-1", name: "Material sourcing", percentage: 25, status: "verified", completedAt: "2026-05-10T00:00:00Z", verifiedBy: "proc-mgr-01" },
      { id: "ms-2", name: "Manufacturing", percentage: 50, status: "pending" },
      { id: "ms-3", name: "QA & delivery", percentage: 25, status: "pending" },
    ],
  },
];

// ─── Mock OMCP Client ─────────────────────────────────────

export function createMockOmcpClient(): OmcpClient {
  const actionLog: Array<{ action: string; params: Record<string, unknown>; timestamp: string }> = [];

  return {
    async searchObjects<T>(
      objectType: string,
      query: Record<string, unknown>
    ): Promise<T[]> {
      const filter = (query.filter as Record<string, unknown>) || {};

      switch (objectType) {
        case "PayrollRecord": {
          let results = [...SAMPLE_PAYROLL];
          if (filter.status) results = results.filter((r) => r.status === filter.status);
          if (filter.period) results = results.filter((r) => r.period === filter.period);
          return results as unknown as T[];
        }

        case "Invoice": {
          let results = [...SAMPLE_INVOICES];
          if (filter.status) results = results.filter((i) => i.status === filter.status);
          if (filter.dueWithin) {
            const cutoff = new Date();
            cutoff.setDate(cutoff.getDate() + (filter.dueWithin as number));
            results = results.filter((i) => new Date(i.dueDate) <= cutoff);
          }
          return results as unknown as T[];
        }

        case "SupplyChainOrder": {
          let results = [...SAMPLE_ORDERS];
          if (filter.milestoneStatus) {
            results = results.filter((o) =>
              o.milestones.some((m) => m.status === filter.milestoneStatus)
            );
          }
          return results as unknown as T[];
        }

        default:
          throw new Error(`Unknown object type: ${objectType}`);
      }
    },

    async getObject<T>(objectType: string, id: string): Promise<T> {
      switch (objectType) {
        case "PayrollRecord":
          return SAMPLE_PAYROLL.find((r) => r.id === id) as unknown as T;
        case "Invoice":
          return SAMPLE_INVOICES.find((i) => i.id === id) as unknown as T;
        case "SupplyChainOrder":
          return SAMPLE_ORDERS.find((o) => o.id === id) as unknown as T;
        default:
          throw new Error(`Unknown object type: ${objectType}`);
      }
    },

    async executeAction(
      actionType: string,
      params: Record<string, unknown>
    ): Promise<ActionResult> {
      const entry = {
        action: actionType,
        params,
        timestamp: new Date().toISOString(),
      };
      actionLog.push(entry);

      console.log(`[OMCP Mock] Action executed: ${actionType}`);
      console.log(`[OMCP Mock]   Params: ${JSON.stringify(params, null, 2)}`);

      return {
        success: true,
        actionId: `action-${Date.now()}`,
        message: `Successfully executed ${actionType}`,
      };
    },
  };
}
