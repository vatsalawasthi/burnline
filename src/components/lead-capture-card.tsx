"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, Copy, Mail, PhoneCall, Bell } from "lucide-react";
import { formatUsd } from "@/lib/format";
import type { AuditResult, LeverToggles, WorkloadLine } from "@/lib/types";

interface LeadCaptureCardProps {
  result: AuditResult;
  workloadLines: WorkloadLine[];
  enabledLevers: LeverToggles;
  onReportCreated: (slug: string, url: string) => void;
}

export function LeadCaptureCard({
  result,
  workloadLines,
  enabledLevers,
  onReportCreated,
}: LeadCaptureCardProps) {
  const defaultIntent =
    result.savingsBand === "high"
      ? "book_call"
      : result.savingsBand === "minimal"
        ? "price_alert"
        : "save_report";

  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [monthlySpendBand, setMonthlySpendBand] = useState("");
  const [intent, setIntent] = useState<"save_report" | "book_call" | "price_alert">(defaultIntent);

  // Reset the selected action whenever the workload crosses a savings band
  // (e.g., switching from a high-savings preset to an already-lean stack).
  useEffect(() => {
    setIntent(defaultIntent);
  }, [defaultIntent]);
  const [status, setStatus] = useState<"idle" | "submitting" | "done" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [shareUrl, setShareUrl] = useState("");
  const [copied, setCopied] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus("submitting");
    setErrorMsg("");

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          companyName: companyName || undefined,
          role: role || undefined,
          monthlySpendBand: monthlySpendBand || "",
          intent,
          workloadLines,
          enabledLevers,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        slug?: string;
        shareUrl?: string;
        message?: string;
      };
      if (!res.ok || !data.ok || !data.shareUrl || !data.slug) {
        setStatus("error");
        setErrorMsg(data.message ?? "Could not save your report. Please try again.");
        return;
      }

      setShareUrl(data.shareUrl);
      setStatus("done");
      onReportCreated(data.slug, data.shareUrl);
    } catch {
      setStatus("error");
      setErrorMsg("Network error while saving report. Please try again.");
    }
  }

  async function handleCopy() {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const heading =
    result.savingsBand === "high"
      ? `Capture ${formatUsd(result.annualSavings)}/yr+ — save report or talk to Meterline`
      : result.savingsBand === "minimal"
        ? "Get alerted when prices drop for your stack"
        : "Email yourself this report + get a shareable link";

  const subcopy =
    result.savingsBand === "high"
      ? "Because you're leaving over $1,000/month on the table, Meterline's routing gateway and flat 20% committed-capacity rates could compound these savings further. Your email and company are stripped from the public URL."
      : result.savingsBand === "minimal"
        ? "Your setup is already lean — we won't invent fake savings. Leave your email and we'll ping you if any provider drops token prices on the models you use."
        : "Save a permanent public link to share with your team or co-founder. Email and company name are stripped from the public page.";

  const Icon =
    result.savingsBand === "high"
      ? PhoneCall
      : result.savingsBand === "minimal"
        ? Bell
        : Mail;

  if (status === "done") {
    return (
      <div className="rounded-xl border border-[#0F6B4E]/30 bg-[#ECF5F1] p-6">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#0F6B4E]" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-semibold text-[#18181B]">
              {intent === "price_alert"
                ? "You're subscribed to price-drop alerts."
                : intent === "book_call"
                  ? "Report saved — Meterline will follow up shortly."
                  : "Report saved and emailed."}
            </h3>
            <p className="mt-1 text-sm text-[#3F3F46]">
              Share this public link — email and company name are stripped automatically:
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                readOnly
                value={shareUrl}
                aria-label="Shareable report URL"
                className="flex-1 rounded-md border border-[#C6DDD3] bg-white px-3 py-2 font-mono text-xs text-[#18181B]"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#0F6B4E] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#0B543D]"
              >
                <Copy className="h-4 w-4" aria-hidden="true" />
                {copied ? "Copied" : "Copy link"}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`rounded-xl border p-6 ${
        result.savingsBand === "high"
          ? "border-[#0F6B4E] bg-[#F4FBF8]"
          : "border-[#E4E1DA] bg-white"
      }`}
    >
      <div className="mb-4 flex items-start gap-3">
        <div
          className={`mt-0.5 rounded-md p-2 ${
            result.savingsBand === "high"
              ? "bg-[#0F6B4E] text-white"
              : "bg-[#F3F1EC] text-[#18181B]"
          }`}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </div>
        <div>
          <h3 className="text-base font-semibold tracking-tight text-[#18181B]">{heading}</h3>
          <p className="mt-1 text-sm text-[#5F5D57]">{subcopy}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {result.savingsBand !== "minimal" && (
          <fieldset className="flex flex-wrap gap-2">
            <legend className="sr-only">Choose what you want to do</legend>
            {[
              { id: "save_report", label: "Save & email report" },
              { id: "book_call", label: "Request Meterline call" },
              { id: "price_alert", label: "Price-drop alerts only" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setIntent(opt.id as "save_report" | "book_call" | "price_alert")}
                className={`rounded-md border px-3 py-1.5 text-xs font-medium transition ${
                  intent === opt.id
                    ? "border-[#0F6B4E] bg-[#0F6B4E] text-white"
                    : "border-[#D9D5CC] bg-white text-[#3F3F46] hover:border-[#18181B]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </fieldset>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="lead-email" className="mb-1 block text-xs font-medium text-[#3F3F46]">
              Work email <span className="text-[#B45309]">*</span>
            </label>
            <input
              id="lead-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@company.com"
              className="w-full rounded-md border border-[#D4D0C7] bg-white px-3 py-2 text-sm text-[#18181B] placeholder:text-[#6B6760] focus:border-[#0F6B4E] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/20"
            />
          </div>

          <div>
            <label htmlFor="lead-company" className="mb-1 block text-xs font-medium text-[#3F3F46]">
              Company <span className="text-[#5F5D57]">(optional, stripped from public URL)</span>
            </label>
            <input
              id="lead-company"
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Acme Labs"
              className="w-full rounded-md border border-[#D4D0C7] bg-white px-3 py-2 text-sm text-[#18181B] placeholder:text-[#6B6760] focus:border-[#0F6B4E] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/20"
            />
          </div>

          <div>
            <label htmlFor="lead-role" className="mb-1 block text-xs font-medium text-[#3F3F46]">
              Role <span className="text-[#5F5D57]">(optional)</span>
            </label>
            <input
              id="lead-role"
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="CTO / Staff Engineer"
              className="w-full rounded-md border border-[#D4D0C7] bg-white px-3 py-2 text-sm text-[#18181B] placeholder:text-[#6B6760] focus:border-[#0F6B4E] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/20"
            />
          </div>

          <div>
            <label htmlFor="lead-spend" className="mb-1 block text-xs font-medium text-[#3F3F46]">
              Monthly LLM spend <span className="text-[#5F5D57]">(optional)</span>
            </label>
            <select
              id="lead-spend"
              value={monthlySpendBand}
              onChange={(e) => setMonthlySpendBand(e.target.value)}
              className="w-full rounded-md border border-[#D4D0C7] bg-white px-3 py-2 text-sm text-[#18181B] focus:border-[#0F6B4E] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/20"
            >
              <option value="">Prefer not to say</option>
              <option value="under_500">Under $500/mo</option>
              <option value="500_2k">$500 – $2,000/mo</option>
              <option value="2k_10k">$2,000 – $10,000/mo</option>
              <option value="10k_50k">$10,000 – $50,000/mo</option>
              <option value="over_50k">$50,000+/mo</option>
            </select>
          </div>
        </div>

        {errorMsg && (
          <p role="alert" className="text-sm font-medium text-[#B45309]">
            {errorMsg}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs text-[#5F5D57]">
            No spam, no account created. Max 5 submissions/hour per IP.
          </p>
          <button
            type="submit"
            disabled={status === "submitting"}
            className="rounded-md bg-[#0F6B4E] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0B543D] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {status === "submitting"
              ? "Saving..."
              : intent === "book_call"
                ? "Save report & request call"
                : intent === "price_alert"
                  ? "Notify me on price drops"
                  : "Email me this report"}
          </button>
        </div>
      </form>
    </div>
  );
}
