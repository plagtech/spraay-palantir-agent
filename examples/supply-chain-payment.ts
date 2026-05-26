/**
 * Example: Supply Chain Milestone Payments
 *
 * Demonstrates an AI agent checking supply chain orders for
 * verified milestones and releasing the corresponding
 * percentage payment through Spraay.
 *
 * Usage:
 *   npx ts-node examples/supply-chain-payment.ts
 */

import { createMockOmcpClient } from "../src/palantir-mock";
import { createMockSpraayClient } from "../src/spraay-mock";
import { settleMilestones } from "../src/agent";

async function main() {
  console.log("═══════════════════════════════════════════════════");
  console.log("  Spraay × Palantir — Supply Chain Milestones");
  console.log("═══════════════════════════════════════════════════\n");

  const ctx = {
    omcp: createMockOmcpClient(),
    spraay: createMockSpraayClient(),
  };

  const report = await settleMilestones(ctx);

  console.log("\n───────────────────────────────────────────────────");
  console.log("  Settlement Report");
  console.log("───────────────────────────────────────────────────");
  console.log(`  Batch ID:       ${report.batchId}`);
  console.log(`  Milestones Paid: ${report.totalRecipients}`);
  console.log(`  Total Released:  $${report.totalAmount.toFixed(2)}`);
  console.log(`  Chains Used:     ${report.byChain.length}`);
  console.log(`  Failed:          ${report.failedPayments.length}`);
  console.log("");

  for (const chain of report.byChain) {
    console.log(`  [${chain.chain}] ${chain.recipientCount} milestones`);
    console.log(`    Released: $${chain.totalAmount.toFixed(2)}`);
    console.log(`    Tx:       ${chain.txHash}`);
    console.log(`    Status:   ${chain.status}`);
    console.log("");
  }

  console.log("═══════════════════════════════════════════════════\n");
}

main().catch(console.error);
