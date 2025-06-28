const { PrismaClient, Status, BookingStatus, MediaType } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  await prisma.affiliateTracking.deleteMany();
  await prisma.affiliate.deleteMany();
  await prisma.commission.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.review.deleteMany();
  await prisma.media.deleteMany();
  await prisma.experienceAvailability.deleteMany();
  await prisma.experiencePackage.deleteMany();
  await prisma.experience.deleteMany();
  await prisma.event.deleteMany();
  await prisma.location.deleteMany();
  await prisma.country.deleteMany();
  await prisma.user.deleteMany();
  await prisma.role.deleteMany();

  // Define user roles
  const userRoles = ['ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER', 'HOST', 'CUSTOMER'];

  // Create roles
  await Promise.all(
    userRoles.map(role =>
      prisma.role.upsert({
        where: { name: role },
        update: {},
        create: { name: role }
      })
    )
  );

  // Get role IDs
  const adminRole = await prisma.role.findUnique({ where: { name: 'ADMIN' } });
  const hostRole = await prisma.role.findUnique({ where: { name: 'HOST' } });
  const customerRole = await prisma.role.findUnique({ where: { name: 'CUSTOMER' } });

  // Seed country and admin
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@mindsetmingle.com' },
    update: {},
    create: {
      email: 'admin@mindsetmingle.com',
      passwordHash: 'adminpass',
      firstName: 'Super',
      lastName: 'Admin',
      roleId: adminRole.id,
      status: Status.ACTIVE,
    },
  });

  console.log("Country head ID to connect:", adminUser.id);

  const indonesia = await prisma.country.create({
    data: {
      name: 'Indonesia',
      code: 'ID',
      description: "The world's largest archipelago, home to Bali and rich culture.",
      countryHead: {
        connect: { id: adminUser.id } // ✅ Correct way
      }
    }
  });



  // Seed locations and location heads
  const ubud = await prisma.location.create({
    data: {
      name: 'Ubud',
      country: {
        connect: { id: indonesia.id }
      },
      locationHead: {
        create: {
          email: 'made@host.com',
          passwordHash: 'password123',
          firstName: 'Made',
          lastName: 'Sutrisna',
          roleId: hostRole.id,
          status: Status.ACTIVE
        }
      }
    },
    include: { locationHead: true }
  });



  const jatiluwih = await prisma.location.create({
  data: {
    name: 'Jatiluwih',
    country: {
      connect: { id: indonesia.id }
    },
    locationHead: {
      create: {
        email: 'ketut@host.com',
        passwordHash: 'password123',
        firstName: 'Ketut',
        lastName: 'Ayu',
        roleId: hostRole.id,
        status: Status.ACTIVE,
      }
    }
  },
  include: { locationHead: true }
});

  // Create customer
  const customer = await prisma.user.create({
    data: {
      email: 'customer@mindsetmingle.com',
      passwordHash: 'customerpass',
      firstName: 'John',
      lastName: 'Doe',
      roleId: customerRole.id,
      status: Status.ACTIVE
    }
  });

  // Create experiences
  const exp1 = await prisma.experience.create({
    data: {
      title: 'Authentic Balinese Cooking Class',
      description: 'Learn traditional Balinese cooking with a local family',
      shortDescription: 'Cook Balinese food in Ubud',
      price: 45,
      category: 'Food',
      language: 'English',
      duration: '2h',
      maxParticipants: 10,
      status: Status.ACTIVE,
      hostId: ubud.locationHead.id,
      countryId: indonesia.id,
      locationId: ubud.id,
      media: {
        create: [
          {
            url: '/uploads/bali-cooking.jpg',
            type: MediaType.IMAGE
          }
        ]
      }
    }
  });

  const exp2 = await prisma.experience.create({
    data: {
      title: 'Sunrise Yoga at Rice Terraces',
      description: 'Start your day with yoga overlooking stunning terraces',
      shortDescription: 'Morning yoga in Jatiluwih',
      price: 25,
      category: 'Wellness',
      language: 'English',
      duration: '1.5h',
      maxParticipants: 15,
      status: Status.ACTIVE,
      hostId: jatiluwih.locationHead.id,
      countryId: indonesia.id,
      locationId: jatiluwih.id,
      media: {
        create: [
          {
            url: '/uploads/yoga-terrace.jpg',
            type: MediaType.IMAGE
          }
        ]
      }
    }
  });

  // Bookings
  await prisma.booking.create({
    data: {
      experienceId: exp1.id,
      userId: customer.id,
      date: new Date('2024-07-01T09:00:00Z'),
      time: '09:00',
      participants: 2,
      status: BookingStatus.CONFIRMED
    }
  });

  await prisma.booking.create({
    data: {
      experienceId: exp2.id,
      userId: customer.id,
      date: new Date('2024-07-02T06:00:00Z'),
      time: '06:00',
      participants: 1,
      status: BookingStatus.PENDING
    }
  });

  console.log('✅ Seed completed successfully.');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
