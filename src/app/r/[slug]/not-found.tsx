import Link from "next/link";

export default function ReportNotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF9F6] px-5 text-[#18181B]">
      <div className="w-full max-w-md rounded-xl border border-[#E4E1DA] bg-white p-8 text-center">
        <p className="font-mono text-xs uppercase tracking-widest text-[#5F5D57]">
          BURNLINE · 404
        </p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-[#18181B]">
          Report not found
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#5F5D57]">
          This shared audit link doesn&apos;t exist or may have been mistyped. You can run a fresh
          LLM cost breakdown in under 60 seconds with zero login.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-md bg-[#0F6B4E] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0B543D]"
        >
          Run a free audit →
        </Link>
      </div>
    </div>
  );
}
