import { Request, RequestHandler, Response, Router } from "express";
import { ResponseWrapper } from "@utils/responses";
import { AppDataSource } from "@database/data-source";
import { Item } from "@database/entity/Item";
import { StatusCodes } from "http-status-codes";

const categoriesRouter = Router();

categoriesRouter.get("/", (async (_req: Request, res: Response) => {
  const responseWrapper = new ResponseWrapper(res);
  try {
    const repo = AppDataSource.getRepository(Item);
    const items = await repo.find({ select: ["category"] });
    const set = new Set(items.map(i => i.category).filter(Boolean) as string[]);
    const data = Array.from(set).map((name) => ({ id: name, name }));
    return responseWrapper.SuccessResponse({ title: "Success", code: StatusCodes.OK, data });
  } catch (error) {
    return responseWrapper.ErrorResponse({ title: "Error", code: StatusCodes.INTERNAL_SERVER_ERROR, message: error });
  }
}) as RequestHandler);

export default categoriesRouter;


