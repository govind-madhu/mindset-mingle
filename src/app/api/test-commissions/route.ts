import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { calculateAndDistributeCommissions } from '@/lib/commissionCalculation';
import { CURRENCY_SYMBOL } from "@/lib/constants";

export async function GET() {
    try {
        console.log('--- Testing Hierarchical Commission ---');

        // 1. Create Roles
        let adminRole = await prisma.role.findUnique({ where: { name: 'ADMIN' } });
        if (!adminRole) adminRole = await prisma.role.create({ data: { name: 'ADMIN' } });

        let locHeadRole = await prisma.role.findUnique({ where: { name: 'LOCATION_HEAD' } });
        if (!locHeadRole) locHeadRole = await prisma.role.create({ data: { name: 'LOCATION_HEAD' } });

        let hostRole = await prisma.role.findUnique({ where: { name: 'HOST' } });
        if (!hostRole) hostRole = await prisma.role.create({ data: { name: 'HOST' } });

        // 2. Create Users
        const admin = await prisma.user.create({
            data: {
                email: 'admin_test_comm@example.com',
                firstName: 'Admin',
                roleId: adminRole.id,
                commissionPercentage: 10,
            }
        });

        const locationHead = await prisma.user.create({
            data: {
                email: 'lochead_test_comm@example.com',
                firstName: 'LocationHead',
                roleId: locHeadRole.id,
                createdById: admin.id,
                commissionPercentage: 20,
            }
        });

        const host = await prisma.user.create({
            data: {
                email: 'host_test_comm@example.com',
                firstName: 'Host',
                roleId: hostRole.id,
                createdById: locationHead.id,
                commissionPercentage: 0,
            }
        });

        // 3. Create a Mock Booking ($1000)
        const booking = await prisma.booking.create({
            data: {
                userId: admin.id,
                date: new Date(),
                time: "10:00",
                participants: 1,
                totalPrice: 1000,
                status: 'CONFIRMED'
            }
        });

        console.log(`Booking created for $1000. Host: ${host.id}, Location Head: ${locationHead.id}, Admin: ${admin.id}`);

        // 4. Run calculation
        console.log('Running calculation...');
        await calculateAndDistributeCommissions(booking.id, 1000, host.id);

        // 5. Query and verify results
        const commissions = await prisma.commission.findMany({
            where: { bookingId: booking.id },
            include: { user: true }
        });

        let results = [];
        for (const c of commissions) {
            results.push(`${c.user.firstName} (${c.roleLevel}) got $${c.commissionAmount}`);
        }

        // Cleanup
        console.log('\nCleaning up mock data...');
        await prisma.commission.deleteMany({ where: { bookingId: booking.id } });
        await prisma.booking.delete({ where: { id: booking.id } });
        await prisma.user.deleteMany({ where: { id: { in: [admin.id, locationHead.id, host.id] } } });

        return NextResponse.json({ success: true, results });

    } catch (error: any) {
        console.error(error);
        return NextResponse.json({ success: false, error: error.message });
    }
}
