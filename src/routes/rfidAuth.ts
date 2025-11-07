import { Request, RequestHandler, Response, Router } from "express";
import { ResponseWrapper } from "@utils/responses";
import { RfidAuthService } from "@services/rfid/authService";

const authRouter = Router();

authRouter.post("/login", (async (req: Request, res: Response) => {
  const responseWrapper = new ResponseWrapper(res);
  const service = new RfidAuthService(req, responseWrapper);
  return service.login();
}) as RequestHandler);

authRouter.post("/register", (async (req: Request, res: Response) => {
  const responseWrapper = new ResponseWrapper(res);
  const service = new RfidAuthService(req, responseWrapper);
  return service.register();
}) as RequestHandler);

authRouter.post("/logout", (async (req: Request, res: Response) => {
  const responseWrapper = new ResponseWrapper(res);
  const service = new RfidAuthService(req, responseWrapper);
  return service.logout();
}) as RequestHandler);

export default authRouter;


