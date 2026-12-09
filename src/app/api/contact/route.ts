import { NextResponse } from "next/server";
import { z } from "zod";
import { sendContact } from "@/lib/email";

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().max(40).optional(),
  date: z.string().trim().max(20).optional(),
  message: z.string().trim().min(10).max(5000),
  company_website: z.string().max(0).optional(), // honeypot
});

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please check your name, email and message." }, { status: 400 });
  await sendContact(parsed.data);
  return NextResponse.json({ ok: true });
}
