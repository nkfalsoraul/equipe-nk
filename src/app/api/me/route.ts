import { NextResponse } from "next/server";
import { getAuth } from "@/lib/auth";

export async function GET(request: Request) {
  const auth = await getAuth(request);
  if (!auth) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  return NextResponse.json({ id: auth.id, name: auth.name, role: auth.cargo });
}