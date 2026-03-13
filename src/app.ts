import Koa from "koa";
import bodyParser from "koa-bodyparser";
import koaPinoLogger from "koa-pino-logger";
import logger from "./config/logger";
import { errorHandlerMiddleware } from "./middlewares/error-handler.middleware";
import healthRouter from "./routes/health.routes";

const app = new Koa();

// Middleware stack — order matters
app.use(errorHandlerMiddleware);
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- pino version type mismatch between koa-pino-logger and pino@9
app.use(koaPinoLogger({ logger: logger as any }));
app.use(bodyParser());

// Public routes
app.use(healthRouter.routes());
app.use(healthRouter.allowedMethods());

// Auth routes (Task 6.0) and protected routes (Task 7.0) mounted here

export default app;
