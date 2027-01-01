import { AdminShell, type NavGroup } from "@/components/admin/shell";
import { requireStaff } from "@/lib/auth";
import { sql } from "@/lib/db";
import { isDemo } from "@/lib/env";
import { can, type Capability } from "@/lib/permissions";
export default async function Layout({ children }: { children: React.ReactNode }) {
  const u = await requireStaff();
  const [[a], [m], [r]] = await Promise.all([sql`select count(*)::int as n from appointments where status = 'pending' and starts_at > now()`, can(u, "messages") ? sql`select count(*)::int as n from messages where status = 'open'` : [{ n: 0 }], can(u, "compliance") ? sql`select count(*)::int as n from privacy_requests where status = 'open'` : [{ n: 0 }]]);
  const g = (title: string, items: [string, string, Capability | null, number?][]): NavGroup => ({ title, items: items.filter(([, , c]) => !c || can(u, c)).map(([href, label, , count]) => ({ href, label, count })) });
  const nav = [
    g("Every day", [["/admin", "Overview", null], ["/admin/appointments", "Calendar", "appointments", a.n], ["/admin/r/appointments", "All appointments", "appointments"], ["/admin/r/patients", "Patients", "patients"], ["/admin/r/prescriptions", "Prescriptions", "clinical.read"], ["/admin/r/messages", "Messages", "messages", m.n]]),
    g("Money", [["/admin/r/invoices", "Invoices and estimates", "billing"], ["/admin/r/payments", "Payments", "billing"], ["/admin/reports", "Reports", "reports"]]),
    g("Stock and equipment", [["/admin/r/stock", "Stock", "inventory"], ["/admin/r/batches", "Batches and expiry", "inventory"], ["/admin/r/purchases", "Purchases", "inventory"], ["/admin/r/usage", "Stock movements", "inventory"], ["/admin/r/suppliers", "Suppliers", "inventory"], ["/admin/r/equipment", "Equipment", "inventory"], ["/admin/r/maintenance", "Maintenance log", "inventory"]]),
    g("Clinic", [["/admin/r/doctors", "Dentists", "catalogue"], ["/admin/r/availability", "Dentist availability", "catalogue"], ["/admin/r/closures", "Holidays and blocked time", "catalogue"], ["/admin/r/hours", "Clinic hours", "settings"], ["/admin/r/treatments", "Treatments and prices", "catalogue"], ["/admin/notifications", "Notifications", "notifications"]]),
    g("Website", [["/admin/r/gallery", "Gallery", "content"], ["/admin/r/articles", "Articles", "content"], ["/admin/r/faqs", "Questions", "content"]]),
    g("Compliance", [["/admin/compliance", "Compliance overview", "compliance"], ["/admin/r/documents", "Documents", "compliance"], ["/admin/r/employees", "Staff register", "compliance"], ["/admin/r/waste", "Biomedical waste log", "compliance"], ["/admin/r/privacy-requests", "Privacy requests", "compliance", r.n]]),
    g("Administration", [["/admin/users", "Users and roles", "users"], ["/admin/settings", "Settings", "settings"], ["/admin/r/audit", "Audit log", "audit"]]),
  ].filter((x) => x.items.length);
  return <AdminShell nav={nav} user={{ name: u.name, role: u.role }} demo={isDemo()}>{children}</AdminShell>;
}
