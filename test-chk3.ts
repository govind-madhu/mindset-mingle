import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function run() {
    const comms = await prisma.commission.findMany({
        where: { roleLevel: 'COUNTRY_HEAD' }
    });
    console.log("Country Head Comms:", comms);
}
run().finally(() => prisma.$disconnect());
