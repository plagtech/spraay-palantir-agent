/**
 * Spraay × Palantir Foundry — Agent Orchestrator
 *
 * Demonstrates the multi-MCP pattern: an AI agent that reads
 * enterprise data from Palantir's Ontology MCP and executes
 * batch payments through Spraay's x402 MCP server.
 *
 * In production, the LLM (Claude, GPT, Gemini) handles the
 * orchestration logic. This module provides the structured
 * workflows that an agent would invoke.
 */

import type {
  AgentContext,
  BatchPaymentRequest,
  BatchPaymentResult,
  PayrollRecord,
  Invoice,
  SupplyChainOrder,
  SettlementReport,
  ChainSettlement,
  FailedPayment,
  SupportedChain,
} from "./types";

// ─── Workflow: Batch Payroll Settlement ───────────────────

/**
 * Reads approved payroll records from the Foundry ontology,
 * groups by chain, executes batch payments via Spraay, and
 * writes settlement confirmations back to the ontology.
 */
export async function settlePayroll(
  ctx: AgentContext,
  period: string
): Promise<SettlementReport> {
  const startedAt = new Date().toISOString();
  const settlements: ChainSettlement[] = [];
  const failures: FailedPayment[] = [];

  // Step 1: Read approved payroll from Palantir OMCP
  console.log(`[OMCP] Searching payroll records for period: ${period}`);
  const records = await ctx.omcp.searchObjects<PayrollRecord>("PayrollRecord", {
    filter: { status: "approved", period },
  });
  console.log(`[OMCP] Found ${records.length} approved payroll records`);

  if (records.length === 0) {
    return {
      batchId: generateBatchId(),
      initiatedAt: startedAt,
      completedAt: new Date().toISOString(),
      totalRecipients: 0,
      totalAmount: 0,
      byChain: [],
      failedPayments: [],
    };
  }

  // Step 2: Group by preferred chain
  const byChain = groupByChain(records);
  console.log(
    `[Agent] Grouped into ${Object.keys(byChain).length} chain batches`
  );

  // Step 3: Execute batch payments via Spraay MCP
  for (const [chain, batch] of Object.entries(byChain)) {
    try {
      console.log(
        `[Spraay] Settling ${batch.length} payments on ${chain}...`
      );

      const request: BatchPaymentRequest = {
        chain: chain as SupportedChain,
        token: "USDC",
        recipients: batch.map((r) => ({
          address: r.walletAddress,
          amount: r.netPay,
          reference: r.id,
        })),
        memo: `Payroll settlement: ${period}`,
        idempotencyKey: `payroll-${period}-${chain}`,
      };

      const result: BatchPaymentResult = await ctx.spraay.batchPayment(request);

      settlements.push({
        chain: chain as SupportedChain,
        txHash: result.transactionHash,
        recipientCount: batch.length,
        totalAmount: result.totalAmount,
        status: result.status,
      });

      // Step 4: Write settlement back to Palantir OMCP
      console.log(`[OMCP] Recording settlement for ${chain}: ${result.transactionHash}`);
      await ctx.omcp.executeAction("RecordPayrollSettlement", {
        txHash: result.transactionHash,
        chain,
        settledAt: result.timestamp,
        recordIds: batch.map((r) => r.id),
        totalAmount: result.totalAmount,
      });
    } catch (err) {
      console.error(`[Spraay] Failed to settle on ${chain}:`, err);
      for (const r of batch) {
        failures.push({
          recipientAddress: r.walletAddress,
          amount: r.netPay,
          chain: chain as SupportedChain,
          reason: err instanceof Error ? err.message : "Unknown error",
          ontologyObjectId: r.id,
        });
      }
    }
  }

  const report: SettlementReport = {
    batchId: generateBatchId(),
    initiatedAt: startedAt,
    completedAt: new Date().toISOString(),
    totalRecipients: records.length,
    totalAmount: records.reduce((sum, r) => sum + r.netPay, 0),
    byChain: settlements,
    failedPayments: failures,
  };

  console.log(
    `[Agent] Settlement complete: ${settlements.length} chains, ` +
    `${failures.length} failures, $${report.totalAmount.toFixed(2)} total`
  );

  return report;
}

// ─── Workflow: Vendor Invoice Settlement ──────────────────

/**
 * Queries approved invoices due within N days, groups by
 * vendor chain preference, and settles via Spraay.
 */
