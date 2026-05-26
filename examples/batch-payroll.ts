/**
 * Example: Batch Payroll Settlement
 *
 * Demonstrates an AI agent reading approved payroll records
 * from a Palantir Foundry ontology and settling them as a
 * batch USDC payment through Spraay Protocol.
 *
 * Usage:
 *   npx ts-node examples/batch-payroll.ts
 *
 * In production, replace the mock clients with real MCP
 * connections configured in mcp-config.json.
 */

import { createMockOmcpClient } from "../src/palantir-mock";
import { createMockSpraayClient } from "../src/spraay-mock";
import { settlePayroll } from "../src/agent";

async function main() {
  console.log("═══════════════════════════════════════════════════");
  console.log("  Spraay × Palantir — Batch Payroll Settlement");
  console.log("═══════════════════════════════════════════════════\n");

  // In production, these come from MCP server connections
  const ctx = {
    omcp: createMockOmcpClient(),
    spraay: createMockSpraayClient(),
  };

  const report = await settlePayroll(ctx, "2026-Q2");

  console.log("\n───────────────────────────────────────────────────");
  console.log("  Settlement Report");
  console.log("───────────────────────────────────────────────────");
  console.log(`  Batch ID:      ${report.batchId}`);
  console.log(`  Recipients:    ${report.totalRecipients}`);
  console.log(`  Total Amount:  $${report.totalAmount.toFixed(2)}`);
  console.log(`  Chains Used:   ${report.byChain.length}`);
  console.log(`  Failed:        ${report.failedPayments.length}`);
  console.log("");

  for (const chain of report.byChain) {
    console.log(`  [${chain.chain}] ${chain.recipientCount} recipients`);
    console.log(`    Amount: $${chain.totalAmount.toFixed(2)}`);
    console.log(`    Tx:     ${chain.txHash}`);
    console.log(`    Status: ${chain.status}`);
    console.log("");
  }

  console.log("═══════════════════════════════════════════════════\n");
}

main().catch(console.error);
