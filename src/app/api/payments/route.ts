// GET  /api/payments        — list all encrypted payments for current user
// POST /api/payments        — create an encrypted payment (and the client
//                              should follow up with PUT /api/debts/[id]
//                              to update the debt's encrypted balance)

import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const createPaymentSchema = z.object({
  debtId: z.string().min(1),
  encryptedPayload: z.string().min(1).max(50_000),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const payments = await prisma.payment.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      debtId: true,
      encryptedPayload: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ payments });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = createPaymentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  // Verify the debt belongs to this user
  const debt = await prisma.debt.findFirst({
    where: { id: parsed.data.debtId, userId: session.user.id },
    select: { id: true },
  });
  if (!debt) {
    return NextResponse.json({ error: "Debt not found" }, { status: 404 });
  }

  const payment = await prisma.payment.create({
    data: {
      userId: session.user.id,
      debtId: parsed.data.debtId,
      encryptedPayload: parsed.data.encryptedPayload,
    },
    select: {
      id: true,
      debtId: true,
      encryptedPayload: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ payment }, { status: 201 });
}
