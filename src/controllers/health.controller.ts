import { type Context } from "koa";
import AppDataSource from "../config/database";

export async function handleHealthCheck(ctx: Context): Promise<void> {
  try {
    await AppDataSource.query("SELECT 1");
    ctx.status = 200;
    ctx.body = { data: { status: "ok" } };
  } catch (error: unknown) {
    ctx.log.warn({ err: error }, "Database health check failed");
    ctx.status = 503;
    ctx.body = {
      error: { code: "SERVICE_UNAVAILABLE", message: "Database unreachable" },
    };
  }
}
