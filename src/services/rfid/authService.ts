import { AppDataSource } from "@database/data-source";
import { User } from "@database/entity/User";
import { IResponseWrapper } from "@utils/responses";
import { Request } from "express";
import Joi from "joi";
import { StatusCodes } from "http-status-codes";
import { compareHashedString, generateUserJWT, hashString } from "@utils/auth";
import { getUserByEmail } from "@utils/user";

export class RfidAuthService {
  readonly userRepository;
  constructor(private req: Request, private res: IResponseWrapper) {
    this.userRepository = AppDataSource.getRepository(User);
  }

  async register() {
    try {
      const schema = Joi.object({
        email: Joi.string().email().required(),
        password: Joi.string().min(4).required(),
        fullName: Joi.string().allow(null, ""),
      }).options({ allowUnknown: true });
      const { email: rawEmail, password, fullName } = await schema.validateAsync(this.req.body);
      const email = rawEmail.toLowerCase();
      const existing = await this.userRepository.findOne({ where: { email } });
      if (existing) return this.res.ErrorResponse({ title: "Error", code: StatusCodes.BAD_REQUEST, message: "Email already in use" });

      const user = new User();
      user.email = email;
      user.full_name = fullName || "";
      user.password = await hashString(password);
      const saved = await this.userRepository.save(user);
      const token = generateUserJWT(saved);
      //await signInUser(saved.id);
      const safeUser = await getUserByEmail(email);
      return this.res.SuccessResponse({ title: "Registered", code: StatusCodes.CREATED, data: { user: safeUser, token } });
    } catch (error) {
      return this.res.ErrorResponse({ title: "Error", code: StatusCodes.INTERNAL_SERVER_ERROR, message: error });
    }
  }

  async login() {
    try {
      const schema = Joi.object({
        email: Joi.string().email().required(),
        password: Joi.string().required(),
      }).options({ allowUnknown: true });
      const { email: rawEmail, password } = await schema.validateAsync(this.req.body);
      const email = rawEmail.toLowerCase();
      const existing = await this.userRepository
        .createQueryBuilder("user")
        .where("user.email = :email", { email })
        .addSelect("user.password")
        .getOne();
      if (!existing) return this.res.ErrorResponse({ title: "Error", code: StatusCodes.UNAUTHORIZED, message: "Bad login Credentials" });
      const ok = await compareHashedString(password, existing.password);
      if (!ok) return this.res.ErrorResponse({ title: "Error", code: StatusCodes.UNAUTHORIZED, message: "Bad login Credentials" });
      const token = generateUserJWT(existing);
      // await signInUser(existing.id);
      const safeUser = await getUserByEmail(email);
      return this.res.SuccessResponse({ title: "Login Success", code: StatusCodes.OK, data: { user: safeUser, token } });
    } catch (error) {
      return this.res.ErrorResponse({ title: "Error", code: StatusCodes.INTERNAL_SERVER_ERROR, message: error });
    }
  }

  async logout() {
    try {
      // Stateless JWT logout - client discards token
      return this.res.SuccessResponse({ title: "Logged out", code: StatusCodes.OK });
    } catch (error) {
      return this.res.ErrorResponse({ title: "Error", code: StatusCodes.INTERNAL_SERVER_ERROR, message: error });
    }
  }
}


