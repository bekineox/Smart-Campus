import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { AdminService } from "@/features/admin/services/admin.service";

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const stats = await AdminService.getPlatformStats();

  return NextResponse.json(stats);
}
