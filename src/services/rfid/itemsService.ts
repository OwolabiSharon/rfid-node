import { AppDataSource } from "@database/data-source";
import { Item } from "@database/entity/Item";
import { IResponseWrapper } from "@utils/responses";
import { Request } from "express";
import Joi from "joi";
import { Like } from "typeorm";
import { StatusCodes } from "http-status-codes";

export class RfidItemsService {
  readonly repo;
  constructor(private req: Request, private res: IResponseWrapper) {
    this.repo = AppDataSource.getRepository(Item);
  }

  async list() {
    try {
      const { search } = this.req.query as { search?: string };
      let where: any = {};
      if (search) {
        const pattern = `%${search}%`;
        where = [
          { name: Like(pattern) },
          { rfid_uid: Like(pattern) },
        ];
      }
      const items = await this.repo.find({ where, order: { created_at: "DESC" } });
      return this.res.SuccessResponse({ title: "Success", code: StatusCodes.OK, data: items });
    } catch (error) {
      return this.res.ErrorResponse({ title: "Error", code: StatusCodes.INTERNAL_SERVER_ERROR, message: error });
    }
  }

  async create() {
    try {
      const schema = Joi.object({
        rfid_uid: Joi.string().required(),
        name: Joi.string().required(),
        category: Joi.string().allow(null, ""),
        quantity: Joi.number().integer().default(0),
        location: Joi.string().allow(null, ""),
        threshold: Joi.number().integer().default(10),
        status: Joi.string().valid("ok", "low_stock", "out_of_stock", "checked_out").default("ok"),
        created_by: Joi.string().guid({ version: "uuidv4" }).allow(null),
      }).options({ allowUnknown: true });
      const data = await schema.validateAsync(this.req.body);
      const item = this.repo.create(data);
      const saved = await this.repo.save(item);
      return this.res.SuccessResponse({ title: "Created", code: StatusCodes.CREATED, data: saved });
    } catch (error) {
      return this.res.ErrorResponse({ title: "Error", code: StatusCodes.INTERNAL_SERVER_ERROR, message: error });
    }
  }

  async update() {
    try {
      const { id } = this.req.params as { id: string };
      const schema = Joi.object({
        rfid_uid: Joi.string(),
        name: Joi.string(),
        category: Joi.string().allow(null, ""),
        quantity: Joi.number().integer(),
        location: Joi.string().allow(null, ""),
        threshold: Joi.number().integer(),
        status: Joi.string().valid("ok", "low_stock", "out_of_stock", "checked_out"),
      }).options({ allowUnknown: true });
      const updates = await schema.validateAsync(this.req.body);
      await this.repo.update({ id }, updates);
      const fresh = await this.repo.findOne({ where: { id } });
      return this.res.SuccessResponse({ title: "Updated", code: StatusCodes.OK, data: fresh });
    } catch (error) {
      return this.res.ErrorResponse({ title: "Error", code: StatusCodes.INTERNAL_SERVER_ERROR, message: error });
    }
  }

  async remove() {
    try {
      const { id } = this.req.params as { id: string };
      await this.repo.delete({ id });
      return this.res.SuccessResponse({ title: "Deleted", code: StatusCodes.OK });
    } catch (error) {
      return this.res.ErrorResponse({ title: "Error", code: StatusCodes.INTERNAL_SERVER_ERROR, message: error });
    }
  }
}


