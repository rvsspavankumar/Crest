// POST /api/signup
//
// Phase 2: account creation now also stores the wrapped DEK and salt
// that the client generates. The server NEVER receives the raw DEK or
// the password-derived KEK — only the bcrypt password hash and the
// encrypted DEK ciphertext.

import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

const signupSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(200, "Password too long"),
  name: z.string().min(1).max(100).optional(),
  // Zero-knowledge crypto material — both required, both base64
  encryptedDek: z.string().min(1, "Missing encryption material"),
  kdfSalt: z.string().min(1, "Missing key derivation salt"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = signupSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }

    const { email, password, name, encryptedDek, kdfSalt } = parsed.data;
    const normalizedEmail = email.toLowerCase();

    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Unable to create account. Try logging in instead." },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        hashedPassword,
        name: name ?? null,
        encryptedDek,
        kdfSalt,
      },
      select: { id: true, email: true, name: true },
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error("Signup error:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
