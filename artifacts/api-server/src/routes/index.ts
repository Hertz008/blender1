import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import serversRouter from "./servers";
import sessionsRouter from "./sessions";
import usersRouter from "./users";
import dashboardRouter from "./dashboard";
import logsRouter from "./logs";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(serversRouter);
router.use(sessionsRouter);
router.use(usersRouter);
router.use(dashboardRouter);
router.use(logsRouter);

export default router;