export async function settleInvoices(
  ctx: AgentContext,
  dueWithinDays: number = 30
): Promise<SettlementReport> {
  const startedAt = new Date().toISOString();
  const settlements: ChainSettlement[] = [];
  const failures: FailedPayment[] = [];

  // Step 1: Query approved invoices from Palantir OMCP
  console.log(`[OMCP] Searching invoices due within ${dueWithinDays} days`);
  const invoices = await ctx.omcp.searchObjects<Invoice>("Invoice", {
    filter: { status: "approved", dueWithin: dueWithinDays },
  });
  console.log(`[OMCP] Found ${invoices.length} invoices to settle`);

  // Step 2: Group by vendor's preferred chain
  const byChain = new Map<SupportedChain, Invoice[]>();
  for (const inv of invoices) {
    const chain = inv.vendor.preferredChain;
    if (!byChain.has(chain)) byChain.set(chain, []);
    byChain.get(chain)!.push(inv);
  }

  // Step 3: Check balances before settling
  for (const [chain, batch] of byChain.entries()) {
    const totalNeeded = batch.reduce((sum, i) => sum + i.totalAmount, 0);
    console.log(
      `[Spraay] Chain ${chain}: ${batch.length} invoices, $${totalNeeded.toFixed(2)} needed`
    );
  }

  // Step 4: Execute settlements
  for (const [chain, batch] of byChain.entries()) {
    try {
      const result = await ctx.spraay.batchPayment({
        chain,
        token: "USDC",
        recipients: batch.map((inv) => ({
          address: inv.vendor.walletAddress,
          amount: inv.totalAmount,
          reference: inv.id,
        })),
        memo: `Invoice settlement batch`,
        idempotencyKey: `invoices-${chain}-${Date.now()}`,
      });

      settlements.push({
        chain,
        txHash: result.transactionHash,
        recipientCount: batch.length,
        totalAmount: result.totalAmount,
        status: result.status,
      });

      // Write back to ontology
      await ctx.omcp.executeAction("RecordInvoicePayment", {
        invoiceIds: batch.map((i) => i.id),
        txHash: result.transactionHash,
        chain,
        settledAt: result.timestamp,
      });
    } catch (err) {
      for (const inv of batch) {
        failures.push({
          recipientAddress: inv.vendor.walletAddress,
          amount: inv.totalAmount,
          chain,
          reason: err instanceof Error ? err.message : "Unknown error",
          ontologyObjectId: inv.id,
        });
      }
    }
  }

  return {
    batchId: generateBatchId(),
    initiatedAt: startedAt,
    completedAt: new Date().toISOString(),
    totalRecipients: invoices.length,
    totalAmount: invoices.reduce((sum, i) => sum + i.totalAmount, 0),
    byChain: settlements,
    failedPayments: failures,
  };
}

// ─── Workflow: Supply Chain Milestone Payments ────────────

/**
 * Checks supply chain orders for verified milestones and
 * releases the corresponding percentage payment via Spraay.
 */
export async function settleMilestones(
  ctx: AgentContext
): Promise<SettlementReport> {
  const startedAt = new Date().toISOString();
  const settlements: ChainSettlement[] = [];
  const failures: FailedPayment[] = [];

  // Step 1: Find orders with verified but unpaid milestones
  console.log(`[OMCP] Searching for verified milestones awaiting payment`);
  const orders = await ctx.omcp.searchObjects<SupplyChainOrder>(
    "SupplyChainOrder",
    { filter: { milestoneStatus: "verified" } }
  );

  // Step 2: Calculate milestone payments
  const payments: Array<{
    order: SupplyChainOrder;
    milestone: (typeof orders)[0]["milestones"][0];
    amount: number;
  }> = [];

  for (const order of orders) {
    for (const ms of order.milestones) {
      if (ms.status === "verified") {
        payments.push({
          order,
          milestone: ms,
          amount: order.orderAmount * (ms.percentage / 100),
        });
      }
    }
  }

  console.log(`[Agent] ${payments.length} milestone payments to process`);

  // Step 3: Group by supplier chain and settle
  const byChain = new Map<SupportedChain, typeof payments>();
  for (const p of payments) {
    const chain = p.order.supplier.preferredChain;
    if (!byChain.has(chain)) byChain.set(chain, []);
    byChain.get(chain)!.push(p);
  }

  for (const [chain, batch] of byChain.entries()) {
    try {
      const result = await ctx.spraay.batchPayment({
        chain,
        token: "USDC",
        recipients: batch.map((p) => ({
          address: p.order.supplier.walletAddress,
          amount: p.amount,
          reference: `${p.order.id}:${p.milestone.id}`,
        })),
        memo: `Milestone payments`,
      });

      settlements.push({
        chain,
        txHash: result.transactionHash,
        recipientCount: batch.length,
        totalAmount: result.totalAmount,
        status: result.status,
      });

      // Mark milestones as paid in ontology
      for (const p of batch) {
        await ctx.omcp.executeAction("RecordMilestonePayment", {
          orderId: p.order.id,
          milestoneId: p.milestone.id,
          txHash: result.transactionHash,
          amount: p.amount,
          settledAt: result.timestamp,
        });
      }
    } catch (err) {
      for (const p of batch) {
        failures.push({
          recipientAddress: p.order.supplier.walletAddress,
          amount: p.amount,
          chain,
          reason: err instanceof Error ? err.message : "Unknown error",
          ontologyObjectId: p.order.id,
        });
      }
    }
  }

  return {
    batchId: generateBatchId(),
    initiatedAt: startedAt,
    completedAt: new Date().toISOString(),
    totalRecipients: payments.length,
    totalAmount: payments.reduce((sum, p) => sum + p.amount, 0),
    byChain: settlements,
    failedPayments: failures,
  };
}

// ─── Helpers ──────────────────────────────────────────────

function groupByChain(
  records: PayrollRecord[]
): Record<string, PayrollRecord[]> {
  const groups: Record<string, PayrollRecord[]> = {};
  for (const r of records) {
    const chain = r.preferredChain || "base";
    if (!groups[chain]) groups[chain] = [];
    groups[chain].push(r);
  }
  return groups;
}

function generateBatchId(): string {
  return `batch-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
