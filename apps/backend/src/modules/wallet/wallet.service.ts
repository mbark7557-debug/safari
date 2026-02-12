import { Prisma, TransactionType } from "@prisma/client";
import prisma from "../../lib/prisma";
import { createHttpError } from "../../utils/httpError";

type TxClient = Prisma.TransactionClient;

const getClient = (tx?: TxClient) => tx ?? prisma;

const adjustWallet = async (
  userId: string,
  amount: number,
  type: TransactionType,
  description: string,
  tx?: TxClient,
) => {
  const client = getClient(tx);
  if (type === TransactionType.DEBIT) {
    // Atomic update with balance check
    const result = await client.user.updateMany({
      where: {
        id: userId,
        walletBalance: { gte: amount }
      },
      data: {
        walletBalance: { decrement: amount }
      }
    });

    if (result.count === 0) {
      // Check if user exists to give correct error
      const userExists = await client.user.findUnique({ where: { id: userId } });
      if (!userExists) throw createHttpError(404, "المستخدم غير موجود");
      throw createHttpError(400, "رصيد المحفظة غير كافٍ");
    }
  } else {
    // Credit is always safe
    await client.user.update({
      where: { id: userId },
      data: { walletBalance: { increment: amount } }
    });
  }

  // Fetch updated balance for return
  const updatedUser = await client.user.findUnique({
    where: { id: userId },
    select: { walletBalance: true }
  });

  await client.transaction.create({
    data: {
      userId,
      amount,
      type,
      description,
    },
  });

  return updatedUser?.walletBalance || 0;
};

export const creditWallet = (
  userId: string,
  amount: number,
  description: string,
  tx?: TxClient,
) => adjustWallet(userId, amount, TransactionType.CREDIT, description, tx);

export const debitWallet = (
  userId: string,
  amount: number,
  description: string,
  tx?: TxClient,
) => adjustWallet(userId, amount, TransactionType.DEBIT, description, tx);

export const getWalletSummary = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      walletBalance: true,
      transactions: {
        orderBy: { createdAt: "desc" },
        take: 20,
      },
    },
  });
  if (!user) throw createHttpError(404, "المستخدم غير موجود");
  return user;
};

