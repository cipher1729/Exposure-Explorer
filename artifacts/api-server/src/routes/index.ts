import { Router, type IRouter } from "express";
import healthRouter from "./health";
import scenariosRouter from "./scenarios";
import emotionRouter from "./emotion";

const router: IRouter = Router();

router.use(healthRouter);
router.use(scenariosRouter);
router.use(emotionRouter);

export default router;
