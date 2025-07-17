const { PrismaClient, Status, BookingStatus, MediaType, PartnerStatus } = require('@prisma/client');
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
  await prisma.partner.deleteMany(); // ✅ Clear existing partners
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

  const adminRole = await prisma.role.findUnique({ where: { name: 'ADMIN' } });
  const hostRole = await prisma.role.findUnique({ where: { name: 'HOST' } });
  const customerRole = await prisma.role.findUnique({ where: { name: 'CUSTOMER' } });

  // Seed admin user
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

  console.log("🌱 Country head ID:", adminUser.id);

  const indonesia = await prisma.country.create({
    data: {
      name: 'Indonesia',
      code: 'ID',
      description: "The world's largest archipelago, home to Bali and rich culture.",
      imageUrl: '/uploads/globe.svg',
      countryHead: {
        connect: { id: adminUser.id }
      }
    }
  });

  // Add more countries for demo, each with a countryHeadId (using adminUser as head)
  await prisma.country.create({
    data: {
      name: 'India',
      code: 'IN',
      description: 'The vibrant and diverse country of India',
      imageUrl: '/uploads/globe.svg',
      countryHead: { connect: { id: adminUser.id } }
    }
  });
  await prisma.country.create({
    data: {
      name: 'Thailand',
      code: 'TH',
      description: 'Land of Smiles, famous for its beaches and temples',
      imageUrl: '/uploads/globe.svg',
      countryHead: { connect: { id: adminUser.id } }
    }
  });
  await prisma.country.create({
    data: {
      name: 'Japan',
      code: 'JP',
      description: 'Land of the Rising Sun, known for its culture and technology',
      imageUrl: '/uploads/globe.svg',
      countryHead: { connect: { id: adminUser.id } }
    }
  });
  await prisma.country.create({
    data: {
      name: 'Morocco',
      code: 'MA',
      description: 'A North African country with rich history and cuisine',
      imageUrl: '/uploads/globe.svg',
      countryHead: { connect: { id: adminUser.id } }
    }
  });

  const ubud = await prisma.location.create({
    data: {
      name: 'Ubud',
      description: 'A cultural heartland of Bali',
      country: { connect: { id: indonesia.id } },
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

  // Seed sample events for Ubud
  await prisma.event.createMany({
    data: [
      {
        title: 'Bali Travel Meetup',
        description: 'Meet fellow travelers and share stories in Bali. Enjoy networking, games, and local snacks in a relaxed setting.',
        dateTime: new Date('2025-08-01T18:00:00Z'),
        locationId: ubud.id,
        hostId: ubud.locationHead.id,
        price: 0,
        type: 'Meetup',
        maxParticipants: 50,
        status: Status.ACTIVE,
        agenda: ['6:00 PM - Welcome', '6:30 PM - Stories', '7:30 PM - Mixer'],
        imageUrl: '/uploads/bali-cooking.jpg',
      },
      {
        title: 'Balinese Cuisine Workshop',
        description: 'Learn to cook authentic Balinese dishes with a local chef. Includes hands-on cooking and tasting session.',
        dateTime: new Date('2025-08-05T14:00:00Z'),
        locationId: ubud.id,
        hostId: ubud.locationHead.id,
        price: 40,
        type: 'Workshop',
        maxParticipants: 20,
        status: Status.ACTIVE,
        agenda: ['2:00 PM - Spices', '2:30 PM - Cooking', '4:00 PM - Tasting'],
        imageUrl: '/uploads/bali-cooking.jpg',
      },
      {
        title: 'Sunrise Yoga Gathering',
        description: 'Start your day with a rejuvenating yoga session surrounded by Ubud’s lush rice fields. All levels welcome.',
        dateTime: new Date('2025-08-10T06:30:00Z'),
        locationId: ubud.id,
        hostId: ubud.locationHead.id,
        price: 15,
        type: 'Wellness',
        maxParticipants: 30,
        status: Status.ACTIVE,
        agenda: ['6:30 AM - Arrival', '7:00 AM - Yoga', '8:00 AM - Healthy Breakfast'],
        imageUrl: '/uploads/yoga-terrace.jpg',
      },
      {
        title: 'Cultural Dance Night',
        description: 'Experience the magic of Balinese dance and music. Includes a short workshop and live performance.',
        dateTime: new Date('2025-08-15T19:00:00Z'),
        locationId: ubud.id,
        hostId: ubud.locationHead.id,
        price: 20,
        type: 'Cultural',
        maxParticipants: 60,
        status: Status.ACTIVE,
        agenda: ['7:00 PM - Welcome', '7:30 PM - Dance Workshop', '8:30 PM - Performance'],
        imageUrl: '/uploads/bali-cooking.jpg',
      },
      {
        title: 'Remote Work Networking',
        description: 'Connect with other digital nomads and remote workers in Ubud. Share tips, stories, and make new friends.',
        dateTime: new Date('2025-08-20T17:00:00Z'),
        locationId: ubud.id,
        hostId: ubud.locationHead.id,
        price: 0,
        type: 'Networking',
        maxParticipants: 40,
        status: Status.ACTIVE,
        agenda: ['5:00 PM - Check-in', '5:30 PM - Networking', '7:00 PM - Closing'],
        imageUrl: '/uploads/window.svg',
      },
    ],
  });


  const jatiluwih = await prisma.location.create({
    data: {
      name: 'Jatiluwih',
      description: 'Beautiful rice terraces',
      country: { connect: { id: indonesia.id } },
      locationHead: {
        create: {
          email: 'ketut@host.com',
          passwordHash: 'password123',
          firstName: 'Ketut',
          lastName: 'Ayu',
          roleId: hostRole.id,
          status: Status.ACTIVE
        }
      }
    },
    include: { locationHead: true }
  });

  // Create customer before bookings/experiences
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

  // Create experiences before bookings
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
          },
          {
            url: '/uploads/yoga-terrace.jpg',
            type: MediaType.IMAGE
          },
          {
            url: '/uploads/window.svg',
            type: MediaType.IMAGE
          }
        ]
      },
      // Remove highlights and requirements if not supported by schema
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
// Create or get a Country Head User
const countryHead = await prisma.user.upsert({
  where: { email: 'countryhead@mindsetmingle.com' },
  update: {},
  create: {
    email: 'countryhead@mindsetmingle.com',
    passwordHash: 'password123', // 🔥 use hashed password in real seeds
    firstName: 'Country',
    lastName: 'Head',
    role: { connect: { name: 'ADMIN' } },
    status: Status.ACTIVE,
  },
});

// Get or create a Country (India)
const india = await prisma.country.upsert({
  where: { code: 'IN' },
  update: {},
  create: {
    name: 'India',
    code: 'IN',
    description: 'The vibrant and diverse country of India',
    countryHead: { connect: { id: countryHead.id } },
  },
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
