import { Request, Response, Router } from "express";
import authRouter from "./rfidAuth";
import itemsRouter from "./rfidItems";
import dashboardRouter from "./rfidDashboard";
import scansRouter from "./rfidScans";
import categoriesRouter from "./rfidCategories";
const apiRouter = Router();

apiRouter.get("/health-check", (_req: Request, res: Response) => {
  res.status(200).json({ message: "All good" });
});
apiRouter.use("/auth", authRouter);
apiRouter.use("/items", itemsRouter);
apiRouter.use("/dashboard", dashboardRouter);
apiRouter.use("/scans", scansRouter);
apiRouter.use("/categories", categoriesRouter);

export default apiRouter;