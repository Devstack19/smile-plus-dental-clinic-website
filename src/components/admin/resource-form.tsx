"use client";
import { deleteResource, saveResource } from "@/actions/resource";
import type { Field } from "@/lib/resources";
import { ActionButton, AField, AForm } from "./ui";
export function ResourceForm({ slug, id, fields, row, refs, one, remove }: { slug: string; id: string | null; fields: Field[]; row?: Record<string, unknown>; refs: Record<string, { id: string; label: string }[]>; one: string; remove?: boolean }) {
  return <AForm action={saveResource.bind(null, slug, id)} submit={id ? "Save changes" : `Add ${one}`} secondary={id && remove ? <ActionButton className="btn btn-quiet !text-danger" action={() => deleteResource(slug, id)} confirm={{ title: `Delete this ${one}?`, text: "This cannot be undone.", yes: "Delete", danger: true }}>Delete</ActionButton> : undefined}>{fields.filter((f) => !(f.createOnly && id)).map((f) => <AField key={f.key} f={f} value={row?.[f.key]} options={refs[f.key]} />)}</AForm>;
}
