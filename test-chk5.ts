import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function run() {
    const booking = await prisma.booking.findFirst({
        include: {
            experience: {
                include: {
                    location: {
                        include: { country: true }
                    }
                }
            }
        }
    });
    console.log(booking?.experience?.location?.country);
}
run().finally(() => prisma.$disconnect());
