import { AppDataSource } from "@database/data-source";
// import { Store } from "@database/entity/Store";
import { AdminRole, User } from "@database/entity/User";
import { ResponseWrapper } from "@utils/responses";
import { NextFunction, Request, RequestHandler, Response } from "express";
// const storeRepository = AppDataSource.getRepository(Store);
import passportJwt from "passport-jwt";
const ExtractJwt = passportJwt.ExtractJwt;
import jwt from "jsonwebtoken";
const userRepository = AppDataSource.getRepository(User);

export const authorizeAdmin = (permittedAdminRoles: AdminRole[]) => {
  return ((req: Request, res: Response, next: NextFunction) => {
    const { user } = req;
    const responseWrapper = new ResponseWrapper(res);
    if (permittedAdminRoles.includes(user.role as AdminRole)) return next();
    return responseWrapper.ErrorResponse({ title: "Error", code: 401, message: "you are not authorized to access this route" });
  }) as RequestHandler;
};

// export const authorizeStoreOwner = () => {
//   return (async (req: Request, res: Response, next: NextFunction) => {
//     const { params } = req;
//     const { user } = req;
//     const { store_id } = params;
//     const store = await storeRepository
//       .createQueryBuilder()
//       .where(`"id" = :id`, { id: store_id })
//       .andWhere(`"user_id" = :user_id`, { user_id: user.id })
//       .getOne();
//     const responseWrapper = new ResponseWrapper(res);
//     if (!store) return responseWrapper.ErrorResponse({ title: "Error", code: 401, message: "you are not authorized to access this store" });
//     return next();
//   }) as RequestHandler;
// };

export const authorizePlan = (requiredPlan: string) => {
  return (async (req: Request, res: Response, next: NextFunction) => {
    const responseWrapper = new ResponseWrapper(res);

    try {
      const { user } = req;

      if (!user?.id) {
        return responseWrapper.ErrorResponse({
          title: "Unauthorized",
          code: 401,
          message: "You must be logged in to access this resource",
        });
      }

      // Fetch user with their active subscription + plan
      const dbUser = await userRepository
        .createQueryBuilder("u")
        .leftJoinAndSelect("u.subscription", "sub", "sub.is_active = :active", { active: true })
        .leftJoinAndSelect("sub.plan", "plan")
        .where("u.id = :id", { id: user.id })
        .getOne();

      if (!dbUser || !dbUser.subscription) {
        return responseWrapper.ErrorResponse({
          title: "Unauthorized",
          code: 401,
          message: "No active subscription found",
        });
      }

      const activePlanName = dbUser.subscription?.plan?.name?.toLowerCase();
      const required = requiredPlan.toLowerCase();

      if (activePlanName === required || activePlanName === "pro") {
        return next();
      }

      return responseWrapper.ErrorResponse({
        title: "Access Denied",
        code: 403,
        message: `Your current plan does not allow access to ${requiredPlan} features`,
      });

    } catch (error) {
      console.error("authorizePlan error:", error);
      return responseWrapper.ErrorResponse({
        title: "Server Error",
        code: 500,
        message: "An unexpected error occurred",
      });
    }
  }) as RequestHandler;
};

export const extendReqWithUser = () => {
  return (async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const token = ExtractJwt.fromAuthHeaderAsBearerToken()(req);
      if (token) {
        const verifiedToken = jwt.verify(token, process.env.JWT_SECRET as string) as {
          id: number;
          email: string;
        };
        const user = await userRepository
          .createQueryBuilder()
          .where(`"id" = :id`, { id: verifiedToken.id })
          .andWhere(`"email" = :email`, { email: verifiedToken.email })
          .getOne();
        if (user) req.user = user;
        return next();
      }
    } catch (error) {
      console.log("error :>> ", error);
      return next();
    }
    return next();
  }) as RequestHandler;
};
