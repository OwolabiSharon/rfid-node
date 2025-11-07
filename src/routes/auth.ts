// import { passportMiddleWareOpts } from "@config/passportHandler";
// import { UserService } from "@services/users";
// import { ResponseWrapper } from "@utils/responses";
// import { Request, RequestHandler, Response, Router } from "express";
// import passportHandler from "@config/passportHandler";
// import { User } from "@database/entity/User";
// import { uploadFile } from "@utils/media";

// const userRouter = Router();

// userRouter.post("/sign-up", (async (req: Request, res: Response) => {
//   const responseWrapper = new ResponseWrapper(res);
//   const userService = new UserService(req, responseWrapper);
//   return userService.signUp();
// }) as RequestHandler);
 
// userRouter.post("/sign-in", (async (req: Request, res: Response) => {
//   const responseWrapper = new ResponseWrapper(res);
//   const userService = new UserService(req, responseWrapper);
//   return userService.signIn();
// }) as RequestHandler);

// userRouter.get("/profile/view", passportHandler.authenticate("jwt", passportMiddleWareOpts), (async (req: Request, res: Response) => {
//   const responseWrapper = new ResponseWrapper(res);
//   const userService = new UserService(req, responseWrapper);
//   return userService.viewProfile();
// }) as RequestHandler);

// userRouter.post("/resend-verification/email", (async (req: Request, res: Response) => {
//   const responseWrapper = new ResponseWrapper(res);
//   const userService = new UserService(req, responseWrapper);
//   return userService.resendEmailVerification();
// }) as RequestHandler);


// userRouter.patch("/verify-email", (async (req: Request, res: Response) => {
//   const responseWrapper = new ResponseWrapper(res);
//   const userService = new UserService(req, responseWrapper);
//   return userService.verifyEmail();
// }) as RequestHandler);

// userRouter.patch("/change-password", passportHandler.authenticate("jwt", passportMiddleWareOpts), (async (req: Request, res: Response) => {
//   const responseWrapper = new ResponseWrapper(res);
//   const userService = new UserService(req, responseWrapper);
//   return userService.changePassword();
// }) as RequestHandler);

// userRouter.patch("/forgot-password", (async (req: Request, res: Response) => {
//   const responseWrapper = new ResponseWrapper(res);
//   const userService = new UserService(req, responseWrapper);
//   return userService.initPasswordReset();
// }) as RequestHandler);

// userRouter.patch("/reset-password", (async (req: Request, res: Response) => {
//   const responseWrapper = new ResponseWrapper(res);
//   const userService = new UserService(req, responseWrapper);
//   return userService.resetPassword();
// }) as RequestHandler);

// userRouter.patch("/edit-profile", passportHandler.authenticate("jwt", passportMiddleWareOpts), (async (req: Request, res: Response) => {
//   const responseWrapper = new ResponseWrapper(res);
//   const userService = new UserService(req, responseWrapper);
//   return userService.editProfile();
// }) as RequestHandler);

// export default userRouter;
