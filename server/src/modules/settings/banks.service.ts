import { prisma } from "../../lib/prisma.js";

export const banks = ["ABA", "Wing", "ACLEDA"] as const;

export const findBankAccounts = async () => {
  const saved = await prisma.bankAccount.findMany({ select: { bank: true, accountName: true, accountNumber: true } });
  // Always in the same order.
  return banks.flatMap((bank) => saved.filter((account) => account.bank === bank));
};
