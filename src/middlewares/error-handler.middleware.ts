import { type Context, type Next } from "koa";
import logger from "../config/logger";
import { AppError } from "../errors/app-error";

export async function errorHandlerMiddleware(
  ctx: Context,
  next: Next
): Promise<void> {
  try {
    await next();
  } catch (error: unknown) {
    if (error instanceof AppError) {
      ctx.status = error.statusCode;
      ctx.body = {
        error: { code: error.code, message: error.message },
      };
      return;
    }

    // Unknown error — log full details, return generic response
    const log = ctx.log ?? logger;
    log.error({ err: error }, "Unhandled server error");
    ctx.status = 500;
    ctx.body = {
      error: { code: "INTERNAL_ERROR", message: "Internal server error" },
    };
  }
}
