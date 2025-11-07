import { Request, RequestHandler, Response, Router } from "express";
import { ResponseWrapper } from "@utils/responses";
import { RfidDashboardService } from "@services/rfid/dashboardService";

const dashboardRouter = Router();

dashboardRouter.get("/stats", (async (req: Request, res: Response) => {
  const responseWrapper = new ResponseWrapper(res);
  const service = new RfidDashboardService(req, responseWrapper);
  return service.stats();
}) as RequestHandler);

dashboardRouter.get("/category-distribution", (async (req: Request, res: Response) => {
  const responseWrapper = new ResponseWrapper(res);
  const service = new RfidDashboardService(req, responseWrapper);
  return service.categoryDistribution();
}) as RequestHandler);

export default dashboardRouter;


