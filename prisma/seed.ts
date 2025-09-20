const { PrismaClient, Status, BookingStatus, MediaType, PartnerStatus } = require('@prisma/client');
const bcrypt = require('bcryptjs');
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
  await prisma.savedExperience.deleteMany(); // Add this line to delete saved experiences first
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
  const sublocationRole = await prisma.role.findUnique({ where: { name: 'SUBLOCATION_PARTNER' } });
  const hostRole = await prisma.role.findUnique({ where: { name: 'HOST' } });
  const customerRole = await prisma.role.findUnique({ where: { name: 'CUSTOMER' } });

  // Hash passwords
  const saltRounds = 12;
  const adminPasswordHash = await bcrypt.hash('adminpass', saltRounds);
  const hostPasswordHash = await bcrypt.hash('password123', saltRounds);

  // Seed admin user
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@mindsetmingle.com' },
    update: {},
    create: {
      email: 'admin@mindsetmingle.com',
      passwordHash: adminPasswordHash,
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
          passwordHash: hostPasswordHash,
          firstName: 'Made',
          lastName: 'Sutrisna',
          roleId: sublocationRole.id,
          status: Status.ACTIVE
        }
      }
    },
    include: { locationHead: true }
  });

  // Seed sample events for Ubud (create individually to get numeric IDs)
  const eventPayloads = [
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
      imageUrl: 'https://sheencotraveldmc.com/wp-content/uploads/2018/08/Events.jpg',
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
      imageUrl: 'https://sheencotraveldmc.com/wp-content/uploads/2018/08/Events.jpg',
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
      imageUrl: 'https://sheencotraveldmc.com/wp-content/uploads/2018/08/Events.jpg',
    },
  /* ...keep a representative subset to keep seed fast... */
  ];
  const createdEvents = [];
  for (const data of eventPayloads) {
    const e = await prisma.event.create({ data });
    createdEvents.push(e);
  }
  


  const jatiluwih = await prisma.location.create({
    data: {
      name: 'Jatiluwih',
      description: 'Beautiful rice terraces',
      country: { connect: { id: indonesia.id } },
      locationHead: {
        create: {
          email: 'ketut@host.com',
          passwordHash: hostPasswordHash,
          firstName: 'Ketut',
          lastName: 'Ayu',
          roleId: sublocationRole.id,
          status: Status.ACTIVE
        }
      }
    },
    include: { locationHead: true }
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

  // Create additional locations for more diverse experiences
  const bangkok = await prisma.location.create({
    data: {
      name: 'Bangkok',
      description: 'The vibrant capital of Thailand',
      country: { connect: { id: (await prisma.country.findFirst({ where: { name: 'Thailand' } })).id } },
      locationHead: {
        create: {
          email: 'somchai@host.com',
          passwordHash: hostPasswordHash,
          firstName: 'Somchai',
          lastName: 'Pattanakul',
          roleId: sublocationRole.id,
          status: Status.ACTIVE
        }
      }
    },
    include: { locationHead: true }
  });

  const tokyo = await prisma.location.create({
    data: {
      name: 'Tokyo',
      description: 'The bustling capital of Japan',
      country: { connect: { id: (await prisma.country.findFirst({ where: { name: 'Japan' } })).id } },
      locationHead: {
        create: {
          email: 'yuki@host.com',
          passwordHash: hostPasswordHash,
          firstName: 'Yuki',
          lastName: 'Tanaka',
          roleId: sublocationRole.id,
          status: Status.ACTIVE
        }
      }
    },
    include: { locationHead: true }
  });

  const marrakech = await prisma.location.create({
    data: {
      name: 'Marrakech',
      description: 'The red city of Morocco',
      country: { connect: { id: (await prisma.country.findFirst({ where: { name: 'Morocco' } })).id } },
      locationHead: {
        create: {
          email: 'ahmed@host.com',
          passwordHash: hostPasswordHash,
          firstName: 'Ahmed',
          lastName: 'Alami',
          roleId: sublocationRole.id,
          status: Status.ACTIVE
        }
      }
    },
    include: { locationHead: true }
  });

  const mumbai = await prisma.location.create({
    data: {
      name: 'Mumbai',
      description: 'The financial capital of India',
      country: { connect: { id: (await prisma.country.findFirst({ where: { name: 'India' } })).id } },
      locationHead: {
        create: {
          email: 'priya@host.com',
          passwordHash: hostPasswordHash,
          firstName: 'Priya',
          lastName: 'Sharma',
          roleId: sublocationRole.id,
          status: Status.ACTIVE
        }
      }
    },
    include: { locationHead: true }
  });

  // Create 15 diverse experiences
  const experienceData = [
    {
      title: 'Bali Cooking Class',
      description: 'Learn to cook authentic Balinese cuisine with a local chef in a traditional kitchen setting.',
      shortDescription: 'Master Balinese cooking techniques',
      price: 120,
      category: 'Food & Cooking',
      language: 'English',
      duration: '3 hours',
      maxParticipants: 8,
      isFeatured: true,
      hostId: ubud.locationHead.id,
      countryId: indonesia.id,
      locationId: ubud.id,
      requirements: ['No cooking experience required', 'Comfortable walking shoes'],
      includes: ['All ingredients', 'Recipe booklet', 'Apron and cooking tools', 'Lunch included']
    },
    {
      title: 'Paris Photography Walk',
      description: 'Capture the beauty of Paris on this guided photography tour through iconic landmarks.',
      shortDescription: 'Photograph Paris like a pro',
      price: 80,
      category: 'Photography',
      language: 'English',
      duration: '2 hours',
      maxParticipants: 12,
      isFeatured: false,
      hostId: bangkok.locationHead.id, // Using different host for variety
      countryId: (await prisma.country.findFirst({ where: { name: 'Thailand' } })).id,
      locationId: bangkok.id,
      requirements: ['Camera or smartphone', 'Comfortable walking shoes'],
      includes: ['Professional photography tips', 'Iconic location access', 'Photo editing workshop']
    },
    {
      title: 'Tokyo Sushi Making Experience',
      description: 'Master sushi making with a professional Tokyo chef in an authentic Japanese setting.',
      shortDescription: 'Learn sushi from a master chef',
      price: 150,
      category: 'Food & Cooking',
      language: 'English, Japanese',
      duration: '2.5 hours',
      maxParticipants: 6,
      isFeatured: true,
      hostId: tokyo.locationHead.id,
      countryId: (await prisma.country.findFirst({ where: { name: 'Japan' } })).id,
      locationId: tokyo.id,
      requirements: ['No experience needed', 'Clean hands'],
      includes: ['Premium ingredients', 'Sushi rolling mat', 'Certificate of completion', 'Sake tasting']
    },
    {
      title: 'Safari Adventure in Kenya',
      description: 'Explore the wild savannahs of Kenya on a guided safari tour with expert wildlife guides.',
      shortDescription: 'Wildlife safari in Africa',
      price: 500,
      category: 'Adventure',
      language: 'English',
      duration: '5 days',
      maxParticipants: 15,
      isFeatured: false,
      hostId: marrakech.locationHead.id,
      countryId: (await prisma.country.findFirst({ where: { name: 'Morocco' } })).id,
      locationId: marrakech.id,
      requirements: ['Good physical condition', 'Vaccination records'],
      includes: ['Luxury accommodation', 'All meals', 'Transportation', 'Professional guide']
    },
    {
      title: 'Moroccan Desert Trek',
      description: 'Experience the magic of the Sahara Desert with camel rides and traditional camping.',
      shortDescription: 'Desert adventure in Morocco',
      price: 200,
      category: 'Adventure',
      language: 'English, Arabic',
      duration: '2 days',
      maxParticipants: 20,
      isFeatured: true,
      hostId: marrakech.locationHead.id,
      countryId: (await prisma.country.findFirst({ where: { name: 'Morocco' } })).id,
      locationId: marrakech.id,
      requirements: ['Moderate fitness level', 'Desert-appropriate clothing'],
      includes: ['Camel trek', 'Traditional tent accommodation', 'Berber music', 'Sunset dinner']
    },
    {
      title: 'Thai Massage Workshop',
      description: 'Learn traditional Thai massage techniques from certified instructors in Bangkok.',
      shortDescription: 'Master Thai massage techniques',
      price: 95,
      category: 'Wellness',
      language: 'English, Thai',
      duration: '4 hours',
      maxParticipants: 10,
      isFeatured: false,
      hostId: bangkok.locationHead.id,
      countryId: (await prisma.country.findFirst({ where: { name: 'Thailand' } })).id,
      locationId: bangkok.id,
      requirements: ['No prior experience', 'Comfortable clothing'],
      includes: ['Massage table', 'Aromatherapy oils', 'Certificate', 'Practice session']
    },
    {
      title: 'Indian Yoga Retreat',
      description: 'Deepen your yoga practice in the spiritual heart of India with expert instructors.',
      shortDescription: 'Yoga retreat in India',
      price: 180,
      category: 'Wellness',
      language: 'English, Hindi',
      duration: '3 days',
      maxParticipants: 25,
      isFeatured: true,
      hostId: mumbai.locationHead.id,
      countryId: (await prisma.country.findFirst({ where: { name: 'India' } })).id,
      locationId: mumbai.id,
      requirements: ['Yoga mat', 'Meditation cushion', 'Open mind'],
      includes: ['Daily yoga sessions', 'Meditation classes', 'Vegetarian meals', 'Accommodation']
    },
    {
      title: 'Japanese Tea Ceremony',
      description: 'Experience the traditional Japanese tea ceremony in a serene Kyoto setting.',
      shortDescription: 'Traditional tea ceremony',
      price: 65,
      category: 'Cultural',
      language: 'English, Japanese',
      duration: '1.5 hours',
      maxParticipants: 8,
      isFeatured: false,
      hostId: tokyo.locationHead.id,
      countryId: (await prisma.country.findFirst({ where: { name: 'Japan' } })).id,
      locationId: tokyo.id,
      requirements: ['Respectful attire', 'Remove shoes'],
      includes: ['Traditional kimono rental', 'Tea ceremony explanation', 'Matcha and sweets', 'Photo opportunity']
    },
    {
      title: 'Vietnamese Street Food Tour',
      description: 'Explore Hanoi\'s vibrant street food scene with a local guide and food expert.',
      shortDescription: 'Street food adventure in Hanoi',
      price: 45,
      category: 'Food & Cooking',
      language: 'English, Vietnamese',
      duration: '3 hours',
      maxParticipants: 15,
      isFeatured: false,
      hostId: bangkok.locationHead.id,
      countryId: (await prisma.country.findFirst({ where: { name: 'Thailand' } })).id,
      locationId: bangkok.id,
      requirements: ['Adventurous palate', 'Comfortable walking'],
      includes: ['Food tastings', 'Local guide', 'Recipe cards', 'Market tour']
    },
    {
      title: 'Turkish Hammam Experience',
      description: 'Relax in a traditional Turkish bath and spa treatment in Istanbul.',
      shortDescription: 'Traditional Turkish spa',
      price: 75,
      category: 'Wellness',
      language: 'English, Turkish',
      duration: '2 hours',
      maxParticipants: 12,
      isFeatured: false,
      hostId: marrakech.locationHead.id,
      countryId: (await prisma.country.findFirst({ where: { name: 'Morocco' } })).id,
      locationId: marrakech.id,
      requirements: ['Swimsuit', 'Towel'],
      includes: ['Traditional hammam treatment', 'Aromatherapy oils', 'Tea service', 'Relaxation area']
    },
    {
      title: 'Peruvian Cooking Class',
      description: 'Learn to cook authentic Peruvian dishes with local ingredients and traditional methods.',
      shortDescription: 'Cook Peruvian cuisine',
      price: 110,
      category: 'Food & Cooking',
      language: 'English, Spanish',
      duration: '3.5 hours',
      maxParticipants: 10,
      isFeatured: true,
      hostId: mumbai.locationHead.id,
      countryId: (await prisma.country.findFirst({ where: { name: 'India' } })).id,
      locationId: mumbai.id,
      requirements: ['No cooking experience needed', 'Appetite for learning'],
      includes: ['Local ingredients', 'Cooking equipment', 'Recipe book', 'Wine pairing']
    },
    {
      title: 'Greek Island Sailing',
      description: 'Sail around the beautiful Greek islands on a private yacht with experienced crew.',
      shortDescription: 'Sailing adventure in Greece',
      price: 350,
      category: 'Adventure',
      language: 'English, Greek',
      duration: '1 day',
      maxParticipants: 8,
      isFeatured: false,
      hostId: tokyo.locationHead.id,
      countryId: (await prisma.country.findFirst({ where: { name: 'Japan' } })).id,
      locationId: tokyo.id,
      requirements: ['Swimming ability', 'Motion sickness medication if needed'],
      includes: ['Professional crew', 'Safety equipment', 'Lunch on board', 'Swimming stops']
    },
    {
      title: 'Brazilian Capoeira Class',
      description: 'Learn the art of Capoeira, a Brazilian martial art and dance form.',
      shortDescription: 'Learn Brazilian martial arts',
      price: 60,
      category: 'Fitness',
      language: 'English, Portuguese',
      duration: '2 hours',
      maxParticipants: 20,
      isFeatured: false,
      hostId: mumbai.locationHead.id,
      countryId: (await prisma.country.findFirst({ where: { name: 'India' } })).id,
      locationId: mumbai.id,
      requirements: ['Comfortable athletic wear', 'No prior experience needed'],
      includes: ['Traditional music', 'Training equipment', 'Cultural history lesson', 'Performance opportunity']
    },
    {
      title: 'Egyptian Pyramids Tour',
      description: 'Explore the ancient pyramids and learn about Egyptian history with expert guides.',
      shortDescription: 'Ancient Egypt exploration',
      price: 85,
      category: 'Cultural',
      language: 'English, Arabic',
      duration: '4 hours',
      maxParticipants: 25,
      isFeatured: false,
      hostId: marrakech.locationHead.id,
      countryId: (await prisma.country.findFirst({ where: { name: 'Morocco' } })).id,
      locationId: marrakech.id,
      requirements: ['Comfortable walking shoes', 'Sun protection'],
      includes: ['Expert Egyptologist guide', 'Entrance fees', 'Transportation', 'Traditional lunch']
    },
    {
      title: 'Australian Aboriginal Art Workshop',
      description: 'Create traditional Aboriginal art with indigenous artists in the heart of Australia.',
      shortDescription: 'Indigenous art creation',
      price: 130,
      category: 'Art & Culture',
      language: 'English',
      duration: '3 hours',
      maxParticipants: 15,
      isFeatured: true,
      hostId: ubud.locationHead.id,
      countryId: indonesia.id,
      locationId: ubud.id,
      requirements: ['No artistic experience needed', 'Open mind'],
      includes: ['Traditional materials', 'Cultural storytelling', 'Art supplies', 'Certificate of participation']
    }
  ];

  // Create all experiences with the provided image URL and specific IDs
  for (let i = 0; i < experienceData.length; i++) {
    const expData = experienceData[i];
    await prisma.experience.create({
      data: {
        id: (i + 1).toString(), // Use IDs 1-15
        ...expData,
        imageUrl: 'https://www.creativetravelguide.com/wp-content/uploads/2022/02/unique-travel-experiences.jpg',
        status: Status.ACTIVE,
        media: {
          create: [
            {
              url: 'https://www.creativetravelguide.com/wp-content/uploads/2022/02/unique-travel-experiences.jpg',
              type: MediaType.IMAGE
            }
          ]
        }
      }
    });
  }

  // Add sample packages and availability for the first two experiences
  const allExperiences = await prisma.experience.findMany({ orderBy: { createdAt: 'asc' } });
  if (allExperiences.length >= 2) {
    const [e1, e2] = allExperiences;
    await prisma.experiencePackage.createMany({
      data: [
        {
          experienceId: e1.id,
          name: 'Standard',
          duration: '2h',
          pricePerPerson: 45,
          maxParticipants: 10,
          inclusions: ['Ingredients', 'Recipe booklet'],
          description: 'Great for first-timers',
          highlights: ['Hands-on', 'Local chef'],
        },
        {
          experienceId: e1.id,
          name: 'Premium',
          duration: '3h',
          pricePerPerson: 65,
          maxParticipants: 8,
          inclusions: ['Everything in Standard', 'Dessert'],
          description: 'Includes dessert and gift',
          highlights: ['Small group', 'Bonus dessert'],
        },
        {
          experienceId: e2.id,
          name: 'Morning Flow',
          duration: '1.5h',
          pricePerPerson: 25,
          maxParticipants: 15,
          inclusions: ['Yoga mat rental', 'Tea'],
          description: 'Perfect start to the day',
          highlights: ['Sunrise views', 'All levels'],
        },
      ]
    });
    await prisma.experienceAvailability.createMany({
      data: [
        { experienceId: e1.id, day: 'Monday', startTime: '10:00', endTime: '12:00', slotsAvailable: 10 },
        { experienceId: e1.id, day: 'Wednesday', startTime: '14:00', endTime: '16:00', slotsAvailable: 10 },
        { experienceId: e2.id, day: 'Tuesday', startTime: '06:30', endTime: '08:00', slotsAvailable: 15 },
        { experienceId: e2.id, day: 'Thursday', startTime: '06:30', endTime: '08:00', slotsAvailable: 15 },
      ]
    });
  }

  // Create a customer user for reviews and bookings
  const customer = await prisma.user.upsert({
    where: { email: 'customer@example.com' },
    update: {},
    create: {
      email: 'customer@example.com',
      passwordHash: hostPasswordHash,
      firstName: 'John',
      lastName: 'Doe',
      roleId: customerRole.id,
      status: Status.ACTIVE,
    },
  });

  // Bookings
  const booking1 = await prisma.booking.create({
    data: {
      experienceId: exp1.id,
      userId: customer.id,
      date: new Date('2024-07-01T09:00:00Z'),
      time: '09:00',
      participants: 2,
      status: BookingStatus.CONFIRMED,
      totalPrice: exp1.price * 2,
    }
  });

  const booking2 = await prisma.booking.create({
    data: {
      experienceId: exp2.id,
      userId: customer.id,
      date: new Date('2024-07-02T06:00:00Z'),
      time: '06:00',
      participants: 1,
      status: BookingStatus.PENDING,
      totalPrice: exp2.price * 1,
    }
  });

  // Payment for confirmed booking
  await prisma.payment.create({
    data: {
      bookingId: booking1.id,
      amount: booking1.totalPrice || exp1.price * 2,
      paymentMethod: 'CARD',
      status: 'PAID',
      refunded: false,
    }
  });

  // Commission for confirmed booking (10% example)
  await prisma.commission.create({
    data: {
      userId: ubud.locationHead.id,
      bookingId: booking1.id,
      amount: booking1.totalPrice || exp1.price * 2,
      roleLevel: 'HOST',
      commissionAmount: ((booking1.totalPrice || exp1.price * 2) * 0.10),
      status: 'DUE',
    }
  });

  // Partner profile for a host user
  await prisma.partner.create({
    data: {
      userId: ubud.locationHead.id,
      businessName: 'Ubud Experiences Co.',
      website: 'https://ubud-experiences.example.com',
      approvalStatus: PartnerStatus.APPROVED,
    }
  });

  // Affiliate and tracking for customer
  const affiliate = await prisma.affiliate.create({
    data: {
      userId: customer.id,
      code: 'WELCOME10',
      type: 'REFERRAL',
      earnings: 0,
    }
  });

  await prisma.affiliateTracking.create({
    data: {
      affiliateId: affiliate.id,
      bookingId: booking1.id,
      clicks: 12,
      conversions: 1,
      commissionEarned: ((booking1.totalPrice || exp1.price * 2) * 0.05),
    }
  });

  // Saved experiences for customer
  await prisma.savedExperience.createMany({
    data: [
      { userId: customer.id, experienceId: exp1.id },
      { userId: customer.id, experienceId: exp2.id },
    ]
  });

  // Create reviews for events using created numeric IDs
  const eventIds = createdEvents.map(e => e.id).slice(0, 5);
  const reviewData = [
    { rating: 5, comment: "Amazing experience! The host was incredibly knowledgeable and friendly." },
    { rating: 4, comment: "Great event, well organized and lots of fun. Would definitely recommend!" },
    { rating: 5, comment: "Exceeded my expectations. The atmosphere was perfect and the activities were engaging." },
    { rating: 4, comment: "Really enjoyed this event. Good value for money and met some great people." },
    { rating: 5, comment: "Fantastic experience! The host went above and beyond to make it special." }
  ];

  for (let i = 0; i < eventIds.length; i++) {
    await prisma.review.create({
      data: {
        eventId: eventIds[i],
        userId: customer.id,
        rating: reviewData[i].rating,
        comment: reviewData[i].comment,
        date: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000) // Random date within last 30 days
      }
    });
  }

  // Extra reviews
  for (let i = 0; i < Math.min(eventIds.length, 3); i++) {
    await prisma.review.create({
      data: {
        eventId: eventIds[i],
        userId: customer.id,
        rating: 4,
        comment: 'Well-organized and enjoyable.',
        date: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000)
      }
    });
  }
// Create or get a Country Head User
const countryHead = await prisma.user.upsert({
  where: { email: 'countryhead@mindsetmingle.com' },
  update: {},
  create: {
    email: 'countryhead@mindsetmingle.com',
    passwordHash: adminPasswordHash,
    firstName: 'Country',
    lastName: 'Head',
    role: { connect: { name: 'COUNTRY_HEAD' } },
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
