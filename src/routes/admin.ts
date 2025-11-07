import { passportMiddleWareOpts } from "@config/passportHandler";
import { AdminService } from "@services/admin";
import { ResponseWrapper } from "@utils/responses";
import { Request, RequestHandler, Response, Router } from "express";
import passportHandler from "@config/passportHandler";
import { authorizeAdmin } from "@middlewares/users";

const adminRouter = Router();

adminRouter.get(
  "/users",
  passportHandler.authenticate("jwt", passportMiddleWareOpts),
  authorizeAdmin(["support_admin", "finance_admin", "super_admin"]),
  (async (req: Request, res: Response) => {
    const responseWrapper = new ResponseWrapper(res);
    const adminService = new AdminService(req, responseWrapper);
    return adminService.listUsers();
  }) as RequestHandler,
);

adminRouter.get(
  "/users/:id/usage-logs",
  passportHandler.authenticate("jwt", passportMiddleWareOpts),
  authorizeAdmin(["support_admin", "finance_admin", "super_admin"]),
  (async (req: Request, res: Response) => {
    const responseWrapper = new ResponseWrapper(res);
    const adminService = new AdminService(req, responseWrapper);
    return adminService.getUserUsageLogs();
  }) as RequestHandler,
);

export default adminRouter;


