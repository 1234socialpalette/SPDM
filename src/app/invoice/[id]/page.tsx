import Link from "next/link";
import { notFound } from "next/navigation";
import PrintButton from "@/components/PrintButton";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const AGENCY = {
  name: "Social Palette Digital Solution LLP",
  llpin: "ACZ-9288",
  address: "Wakad, Pune, Maharashtra, India",
  phone: "+91 70304 26386",
  email: "connect@socialpalette.in",
  web: "socialpalette.in",
};

const inr = (v: number) => "₹" + v.toLocaleString("en-IN", { maximumFractionDigits: 2, minimumFractionDigits: v % 1 ? 2 : 0 });
const date = (iso?: string | null) => (iso ? new Date(iso + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—");

function fy(iso: string) {
  const [y, m] = iso.split("-").map(Number);
  const start = m >= 4 ? y : y - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
}

// Indian-style amount in words, e.g. 35000 -> "Thirty Five Thousand".
function words(num: number): string {
  const a = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const b = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  const two = (n: number) => (n < 20 ? a[n] : `${b[Math.floor(n / 10)]}${n % 10 ? " " + a[n % 10] : ""}`);
  const three = (n: number) => (n >= 100 ? `${a[Math.floor(n / 100)]} Hundred${n % 100 ? " " + two(n % 100) : ""}` : two(n));
  if (num === 0) return "Zero";
  let n = Math.floor(num);
  const parts: string[] = [];
  const crore = Math.floor(n / 1e7); n %= 1e7;
  const lakh = Math.floor(n / 1e5); n %= 1e5;
  const thousand = Math.floor(n / 1e3); n %= 1e3;
  if (crore) parts.push(`${three(crore)} Crore`);
  if (lakh) parts.push(`${two(lakh)} Lakh`);
  if (thousand) parts.push(`${two(thousand)} Thousand`);
  if (n) parts.push(three(n));
  return parts.join(" ");
}

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sb = await createClient();
  const { data: p } = await sb.from("payments").select("*").eq("id", Number(id)).maybeSingle();
  if (!p) notFound();
  const { data: c } = p.client_id ? await sb.from("clients").select("name, contact, phone, email").eq("id", p.client_id).maybeSingle() : { data: null };

  const received = Number(p.received || 0);
  const due = Number(p.amount_due || 0);
  const billed = received > 0 ? received : due;
  const issueDate = (p.received_on as string | null) ?? (p.due_date as string | null) ?? new Date().toISOString().slice(0, 10);
  const number = `SP/${fy(issueDate)}/${String(p.id).padStart(4, "0")}`;
  const paid = received > 0;

  return (
    <div className="min-h-screen bg-neutral-200 py-8 print:bg-white print:py-0">
      <style>{`@page { size: A4; margin: 14mm; } @media print { .no-print { display: none !important; } body { background: #fff !important; } }`}</style>
      <div className="no-print mx-auto mb-4 flex max-w-[800px] items-center justify-between px-2">
        <Link href="/money" className="text-sm text-neutral-700 hover:underline">← Back to Money</Link>
        <div className="flex items-center gap-3">
          <span className="text-xs text-neutral-600">In the print window choose “Save as PDF”.</span>
          <PrintButton />
        </div>
      </div>

      <div className="mx-auto max-w-[800px] bg-white p-10 text-neutral-900 shadow-sm print:max-w-none print:p-0 print:shadow-none" style={{ fontFamily: "Inter, Arial, sans-serif" }}>
        <div className="flex items-start justify-between border-b-4 border-[#c9a227] pb-6">
          <div>
            <div className="text-[11px] tracking-[0.25em] text-[#a8861b]">SOCIAL PALETTE</div>
            <div className="mt-1 text-xl font-bold">{AGENCY.name}</div>
            <div className="mt-2 text-xs leading-5 text-neutral-600">
              LLPIN: {AGENCY.llpin}<br />{AGENCY.address}<br />{AGENCY.phone} · {AGENCY.email} · {AGENCY.web}
            </div>
          </div>
          <div className="text-right">
            <div className="text-3xl font-bold tracking-wide">INVOICE</div>
            <div className="mt-2 text-xs leading-5 text-neutral-600">
              <div><span className="text-neutral-500">Invoice no.</span> <b className="text-neutral-900">{number}</b></div>
              <div><span className="text-neutral-500">Date</span> <b className="text-neutral-900">{date(issueDate)}</b></div>
              {p.due_date && !paid && <div><span className="text-neutral-500">Due</span> <b className="text-neutral-900">{date(p.due_date)}</b></div>}
            </div>
            <div className={`mt-3 inline-block rounded px-3 py-1 text-xs font-bold ${paid ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>{paid ? "PAID" : "PAYMENT DUE"}</div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-6 text-sm">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">Billed to</div>
            <div className="mt-1 text-base font-semibold">{c?.name ?? "Client"}</div>
            <div className="text-xs leading-5 text-neutral-600">
              {c?.contact && <div>{c.contact}</div>}
              {c?.phone && <div>{c.phone}</div>}
              {c?.email && <div>{c.email}</div>}
            </div>
          </div>
          {paid && (
            <div className="text-right">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">Payment</div>
              <div className="mt-1 text-xs leading-5 text-neutral-600">
                Received on {date(p.received_on)}{p.mode ? <><br />Mode: {p.mode}</> : null}
              </div>
            </div>
          )}
        </div>

        <table className="mt-8 w-full text-sm">
          <thead>
            <tr className="bg-neutral-900 text-left text-xs uppercase tracking-wider text-white">
              <th className="px-3 py-2 w-10">#</th>
              <th className="px-3 py-2">Description</th>
              <th className="px-3 py-2 text-right w-40">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-neutral-200 align-top">
              <td className="px-3 py-3">1</td>
              <td className="px-3 py-3">
                <div className="font-medium">{p.details || p.service || "Professional services"}</div>
                {p.service && p.details && <div className="text-xs text-neutral-500">{p.service}</div>}
              </td>
              <td className="px-3 py-3 text-right">{inr(billed)}</td>
            </tr>
          </tbody>
        </table>

        <div className="mt-4 flex justify-end">
          <div className="w-72 text-sm">
            <div className="flex justify-between py-1"><span className="text-neutral-500">Subtotal</span><span>{inr(billed)}</span></div>
            <div className="flex justify-between py-1"><span className="text-neutral-500">GST</span><span>Not applicable</span></div>
            <div className="mt-1 flex justify-between border-t-2 border-neutral-900 pt-2 text-base font-bold"><span>Total</span><span>{inr(billed)}</span></div>
            {paid && received < due && <div className="flex justify-between py-1 text-xs text-neutral-500"><span>Balance still due</span><span>{inr(due - received)}</span></div>}
          </div>
        </div>
        <div className="mt-3 text-xs text-neutral-600">Amount in words: <b className="text-neutral-800">Rupees {words(billed)} Only</b></div>

        <div className="mt-12 grid grid-cols-2 gap-6 text-xs text-neutral-600">
          <div>
            <div className="font-semibold text-neutral-800">Note</div>
            <div className="mt-1 leading-5">GST not charged (supplier not registered under GST).<br />Thank you for your business.</div>
          </div>
          <div className="text-right">
            <div className="mt-10 border-t border-neutral-400 pt-1 inline-block min-w-48">For {AGENCY.name}<br />Authorised signatory</div>
          </div>
        </div>
      </div>
    </div>
  );
}
