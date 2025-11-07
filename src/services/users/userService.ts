import { AppDataSource } from "@database/data-source";
import { User } from "@database/entity/User";
import { compareHashedString, generateUserJWT, hashString, encrypt } from "@utils/auth";
import { IResponseWrapper } from "@utils/responses";
import {
  getUserByEmail,
  getUserByPhone,
  signInUser,
  verifyUser,
  saveAndSendEmailVerificationCode,
  resetUserPassword,
  updatePassword,
  saveAndSendResetPasswordCode
} from "@utils/user";
import { embedText, chunkText } from "@utils/vector"
import { Request } from "express";
import Joi , { LanguageMessages }from "joi";
import jwt from "jsonwebtoken";
import { StatusCodes } from "http-status-codes";
import { GoogleGenAI, Type } from "@google/genai";
import { google } from "googleapis";

const {
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  GOOGLE_REDIRECT_URL,
} = process.env;

const googleOAuthClient = new google.auth.OAuth2(GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URL);

export default class UserService {
  readonly userRepository;
  readonly ai;

  constructor(private req: Request, private res: IResponseWrapper) {
    this.userRepository = AppDataSource.getRepository(User);
    this.ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
 
  async signUp() {
    try {
      
      const { body } = this.req;
      const schema = Joi.object({
        first_name: Joi.string().min(2).max(30).required(),
        last_name: Joi.string().min(2).max(30).allow(null, ""),
        password: Joi.string().min(4).required(),
        repeat_password: Joi.ref("password"),
        email: Joi.string().email({ minDomainSegments: 2 }).required(),
        phone: Joi.string()
          .min(10)
          .max(14)
          .pattern(/^[+0-9]+$/)
          .required(),
      
      }).options({ allowUnknown: true })
      const data = await schema.validateAsync(body);
      let { first_name, last_name, password, email, phone } = data;
      email =  email.toLowerCase();
      const [existingUserByEmail, existingUserByPhone] = await Promise.all([getUserByEmail(email), getUserByPhone(phone)]);
      if (existingUserByEmail || existingUserByPhone) {
        return this.res.ErrorResponse({ title: "Error", code: StatusCodes.BAD_REQUEST, message: "Duplicate User email or phone number" });
      }
      
      const hashedPassword = await hashString(password);
      const user = new User();
      user.first_name = first_name;
      user.last_name = last_name || null;
      user.email = email;
      user.phone = phone;
      user.password = hashedPassword;
      user.last_login = new Date();

      const savedUser = await AppDataSource.manager.save(user);
      if (!savedUser) return this.res.ErrorResponse({ title: "Error", code: StatusCodes.INTERNAL_SERVER_ERROR, message: "Error occured during sign up" });
      const signedUpUser = await getUserByEmail(email);
      const token = generateUserJWT(savedUser);
      await signInUser(savedUser.id);
      

      return this.res.SuccessResponse({
        title: "Successful sign up" ,
        code: StatusCodes.CREATED,
        data: {
          user: signedUpUser,
          token,
        }, 
      });
      
    } catch (error) {
      console.log("error :>>", error);
      return this.res.ErrorResponse({ title: "Error", code: StatusCodes.INTERNAL_SERVER_ERROR, message: error });
    }
  }

  async signIn() {
    try {
      const { body } = this.req;
      const schema = Joi.object({
        password: Joi.string().required(),
        email: Joi.string().email({ minDomainSegments: 2 }).required()
      }).options({ allowUnknown: true })
      const data = await schema.validateAsync(body);
      let { password, email } = data;

      email = email.toLowerCase();
      const existingUser = await this.userRepository
        .createQueryBuilder("user")
        .where("user.email = :email", { email })
        .addSelect("user.password")
        .getOne();

      if (!existingUser) return this.res.ErrorResponse({ title: "Error", code: StatusCodes.UNAUTHORIZED, message: "Bad login Credentials" });

      const isMatch = await compareHashedString(password, existingUser.password);
      if (!isMatch) return this.res.ErrorResponse({ title: "Error", code: StatusCodes.UNAUTHORIZED, message: "Bad login Credentials" });

      const token = generateUserJWT(existingUser);
      await signInUser(existingUser.id);
      const signedInUser = await getUserByEmail(email);
      
      return this.res.SuccessResponse({
        title: "Success",
        code: StatusCodes.OK,
        message: "Login Success",
        data: {
          user: signedInUser,
          token,
        },
      });
    } catch (error) {
      console.log("error :>>", error);
       
      return this.res.ErrorResponse({ title: "Error", code: StatusCodes.INTERNAL_SERVER_ERROR, message: error });
    }
  }

  async verifyEmail() {
    try {
      const { body } = this.req;
      const schema = Joi.object({
        code: Joi.string().required(),
        email: Joi.string().email({ minDomainSegments: 2 }).required(),
      }).options({ allowUnknown: true });
      const data = await schema.validateAsync(body);
      const { code, email } = data;

      const user = await getUserByEmail(email);
      if (!user) return this.res.ErrorResponse({ title: "Error", code: StatusCodes.UNAUTHORIZED, message: "User not found" });
      const { isSuccess, message } = await verifyUser(user, code, "email");
      if (!isSuccess) return this.res.ErrorResponse({ title: "Error", code: StatusCodes.UNAUTHORIZED, message: "Bad Credentials" });

      // await addActivityLog({
      //   activity_type: "user_verify_email",
      //   comment: `${user.first_name} verified their email address`,
      //   user: user,
      // });
      return this.res.SuccessResponse({
        title: "Success",
        code: StatusCodes.OK,
        message: "Email verified succesfully",
      });
    } catch (error) {
      console.log("error :>>", error);
       
      return this.res.ErrorResponse({ title: "Error", code: StatusCodes.INTERNAL_SERVER_ERROR, message: error });
    }
  }

    async resendEmailVerification() {
    try {
      const { body } = this.req;
      const schema = Joi.object({
        email: Joi.string().email({ minDomainSegments: 2 }).required(),
      }).options({ allowUnknown: true });
      const data = await schema.validateAsync(body);
      const { email } = data;
      const user = await getUserByEmail(email);

      if (!user) return this.res.ErrorResponse({ title: "Error", code: StatusCodes.UNAUTHORIZED, message: "User not found" });

      await saveAndSendEmailVerificationCode(user);
      return this.res.SuccessResponse({
        title: "Success",
        code: StatusCodes.OK,
      });
    } catch (error) {
      console.log("error :>>", error);
       
      return this.res.ErrorResponse({ title: "Error", code: StatusCodes.INTERNAL_SERVER_ERROR, message: error });
    }
  }

    async resetPassword() {
    try {
      const { body } = this.req;
      const schema = Joi.object({
        code: Joi.string().required(),
        email: Joi.string().email({ minDomainSegments: 2 }),
        phone: Joi.string()
          .min(10)
          .max(14)
          .pattern(/^[+0-9]+$/),
        new_password: Joi.string().min(4).required(),
        repeat_password: Joi.ref("new_password"),
      })
        .options({ allowUnknown: true })
        .xor("email", "phone");

      const { email, phone, code, new_password } = await schema.validateAsync(body);
      let user: User | null;
      if (email) user = await getUserByEmail(email);
      else user = await getUserByPhone(phone);

      if (!user) return this.res.ErrorResponse({ title: "Error", code: StatusCodes.UNAUTHORIZED, message: "User not found" });

      const { isSuccess, message } = await resetUserPassword(user, code, new_password);
      if (!isSuccess) return this.res.ErrorResponse({ title: "Error", code: StatusCodes.UNAUTHORIZED, message });

      // await addActivityLog({
      //   activity_type: "user_reset_password",
      //   comment: `${user.first_name} reset their password`,
      //   user: user,
      // });

      return this.res.SuccessResponse({
        title: "Success",
        code: StatusCodes.OK,
      });
    } catch (error) {
      console.log("error :>>", error);
       
      return this.res.ErrorResponse({ title: "Error", code: StatusCodes.INTERNAL_SERVER_ERROR, message: error });
    }
    }
  
  async changePassword() {
    try {
      const { user, body } = this.req;
      const schema = Joi.object({
        old_password: Joi.string().required(),
        new_password: Joi.string().min(4).required(),
        repeat_password: Joi.ref("new_password"),
      }).options({ allowUnknown: true });
      const data = await schema.validateAsync(body);
      const { old_password, new_password } = data;
      const existingUser = await this.userRepository
        .createQueryBuilder("user")
        .where("user.email = :email", { email: user.email })
        .addSelect("user.password")
        .getOne();
      const isMatch = await compareHashedString(old_password, existingUser!.password);
      if (!isMatch) return this.res.ErrorResponse({ title: "Error", code: StatusCodes.UNAUTHORIZED, message: "Bad credentials" });

      await updatePassword(user, new_password);

      // await addActivityLog({
      //   activity_type: "user_changed_password",
      //   comment: `${user.first_name} changed their password`,
      //   user: user,
      // });

      return this.res.SuccessResponse({
        title: "Success",
        code: StatusCodes.OK,
      });
    } catch (error) {
      console.log("error :>>", error);
       
      return this.res.ErrorResponse({ title: "Error", code: StatusCodes.INTERNAL_SERVER_ERROR, message: error });
    }
  }

  async initPasswordReset() {
    try {
      const { body } = this.req;
      const schema = Joi.object({
        email: Joi.string().email({ minDomainSegments: 2 }),
        phone: Joi.string()
          .min(10)
          .max(14)
          .pattern(/^[+0-9]+$/),
      })
        .options({ allowUnknown: true })
        .xor("email", "phone");
      const { email, phone } = await schema.validateAsync(body);
      let user: User | null;
      if (email) user = await getUserByEmail(email);
      else user = await getUserByPhone(phone);

      if (!user) return this.res.ErrorResponse({ title: "Error", code: StatusCodes.UNAUTHORIZED, message: "User not found" });

      await saveAndSendResetPasswordCode(user, email ? "email" : "phone");
      return this.res.SuccessResponse({
        title: "Success",
        code: StatusCodes.OK,
      });
    } catch (error) {
      console.log("error :>>", error);
       
      return this.res.ErrorResponse({ title: "Error", code: StatusCodes.INTERNAL_SERVER_ERROR, message: error });
    }
  }

   async viewProfile() {
    try {
      const { user } = this.req;

      const userData = await getUserByEmail(user.email)
      return this.res.SuccessResponse({
        title: "Success",
        code: StatusCodes.OK,
        data: {
          user: userData
        },
      });
    } catch (error) {
      console.log("error :>>", error);
       
      return this.res.ErrorResponse({ title: "Error", code: StatusCodes.INTERNAL_SERVER_ERROR, message: "Internal server error" });
    }
  }

    async editProfile() {
    try {
      const { body, user } = this.req;
      const schema = Joi.object({
        first_name: Joi.string().min(2).max(30).allow(null),
        last_name: Joi.string().min(2).max(30).allow(null, ""),
        address: Joi.string().min(2).allow(null, ""),
        country: Joi.string().min(2).allow(null, ""),
        profile_pic_url: Joi.string().min(2).allow(null, ""),
        phone: Joi.string().min(2).allow(null),
        referral_code: Joi.string().allow(null, "")
      }).options({ allowUnknown: true });

      const data = await schema.validateAsync(body);
      const { referral_code } = data;

      const updates = Object.keys(data).reduce((acc, curr) => {
        const editableColumns = ["first_name", "last_name", "address", "country", "profile_pic_url", "phone" ];
        return data[curr] !== null && editableColumns.includes(curr) ? { ...acc, [curr]: data[curr] } : acc;
      }, {});
      await this.userRepository.update({ id: user.id }, updates);

      // await addActivityLog({
      //   activity_type: "user_edited_profile",
      //   comment: `${user.first_name} edited their profile`,
      //   user: user,
      // });

      return this.res.SuccessResponse({
        title: "Success",
        message: "Profile successfully edited",
        code: StatusCodes.OK,
      });
    } catch (error) {
      console.log("error :>>", error);
       
      return this.res.ErrorResponse({ title: "Error", code: StatusCodes.INTERNAL_SERVER_ERROR, message: error });
    }
    }
  
}

