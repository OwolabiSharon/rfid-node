import { passportMiddleWareOpts } from "@config/passportHandler";
import { BibleService } from "@services/bible";
import { ResponseWrapper } from "@utils/responses";
import { Request, RequestHandler, Response, Router } from "express";
import passportHandler from "@config/passportHandler";
import { User } from "@database/entity/User";
import { uploadFile } from "@utils/media";

const bibleRouter = Router();

bibleRouter.post("/start-listening", (async (req: Request, res: Response) => {
  const responseWrapper = new ResponseWrapper(res);
  const bibleService = new BibleService(req, responseWrapper);
  return bibleService.startListening();
}) as RequestHandler);

export default bibleRouter;