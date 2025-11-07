import { Request, RequestHandler, Response, Router } from "express";
import { ResponseWrapper } from "@utils/responses";
import { RfidItemsService } from "@services/rfid/itemsService";

const itemsRouter = Router();

itemsRouter.get("/", (async (req: Request, res: Response) => {
  const responseWrapper = new ResponseWrapper(res);
  const service = new RfidItemsService(req, responseWrapper);
  return service.list();
}) as RequestHandler);

itemsRouter.post("/", (async (req: Request, res: Response) => {
  const responseWrapper = new ResponseWrapper(res);
  const service = new RfidItemsService(req, responseWrapper);
  return service.create();
}) as RequestHandler);

itemsRouter.put("/:id", (async (req: Request, res: Response) => {
  const responseWrapper = new ResponseWrapper(res);
  const service = new RfidItemsService(req, responseWrapper);
  return service.update();
}) as RequestHandler);

itemsRouter.delete("/:id", (async (req: Request, res: Response) => {
  const responseWrapper = new ResponseWrapper(res);
  const service = new RfidItemsService(req, responseWrapper);
  return service.remove();
}) as RequestHandler);

export default itemsRouter;


