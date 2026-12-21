import Link from "next/link";
import DeleteButton from "@/components/DeleteButton";
import { createClient } from "@/lib/supabase/server";
import { Badge, Empty, PageHead, Section } from "@/components/ui";
import { TASK_STATUS, d, inr, todayISO } from "@/lib/format";
import { saveClient, saveTask, setTaskStatus } from "../../actions";

type SP = Promise<{ client?: string; show?: string; addClient?: string; editClient?: string }>;

export default async function ClientsPage({ searchParams }: { searchParams: SP }) {
  const { client, show = "open", addClient, editClient } = await searchParams;
  const sb = await createClient();
  const today = todayISO();

  const [{ data: clients }, tasksRes] = await Promise.all([
    sb.from("clients").select("*").order("status").order("name"),
    (() => {
      let q = sb.from("tasks").select("*, clients(name)");
      if (show === "open") q = q.neq("status", "Done");
      if (show === "done") q = q.eq("status", "Done");
      if (client) q = q.eq("client_id", Number(client));
      return q.order("priority").order("deadline", { ascending: true, nullsFirst: false }).limit(300);
    })(),
  ]);
  const tasks = tasksRes.data ?? [];
  const { data: allOpen } = await sb.from("tasks").select("client_id, deadline").neq("status", "Done");
  const openBy = new Map<number, { open: number; late: number }>();
  allOpen?.forEach((t) => {
    if (!t.client_id) return;
    const c = openBy.get(t.client_id) ?? { open: 0, late: 0 };
    c.open++; if (t.deadline && t.deadline < today) c.late++;
    openBy.set(t.client_id, c);
  });
  const editing = editClient ? clients?.find((c) => c.id === Number(editClient)) : null;

  return (
    <div className="space-y-5">
      <PageHead title="Clients & Tasks" sub="Who you work for and what's due." right={<Link href="/clients?addClient=1" className="btn">+ Add client</Link>} />

      {(addClient || editing) && (
        <Section title={editing ? `Edit ${editing.name}` : "New client"} right={<Link href="/clients" className="text-xs text-[var(--color-muted)]">Close</Link>}>
          <form action={saveClient} className="grid md:grid-cols-4 gap-3 text-sm">
            {editing && <input type="hidden" name="id" value={editing.id} />}
            <input name="name" placeholder="Client name" defaultValue={editing?.name ?? ""} required />
            <select name="type" defaultValue={editing?.type ?? "Client"}><option>Client</option><option>Internal</option></select>
            <select name="status" defaultValue={editing?.status ?? "Active"}><option>Active</option><option>On Hold</option><option>Closed</option></select>
            <select name="billing" defaultValue={editing?.billing ?? "Monthly"}><option>Monthly</option><option>One-time</option><option>Campaign</option><option>Internal</option></select>
            <input name="services" placeholder="Services (comma separated)" defaultValue={editing?.services?.join(", ") ?? ""} className="md:col-span-2" />
            <input name="fee" placeholder="Fee ₹" defaultValue={editing?.fee ?? ""} inputMode="numeric" />
            <input name="contact" placeholder="Contact person" defaultValue={editing?.contact ?? ""} />
            <input name="phone" placeholder="Phone" defaultValue={editing?.phone ?? ""} />
            <input name="main_link" placeholder="Main link (sheet / drive)" defaultValue={editing?.main_link ?? ""} />
            <input name="next_step" placeholder="Next step" defaultValue={editing?.next_step ?? ""} className="md:col-span-2" />
            <input name="notes" placeholder="Notes" defaultValue={editing?.notes ?? ""} className="md:col-span-3" />
            <button className="btn justify-center">Save client</button>
          </form>
        </Section>
      )}

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {clients?.map((c) => {
          const o = openBy.get(c.id);
          return (
            <Link key={c.id} href={`/clients?client=${c.id}`} className={`card p-4 hover:border-[var(--color-accent)] ${client === String(c.id) ? "border-[var(--color-accent)]" : ""} ${c.status !== "Active" ? "opacity-60" : ""}`}>
              <div className="flex items-center gap-2">
                <div className="font-medium truncate">{c.name}</div>
                <span className="ml-auto"><Badge tone={c.status === "Active" ? "green" : c.status === "On Hold" ? "gold" : "gray"}>{c.status}</Badge></span>
              </div>
              <div className="text-xs text-[var(--color-muted)] mt-1 truncate">{c.services?.join(", ") || "—"}</div>
              <div className="text-xs mt-2 flex gap-3">
                <span>{c.fee ? `${inr(c.fee)} · ${c.billing}` : c.billing ?? ""}</span>
                <span className="ml-auto">{o?.open ?? 0} open</span>
                {o?.late ? <span className="text-red-300">{o.late} late</span> : null}
              </div>
              {c.next_step && <div className="text-xs text-[var(--color-muted)] mt-1 truncate">→ {c.next_step}</div>}
            </Link>
          );
        })}
      </div>

      <Section
        title={client ? `Tasks — ${clients?.find((c) => c.id === Number(client))?.name ?? ""}` : "All tasks"}
        right={
          <div className="flex gap-2 text-xs">
            {client && <Link href={`/clients?editClient=${client}`} className="text-[var(--color-accent)]">Edit client</Link>}
            {["open", "done", "all"].map((k) => (
              <Link key={k} href={`/clients?show=${k}${client ? `&client=${client}` : ""}`} className={show === k ? "text-white" : "text-[var(--color-muted)]"}>{k}</Link>
            ))}
            {client && <Link href="/clients" className="text-[var(--color-muted)]">clear</Link>}
          </div>
        }
      >
        <form action={saveTask} className="grid md:grid-cols-[1fr_180px_140px_110px_auto] gap-2 mb-4 text-sm">
          <input name="title" placeholder="New task…" required />
          <select name="client_id" defaultValue={client ?? ""}>
            <option value="">Internal / no client</option>
            {clients?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <input type="date" name="deadline" />
          <select name="assignee" defaultValue="Shivamm"><option>Shivamm</option><option>AI agent</option><option>Freelancer</option></select>
          <button className="btn justify-center">Add</button>
        </form>
        {tasks.length ? (
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead><tr><th>Task</th><th>Client</th><th>Who</th><th>P</th><th>Deadline</th><th>Status</th></tr></thead>
              <tbody>
                {tasks.map((t) => (
                  <tr key={t.id}>
                    <td><div>{t.title}</div>{t.notes && <div className="text-xs text-[var(--color-muted)]">{t.notes}</div>}</td>
                    <td className="text-xs">{(t.clients as { name?: string } | null)?.name ?? "Internal"}</td>
                    <td className="text-xs">{t.assignee}</td>
                    <td><Badge tone={t.priority === 1 ? "red" : t.priority === 2 ? "gold" : "gray"}>{t.priority}</Badge></td>
                    <td className={`text-xs whitespace-nowrap ${t.status !== "Done" && t.deadline && t.deadline < today ? "text-red-300" : ""}`}>{d(t.deadline)}</td>
                    <td>
                      <div className="flex gap-1">
                        {TASK_STATUS.map((st) => (
                          <form key={st} action={setTaskStatus}>
                            <input type="hidden" name="id" value={t.id} />
                            <input type="hidden" name="status" value={st} />
                            <button className={`rounded px-2 py-0.5 text-xs whitespace-nowrap ${t.status === st ? "bg-[var(--color-accent)] text-black" : "text-[var(--color-muted)] hover:text-white"}`}>{st}</button>
                          </form>
                        ))}
                        <form className="ml-2"><DeleteButton table="tasks" id={t.id} /></form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty>No tasks here.</Empty>}
      </Section>
    </div>
  );
}
