import Router from "@koa/router";
import { handleHealthCheck } from "../controllers/health.controller";

const healthRouter = new Router();

healthRouter.get("/health", handleHealthCheck);

export default healthRouter;
