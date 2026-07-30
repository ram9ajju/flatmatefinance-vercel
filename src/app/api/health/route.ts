import { isPrismaBuildPhase, prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function classifyDbError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  if (/DATABASE_URL is not set/i.test(message)) return "missing_database_url";
  if (/timeout|ETIMEDOUT|ECONNRESET/i.test(message)) return "timeout";
  if (/ENOTFOUND|ECONNREFUSED|getaddrinfo/i.test(message)) return "unreachable";
  if (/SSL|certificate|self-signed/i.test(message)) return "ssl";
  if (/sqlite|better-sqlite|adapter.*compatible/i.test(message)) return "adapter_mismatch";
  return "query_failed";
}

export async function GET() {
  if (isPrismaBuildPhase()) {
    return NextResponse.json({ status: "ok", database: "skipped-at-build" });
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok", database: "connected" });
  } catch (error) {
    console.error("[/api/health] database check failed:", error);
    return NextResponse.json(
      {
        status: "error",
        database: "disconnected",
        reason: classifyDbError(error),
      },
      { status: 503 },
    );
  }
}
