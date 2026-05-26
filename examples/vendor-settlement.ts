/**
 * Example: Vendor Invoice Settlement
 *
 * Demonstrates an AI agent querying approved invoices from
 * a Palantir Foundry ontology, grouping by vendor chain
 * preference, and settling via Spraay batch payments.
 *
 * Usage:
 *   npx ts-node examples/vendor-settlement.ts
 */

import { createMockOmcpClient } from "../src/palantir-mock";
import { createMockSpraayClient } from "../src/spraay-mock";
import { settleInvoices } from "../src/agent";

async function main() {
  console.log("═══════════════════════════════════════════════════");
  console.log("  Spraay × Palantir — Vendor Invoice Settlement");
  console.log("═══════════════════════════════════════════════════\n");

  const ctx = {
    omcp: createMockOmcpClient(),
    spraay: createMockSpraayClient(),
  };

  // Settle all approved invoices due within 60 days
  const report = await settleInvoices(ctx, 60);

  console.log("\n───────────────────────────────────────────────────");
  console.log("  Settlement Report");
  console.log("───────────────────────────────────────────────────");
  console.log(`  Batch ID:      ${report.batchId}`);
  console.log(`  Invoices Paid: ${report.totalRecipients}`);
  console.log(`  Total Amount:  $${report.totalAmount.toFixed(2)}`);
  console.log(`  Chains Used:   ${report.byChain.length}`);
  console.log(`  Failed:        ${report.failedPayments.length}`);
  console.log("");

  for (const chain of report.byChain) {
    console.log(`  [${chain.chain}] ${chain.recipientCount} invoices`);
    console.log(`    Amount: $${chain.totalAmount.toFixed(2)}`);
    console.log(`    Tx:     ${chain.txHash}`);
    console.log(`    Status: ${chain.status}`);
    console.log("");
  }

  console.log("═══════════════════════════════════════════════════\n");
}

main().catch(console.error);
