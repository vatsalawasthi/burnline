import { Resend } from "resend";
import { formatUsd } from "./format";
import type { AuditResult } from "./types";

export async function sendReportEmail(params: {
  to: string;
  intent: "save_report" | "book_call" | "price_alert";
  reportUrl: string;
  result: AuditResult;
}): Promise<{ sent: boolean; mode: "resend" | "console" | "error" }> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL ?? "Burnline <reports@burnline.dev>";

  const subject =
    params.intent === "price_alert"
      ? "Burnline: you're subscribed to LLM price-drop alerts"
      : `Your Burnline LLM cost audit (${formatUsd(params.result.monthlySavings)}/mo in potential savings)`;

  const intro =
    params.intent === "book_call"
      ? "Thanks for requesting a walkthrough with Meterline. Here is your saved cost breakdown before we chat."
      : params.intent === "price_alert"
        ? "Your setup is already lean, so we didn't invent savings. We'll email you if a provider drops pricing for your stack."
        : "Here is the shareable link to your Burnline LLM cost breakdown.";

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #18181b; max-width: 560px; line-height: 1.5;">
      <p style="font-family: monospace; font-size: 13px; color: #5f5d57; margin: 0 0 16px;">BURNLINE</p>
      <h1 style="font-size: 20px; margin: 0 0 12px;">Your LLM Cost Audit</h1>
      <p style="font-size: 15px; margin: 0 0 20px; color: #3f3f46;">${intro}</p>
      <table style="width: 100%; border-collapse: collapse; border: 1px solid #e4e1da; margin-bottom: 24px;">
        <tr>
          <td style="padding: 12px 16px; border-bottom: 1px solid #e4e1da; color: #5f5d57; font-size: 13px;">Current monthly spend</td>
          <td style="padding: 12px 16px; border-bottom: 1px solid #e4e1da; text-align: right; font-family: monospace; font-size: 14px;">${formatUsd(params.result.currentMonthlySpend)}</td>
        </tr>
        <tr>
          <td style="padding: 12px 16px; border-bottom: 1px solid #e4e1da; color: #5f5d57; font-size: 13px;">Optimised monthly spend</td>
          <td style="padding: 12px 16px; border-bottom: 1px solid #e4e1da; text-align: right; font-family: monospace; font-size: 14px;">${formatUsd(params.result.optimisedMonthlySpend)}</td>
        </tr>
        <tr>
          <td style="padding: 12px 16px; font-weight: 600; font-size: 14px;">Potential annual savings</td>
          <td style="padding: 12px 16px; text-align: right; font-family: monospace; font-weight: 600; color: #0f6b4e; font-size: 15px;">${formatUsd(params.result.annualSavings)}</td>
        </tr>
      </table>
      <a href="${params.reportUrl}" style="display: inline-block; background: #0f6b4e; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 6px; font-size: 14px; font-weight: 500;">Open public report</a>
      <p style="font-size: 12px; color: #71717a; margin-top: 24px;">Note: Your email and company name are stripped from the public link (${params.reportUrl}).</p>
    </div>
  `;

  if (!apiKey) {
    console.info("[burnline:email:console]", { to: params.to, subject, reportUrl: params.reportUrl });
    return { sent: true, mode: "console" };
  }

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to: params.to,
      subject,
      html,
    });
    if (error) {
      console.error("[burnline:email:error]", error);
      return { sent: false, mode: "error" };
    }
    return { sent: true, mode: "resend" };
  } catch (err) {
    console.error("[burnline:email:exception]", err);
    return { sent: false, mode: "error" };
  }
}
