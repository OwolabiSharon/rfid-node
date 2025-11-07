import { AppDataSource } from "@database/data-source";
import { Item } from "@database/entity/Item";
import { IResponseWrapper } from "@utils/responses";
import { Request } from "express";
import { StatusCodes } from "http-status-codes";

export class RfidDashboardService {
  readonly itemRepo;
  constructor(private _req: Request, private res: IResponseWrapper) {
    this.itemRepo = AppDataSource.getRepository(Item);
  }

  async stats() {
    try {
      const items = await this.itemRepo.find();
      const totalItems = items.reduce((sum, item) => sum + (item.quantity || 0), 0);
      const lowStockItems = items.filter((i) => i.status === "low_stock").length;
      const outOfStockItems = items.filter((i) => i.status === "out_of_stock").length;
      const checkedOutItems = items.filter((i) => i.status === "checked_out").length;
      const uniqueCategories = new Set(items.map((i) => i.category).filter(Boolean));
      const unreadAlerts = 0; // Placeholder (no alerts table implemented)
      return this.res.SuccessResponse({
        title: "Success",
        code: StatusCodes.OK,
        data: {
          totalItems,
          lowStockItems,
          outOfStockItems,
          checkedOutItems,
          totalCategories: uniqueCategories.size,
          unreadAlerts,
        },
      });
    } catch (error) {
      return this.res.ErrorResponse({ title: "Error", code: StatusCodes.INTERNAL_SERVER_ERROR, message: error });
    }
  }

  async categoryDistribution() {
    try {
      const items = await this.itemRepo.find();
      const map: Record<string, number> = {};
      items.forEach((i) => {
        const key = i.category || "Uncategorized";
        map[key] = (map[key] || 0) + (i.quantity || 0);
      });
      const data = Object.entries(map).map(([name, value]) => ({ name, value }));
      return this.res.SuccessResponse({ title: "Success", code: StatusCodes.OK, data });
    } catch (error) {
      return this.res.ErrorResponse({ title: "Error", code: StatusCodes.INTERNAL_SERVER_ERROR, message: error });
    }
  }
}


