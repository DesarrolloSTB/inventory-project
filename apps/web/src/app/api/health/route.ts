import { prisma } from "@inventory/db";

export async function GET(request: Request) {
  void request.url;
  try {
    await prisma.$queryRaw`SELECT 1`;
    return Response.json({ status: "ok", db: "connected" });
  } catch {
    return Response.json({ status: "ok", db: "disconnected" });
  }
}
