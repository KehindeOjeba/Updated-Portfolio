import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { exportCsv, parseFilter } from "@/features/ledgerly/service";

/** Streams the user's (optionally filtered) transactions as CSV. */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const filter = parseFilter(Object.fromEntries(req.nextUrl.searchParams));
  const csv = await exportCsv(user.id, filter);
  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ledgerly-transactions-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
