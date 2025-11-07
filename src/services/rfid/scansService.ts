import { AppDataSource } from "@database/data-source";
import { RfidScan } from "@database/entity/RfidScan";
import { Item } from "@database/entity/Item";
import { IResponseWrapper } from "@utils/responses";
import { Request } from "express";
import Joi from "joi";
import { StatusCodes } from "http-status-codes";

export class RfidScansService {
  readonly scanRepo;
  readonly itemRepo;
  constructor(private req: Request, private res: IResponseWrapper) {
    this.scanRepo = AppDataSource.getRepository(RfidScan);
    this.itemRepo = AppDataSource.getRepository(Item);
  }

  async recent() {
    try {
      const schema = Joi.object({ limit: Joi.number().integer().min(1).max(100).default(10) });
      const { limit } = await schema.validateAsync(this.req.query);
      const scans = await this.scanRepo.find({ order: { created_at: "DESC" }, take: limit });
      // Populate item name
      const itemIds = Array.from(new Set(scans.map(s => s.item_id)));
      const items = itemIds.length > 0 
        ? await this.itemRepo.findByIds(itemIds)
        : [];
      const idToItem = new Map(items.map(i => [i.id, i] as const));
      const data = scans.map(s => ({
        ...s,
        items: idToItem.get(s.item_id) ? { name: idToItem.get(s.item_id)!.name } : null,
      }));
      return this.res.SuccessResponse({ title: "Success", code: StatusCodes.OK, data });
    } catch (error) {
      return this.res.ErrorResponse({ title: "Error", code: StatusCodes.INTERNAL_SERVER_ERROR, message: error });
    }
  }

  async scan() {
    try {
      const schema = Joi.object({
        rfid_uid: Joi.string().required(),
        action: Joi.string().valid("check_in", "check_out").required(),
        quantity: Joi.number().integer().min(1).default(1),
        // Optional item fields for first-time scans (auto-create)
        name: Joi.string().allow(null, ""),
        category: Joi.string().allow(null, ""),
        location: Joi.string().allow(null, ""),
        threshold: Joi.number().integer().min(0).default(10),
        created_by: Joi.string().guid({ version: "uuidv4" }).allow(null),
      }).options({ allowUnknown: true });
      const { rfid_uid, action, quantity, name, category, location, threshold, created_by } = await schema.validateAsync(this.req.body);

      // Find item by RFID UID
      let item = await this.itemRepo.findOne({ where: { rfid_uid } });
      if (!item) {
        // If item does not exist, allow creating it on a check_in with provided details
        if (action === "check_out") {
          return this.res.ErrorResponse({
            title: "Error",
            code: StatusCodes.BAD_REQUEST,
            message: "Cannot check out an item that does not exist",
          });
        }
        if (!name) {
          return this.res.ErrorResponse({
            title: "Error",
            code: StatusCodes.BAD_REQUEST,
            message: "Name is required to create a new item on first scan",
          });
        }

        // Create new item with initial quantity (quantity scanned in)
        item = this.itemRepo.create({
          rfid_uid,
          name,
          category: category || null,
          location: location || null,
          threshold: typeof threshold === "number" ? threshold : 10,
          quantity: 0,
          created_by: created_by || null,
          status: "ok",
        });
        // We'll update quantity and status below using the same logic
      }

      // Calculate quantity change
      // check_in: positive quantity change (add)
      // check_out: negative quantity change (subtract)
      const quantityChange = action === "check_in" ? quantity : -quantity;
      const newQuantity = Math.max(0, item.quantity + quantityChange);

      // Update item quantity
      item.quantity = newQuantity;

      // Update item status based on new quantity
      if (newQuantity === 0) {
        item.status = "out_of_stock";
      } else if (newQuantity <= item.threshold) {
        item.status = "low_stock";
      } else {
        item.status = "ok";
      }

      // Save updated or newly created item
      await this.itemRepo.save(item);

      // Create scan record
      const scan = this.scanRepo.create({
        item_id: item.id,
        action,
        quantity_change: quantityChange,
      });
      const savedScan = await this.scanRepo.save(scan);

      // Return scan with item details
      const data = {
        ...savedScan,
        items: { name: item.name, id: item.id },
      };

      return this.res.SuccessResponse({
        title: "Scan recorded",
        code: StatusCodes.CREATED,
        data,
      });
    } catch (error) {
      return this.res.ErrorResponse({
        title: "Error",
        code: StatusCodes.INTERNAL_SERVER_ERROR,
        message: error,
      });
    }
  }
}


