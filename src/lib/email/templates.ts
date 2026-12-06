// src/lib/email/templates.ts
import { formatAudCents } from "@/lib/stripe";
import { escapeHtml, sanitizeSafeUrl } from "@/lib/security/sanitize";
import type { WarehouseCode } from "@/types/commerce";

export interface TaxInvoiceEmailParams {
  orderNumber: string;
  customerEmail: string;
  totalCents: number;
  gstCents: number;
  shippingCents: number;
  abnNumber?: string;
  dispatchWarehouse: WarehouseCode;
  items: Array<{ name: string; quantity: number; lineTotalCents: number }>;
}

/**
 * Generates an Australian Consumer Law & ATO-compliant GST Tax Invoice email body.
 * Automatically prints ABN when total exceeds A$82.50.
 */
export function buildOrderTaxInvoiceEmailHtml(
  params: TaxInvoiceEmailParams
): string {
  const showAbn = params.totalCents >= 8250;
  const abn = params.abnNumber || process.env.NEXT_PUBLIC_COMPANY_ABN || "ABN 00 000 000 000";
  const hub =
    params.dispatchWarehouse === "BNE_QLD_4207"
      ? "Holmview QLD 4207"
      : "Thornleigh NSW 2120";

  const rowsHtml = params.items
    .map(
      (item) =>
        `<tr>
          <td style="padding:8px 0;border-bottom:1px solid #e4efe9;">${Number(item.quantity) || 1}x ${escapeHtml(item.name)}</td>
          <td style="padding:8px 0;border-bottom:1px solid #e4efe9;text-align:right;">${formatAudCents(item.lineTotalCents)}</td>
        </tr>`
    )
    .join("");

  return `
    <div style="font-family:Inter,Arial,sans-serif;background:#F9F8F4;padding:32px;color:#1C3A2F;">
      <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border-radius:16px;padding:28px;border:1px solid rgba(28,58,47,0.1);">
        <h1 style="margin:0 0 8px;font-size:22px;">Thanks for swapping with My Happy Earth</h1>
        <p style="margin:0 0 16px;font-size:14px;color:#4b6358;">
          Order <strong>${escapeHtml(params.orderNumber)}</strong> • Dispatched from ${escapeHtml(hub)}
        </p>
        ${
          showAbn
            ? `<p style="background:#E4EFE9;padding:8px 12px;border-radius:8px;font-size:12px;font-weight:600;">TAX INVOICE • My Happy Earth Pty Ltd • ${escapeHtml(abn)}</p>`
            : ""
        }
        <table style="width:100%;border-collapse:collapse;font-size:14px;margin:16px 0;">
          ${rowsHtml}
          <tr>
            <td style="padding:8px 0;">AusPost Carbon-Neutral Shipping</td>
            <td style="padding:8px 0;text-align:right;">${params.shippingCents === 0 ? "FREE" : formatAudCents(params.shippingCents)}</td>
          </tr>
          <tr>
            <td style="padding:8px 0;font-weight:bold;">Total Paid (AUD)</td>
            <td style="padding:8px 0;text-align:right;font-weight:bold;">${formatAudCents(params.totalCents)}</td>
          </tr>
          <tr>
            <td style="padding:4px 0;font-size:12px;color:#4b6358;">Includes 10% GST</td>
            <td style="padding:4px 0;font-size:12px;color:#4b6358;text-align:right;">${formatAudCents(params.gstCents)}</td>
          </tr>
        </table>
      </div>
    </div>
  `;
}

/**
 * Generates 3-step Abandoned Cart recovery email copy (1h, 24h, 72h with 10% code).
 */
export function buildAbandonedCartEmailHtml(params: {
  stage: 1 | 2 | 3;
  recoveryUrl: string;
}): { subject: string; html: string } {
  const copyByStage = {
    1: {
      subject: "Forgot your plastic-free swap kit?",
      headline: "Your swap bag is waiting in Sydney / Brisbane",
      cta: "Complete Your Order",
      code: "",
    },
    2: {
      subject: "Still deciding? Same-day Aussie dispatch is ready",
      headline: "Every small kitchen or bathroom swap adds up",
      cta: "Return to Your Bag",
      code: "",
    },
    3: {
      subject: "Take 10% off your starter swaps with code SWAP10",
      headline: "Here is 10% off to make your first swap effortless",
      cta: "Claim 10% Off (SWAP10)",
      code: "SWAP10",
    },
  }[params.stage];

  return {
    subject: copyByStage.subject,
    html: `
      <div style="font-family:Inter,Arial,sans-serif;background:#F9F8F4;padding:32px;color:#1C3A2F;">
        <div style="max-width:540px;margin:0 auto;background:#FFFFFF;border-radius:16px;padding:28px;">
          <h2 style="margin-top:0;">${copyByStage.headline}</h2>
          ${
            copyByStage.code
              ? `<p style="font-size:14px;">Use code <strong>${copyByStage.code}</strong> at checkout for 10% off.</p>`
              : ""
          }
          <a href="${escapeHtml(sanitizeSafeUrl(params.recoveryUrl, "/checkout"))}" style="display:inline-block;margin-top:12px;background:#C85A32;color:#FFFFFF;padding:12px 24px;border-radius:999px;text-decoration:none;font-weight:bold;">
            ${copyByStage.cta}
          </a>
        </div>
      </div>
    `,
  };
}
