import { Request, RequestHandler, Response, Router } from "express";
import { ResponseWrapper } from "@utils/responses";
import { RfidScansService } from "@services/rfid/scansService";

const scansRouter = Router();

scansRouter.get("/recent", (async (req: Request, res: Response) => {
  const responseWrapper = new ResponseWrapper(res);
  const service = new RfidScansService(req, responseWrapper);
  return service.recent();
}) as RequestHandler);

scansRouter.post("/", (async (req: Request, res: Response) => {
  const responseWrapper = new ResponseWrapper(res);
  const service = new RfidScansService(req, responseWrapper);
  return service.scan();
}) as RequestHandler);

export default scansRouter;


