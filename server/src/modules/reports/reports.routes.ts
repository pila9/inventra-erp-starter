import { Router } from "express";
import { HttpError } from "../../lib/httpError.js";
import { route } from "../../lib/route.js";
import { dayMs, parseReportDate, salesReport } from "./reports.service.js";

export const reportsRouter = Router();

reportsRouter.get(
  "/sales",
  route(async (request, response) => {
    const { from, to } = request.query;
    const fromDate = parseReportDate(from);
    const toDate = parseReportDate(to);
    if (!fromDate || !toDate) throw new HttpError(400, "Provide valid from and to dates in YYYY-MM-DD format.");
    const rangeDays = (toDate.getTime() - fromDate.getTime()) / dayMs;
    if (rangeDays < 0) throw new HttpError(400, "The start date must be on or before the end date.");
    if (rangeDays > 365) throw new HttpError(400, "Report date range cannot exceed 366 days.");
    response.json({ from, to, ...(await salesReport(fromDate, toDate)) });
  }),
);
