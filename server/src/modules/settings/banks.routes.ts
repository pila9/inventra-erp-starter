import { Router, type Response } from "express";
import { config } from "../../config.js";
import { HttpError } from "../../lib/httpError.js";
import { prisma } from "../../lib/prisma.js";
import { route, valid } from "../../lib/route.js";
import { isOneOf, isRecord, type Parsed } from "../../lib/validation.js";
import { currentUser } from "../../middleware/auth.js";
import { banks, findBankAccounts } from "./banks.service.js";

/** Bank accounts customers pay into. Needs the settings permission; only an admin may change them. */
export const banksRouter = Router();

type Account = { bank: string; accountName: string; accountNumber: string };

const accountNumberPattern = /^\d[\d ]{4,28}\d$/;

/** A bank with both boxes empty is switched off. */
function parseAccounts(value: unknown): Parsed<Account[]> {
  const list = isRecord(value) ? value.accounts : null;
  if (!Array.isArray(list) || list.length > banks.length) return "Send the list of bank accounts.";
  const accounts: Account[] = [];
  for (const entry of list) {
    const { bank, accountName, accountNumber } = isRecord(entry) ? entry : {};
    if (!isOneOf(banks, bank) || accounts.some((account) => account.bank === bank)) return "Unknown bank.";
    if (typeof accountName !== "string" || typeof accountNumber !== "string") return `${bank}: fill in both boxes.`;
    const name = accountName.trim();
    const number = accountNumber.trim();
    if (!name && !number) continue;
    if (!name || !number) return `${bank}: fill in both boxes, or leave both empty.`;
    if (name.length > 80) return `${bank}: the account name must be 80 characters or fewer.`;
    if (!accountNumberPattern.test(number)) return `${bank}: the account number should be 6 to 30 digits.`;
    accounts.push({ bank, accountName: name, accountNumber: number });
  }
  return accounts;
}

const isAdmin = (response: Response) => currentUser(response).role === "ADMIN";

const present = async (response: Response) => ({
  accounts: await findBankAccounts(),
  demo: config.shopPaymentsAreDemo,
  canChange: isAdmin(response),
});

banksRouter.get(
  "/",
  route(async (_request, response) => {
    response.json(await present(response));
  }),
);

banksRouter.put(
  "/",
  route(async (request, response) => {
    // Money goes to whoever owns these numbers.
    if (!isAdmin(response)) throw new HttpError(403, "Only an admin can change the bank accounts.");
    const accounts = valid(parseAccounts(request.body));
    await prisma.$transaction([
      prisma.bankAccount.deleteMany(),
      ...accounts.map((data) => prisma.bankAccount.create({ data })),
    ]);
    response.json(await present(response));
  }),
);
