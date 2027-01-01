import { NewAppointment } from "@/components/admin/appointment-forms";
import { Head, More, Panel } from "@/components/admin/bits";
import { requireStaff } from "@/lib/auth";
import { sql } from "@/lib/db";
import { refOptions } from "@/lib/list";
import { addDays, istDate } from "@/lib/time";
import { z } from "zod";
export const metadata = { title: "Add appointment" };
export default async function Page({ searchParams }: { searchParams: Promise<{ patient?: string }> }) {
  await requireStaff("appointments"); const { patient } = await searchParams;
  const [p] = z.uuid().safeParse(patient).success ? await sql`select id, name, phone, patient_no from patients where id = ${patient!}` : [];
  return <><Head title="Add appointment" lead="Appointments made by staff are confirmed straight away."><More href="/admin/appointments">Back to calendar</More></Head><Panel><NewAppointment patient={p ? ({ ...p } as never) : null} maxDate={addDays(istDate(), 365)} doctors={await refOptions("select id, name as label from doctors where active order by sort")} treatments={await refOptions("select id, name_en || ', ' || duration_minutes || ' min' as label from treatments where bookable or published or service_verified order by sort")} /></Panel></>;
}
