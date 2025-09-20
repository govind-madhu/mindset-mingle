import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const updateUserSchema = z.object({
  firstName: z.string().min(2).optional(),
  lastName: z.string().min(2).optional(),
  email: z.string().email().optional(),
  role: z.enum(['ADMIN','COUNTRY_HEAD', 'SUBLOCATION_PARTNER', 'HOST']).optional(),
  phone: z.string().optional(),
  password: z.string().min(8).optional(),
  commissionPercentage: z
    .number({ invalid_type_error: 'commissionPercentage must be a number' })
    .min(0, 'Commission must be at least 0%')
    .max(100, 'Commission cannot exceed 100%')
    .optional(),
});

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  try {
    const body = await request.json();
    const validatedData = updateUserSchema.parse(body);
    const updateData: any = { ...validatedData };

    // If password is provided, hash it
    if (validatedData.password) {
      const saltRounds = 12;
      updateData.passwordHash = await bcrypt.hash(validatedData.password, saltRounds);
      delete updateData.password;
    }

    // If role is present, convert role name to roleId
    if (validatedData.role) {
      const roleRecord = await prisma.role.findUnique({ where: { name: validatedData.role } });
      if (!roleRecord) {
        return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
      }
      updateData.roleId = roleRecord.id;
      delete updateData.role;
    }

    const existingUser = await prisma.user.findUnique({ where: { id: params.id }, include: { role: { select: { name: true } } } });
    if (!existingUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Disallow editing CUSTOMER users entirely
    if (existingUser.role?.name === 'CUSTOMER') {
      return NextResponse.json({ error: 'Editing Customer users is not allowed.' }, { status: 400 });
    }

    const user = await prisma.user.update({
      where: { id: params.id },
      data: updateData,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        commissionPercentage: true,
        role: true,
        createdAt: true,
      },
    });
    return NextResponse.json(user);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid input data', details: error.errors }, { status: 400 });
    }
    console.error('Error updating user:', error);
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  try {
    const existingUser = await prisma.user.findUnique({ where: { id: params.id } });
    if (!existingUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    await prisma.user.delete({ where: { id: params.id } });
    return NextResponse.json({ message: 'User deleted successfully' }, { status: 200 });
  } catch (error) {
    console.error('Error deleting user:', error);
    return NextResponse.json({ error: 'Failed to delete user' }, { status: 500 });
  }
}
