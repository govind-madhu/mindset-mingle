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
        id: "1",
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
        id: "2",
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
        id: "3",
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
      {
        id: "4",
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
        imageUrl: 'https://sheencotraveldmc.com/wp-content/uploads/2018/08/Events.jpg',
      },
      {
        id: "5",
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
        imageUrl: 'https://sheencotraveldmc.com/wp-content/uploads/2018/08/Events.jpg',
      },
      {
        id: "6",
        title: 'Ubud Art Walk',
        description: 'Join a guided walk through Ubud’s art galleries and artisan studios. Includes local snacks and a painting demo.',
        dateTime: new Date('2025-08-22T10:00:00Z'),
        locationId: ubud.id,
        hostId: ubud.locationHead.id,
        price: 10,
        type: 'Tour',
        maxParticipants: 25,
        status: Status.ACTIVE,
        agenda: ['10:00 AM - Gallery Tour', '11:30 AM - Studio Visit', '12:30 PM - Snacks & Q&A'],
        imageUrl: 'https://sheencotraveldmc.com/wp-content/uploads/2018/08/Events.jpg',
      },
      {
        id: "7",
        title: 'Tropical Coding Retreat',
        description: 'A focused co-working and mentorship day for developers in a serene tropical setting.',
        dateTime: new Date('2025-08-25T09:00:00Z'),
        locationId: ubud.id,
        hostId: ubud.locationHead.id,
        price: 25,
        type: 'Workshop',
        maxParticipants: 30,
        status: Status.ACTIVE,
        agenda: ['9:00 AM - Kickoff', '9:30 AM - Sessions', '12:00 PM - Group Lunch', '2:00 PM - Code Lab'],
        imageUrl: 'https://sheencotraveldmc.com/wp-content/uploads/2018/08/Events.jpg',
      },
      {
        id: "8",
        title: 'Jungle Meditation Evening',
        description: 'A calming group meditation experience in the jungle, led by a local mindfulness guide.',
        dateTime: new Date('2025-08-28T17:30:00Z'),
        locationId: ubud.id,
        hostId: ubud.locationHead.id,
        price: 12,
        type: 'Wellness',
        maxParticipants: 40,
        status: Status.ACTIVE,
        agenda: ['5:30 PM - Walk to Site', '6:00 PM - Guided Meditation', '7:00 PM - Tea Circle'],
        imageUrl: 'https://sheencotraveldmc.com/wp-content/uploads/2018/08/Events.jpg',
      },
      {
        id: "9",
        title: 'Sustainable Living Panel',
        description: 'Hear from local sustainability experts about eco-tourism, permaculture, and conscious living in Bali.',
        dateTime: new Date('2025-08-30T15:00:00Z'),
        locationId: ubud.id,
        hostId: ubud.locationHead.id,
        price: 5,
        type: 'Seminar',
        maxParticipants: 100,
        status: Status.ACTIVE,
        agenda: ['3:00 PM - Introductions', '3:30 PM - Talks', '5:00 PM - Panel Discussion'],
        imageUrl: 'https://sheencotraveldmc.com/wp-content/uploads/2018/08/Events.jpg',
      },
      {
        id: "10",
        title: 'Indie Film Screening Night',
        description: 'Enjoy an outdoor screening of independent Balinese and international short films.',
        dateTime: new Date('2025-09-01T20:00:00Z'),
        locationId: ubud.id,
        hostId: ubud.locationHead.id,
        price: 8,
        type: 'Entertainment',
        maxParticipants: 80,
        status: Status.ACTIVE,
        agenda: ['8:00 PM - Doors Open', '8:30 PM - Screenings Begin', '10:00 PM - Closing'],
        imageUrl: 'https://sheencotraveldmc.com/wp-content/uploads/2018/08/Events.jpg',
      },
      {
        id: "11",
        title: 'Bamboo Architecture Tour',
        description: 'Visit unique bamboo structures around Ubud and learn about sustainable building techniques.',
        dateTime: new Date('2025-09-03T11:00:00Z'),
        locationId: ubud.id,
        hostId: ubud.locationHead.id,
        price: 18,
        type: 'Tour',
        maxParticipants: 30,
        status: Status.ACTIVE,
        agenda: ['11:00 AM - Tour Start', '12:30 PM - Q&A with Architect', '1:00 PM - Lunch'],
        imageUrl: 'https://sheencotraveldmc.com/wp-content/uploads/2018/08/Events.jpg',
      },
      {
        id: "12",
        title: 'Balinese Language Basics',
        description: 'A beginner-friendly crash course on conversational Balinese phrases for travelers.',
        dateTime: new Date('2025-09-05T13:00:00Z'),
        locationId: ubud.id,
        hostId: ubud.locationHead.id,
        price: 10,
        type: 'Workshop',
        maxParticipants: 25,
        status: Status.ACTIVE,
        agenda: ['1:00 PM - Greetings', '2:00 PM - Common Phrases', '3:00 PM - Practice Groups'],
        imageUrl: 'https://sheencotraveldmc.com/wp-content/uploads/2018/08/Events.jpg',
      },
      {
        id: "13",
        title: 'Balinese Batik Painting',
        description: 'Create your own batik cloth using traditional Balinese techniques with a master artisan.',
        dateTime: new Date('2025-09-07T10:00:00Z'),
        locationId: ubud.id,
        hostId: ubud.locationHead.id,
        price: 30,
        type: 'Art',
        maxParticipants: 15,
        status: Status.ACTIVE,
        agenda: ['10:00 AM - Materials Overview', '10:30 AM - Drawing & Dyeing', '12:30 PM - Gallery View'],
        imageUrl: 'https://sheencotraveldmc.com/wp-content/uploads/2018/08/Events.jpg',
      },
      {
        id: "14",
        title: 'Spiritual Ceremony Tour',
        description: 'Observe and participate in an authentic Balinese temple ceremony with local guides.',
        dateTime: new Date('2025-09-09T16:00:00Z'),
        locationId: ubud.id,
        hostId: ubud.locationHead.id,
        price: 22,
        type: 'Cultural',
        maxParticipants: 30,
        status: Status.ACTIVE,
        agenda: ['4:00 PM - Temple Walk', '4:30 PM - Ceremony Briefing', '5:00 PM - Ceremony'],
        imageUrl: 'https://sheencotraveldmc.com/wp-content/uploads/2018/08/Events.jpg',
      },
      {
        id: "15",
        title: 'Startup Founders Roundtable',
        description: 'An open discussion for founders and tech enthusiasts on building startups in Southeast Asia.',
        dateTime: new Date('2025-09-12T17:00:00Z'),
        locationId: ubud.id,
        hostId: ubud.locationHead.id,
        price: 0,
        type: 'Networking',
        maxParticipants: 40,
        status: Status.ACTIVE,
        agenda: ['5:00 PM - Arrival & Icebreaker', '5:30 PM - Open Table', '7:00 PM - Mixer'],
        imageUrl: 'https://sheencotraveldmc.com/wp-content/uploads/2018/08/Events.jpg',
      },
      {
        id: "16",
        title: 'Ubud Eco Market Tour',
        description: 'Discover local eco-brands, sustainable food, and crafts in a walking tour of Ubud’s green markets.',
        dateTime: new Date('2025-09-14T09:00:00Z'),
        locationId: ubud.id,
        hostId: ubud.locationHead.id,
        price: 7,
        type: 'Tour',
        maxParticipants: 35,
        status: Status.ACTIVE,
        agenda: ['9:00 AM - Meet & Greet', '9:30 AM - Market Tour', '11:00 AM - Snacks & Rest'],
        imageUrl: 'https://sheencotraveldmc.com/wp-content/uploads/2018/08/Events.jpg',
      },
      {
        id: "17",
        title: 'Live Acoustic Night',
        description: 'Enjoy live acoustic music in a cozy candlelit garden setting with local and guest performers.',
        dateTime: new Date('2025-09-16T19:00:00Z'),
        locationId: ubud.id,
        hostId: ubud.locationHead.id,
        price: 10,
        type: 'Entertainment',
        maxParticipants: 70,
        status: Status.ACTIVE,
        agenda: ['7:00 PM - Welcome', '7:30 PM - Live Music', '9:00 PM - Jam Session'],
        imageUrl: 'https://sheencotraveldmc.com/wp-content/uploads/2018/08/Events.jpg',
      },
      {
        id: "18",
        title: 'Photography Walk: Rice Terraces',
        description: 'Capture the beauty of Bali’s rice terraces with a local photography guide.',
        dateTime: new Date('2025-09-18T08:00:00Z'),
        locationId: ubud.id,
        hostId: ubud.locationHead.id,
        price: 20,
        type: 'Workshop',
        maxParticipants: 20,
        status: Status.ACTIVE,
        agenda: ['8:00 AM - Meet & Setup', '8:30 AM - Walk Begins', '10:30 AM - Photo Review'],
        imageUrl: 'https://sheencotraveldmc.com/wp-content/uploads/2018/08/Events.jpg',
      },
      {
        id: "19",
        title: 'Intro to Balinese Gamelan',
        description: 'Try your hand at traditional gamelan instruments with guidance from master musicians.',
        dateTime: new Date('2025-09-20T14:00:00Z'),
        locationId: ubud.id,
        hostId: ubud.locationHead.id,
        price: 15,
        type: 'Music',
        maxParticipants: 25,
        status: Status.ACTIVE,
        agenda: ['2:00 PM - Intro & Warm-up', '2:30 PM - Group Play', '3:30 PM - Wrap-Up'],
        imageUrl: 'https://sheencotraveldmc.com/wp-content/uploads/2018/08/Events.jpg',
      },
      {
        id: "20",
        title: 'Nature Sketching Class',
        description: 'Draw Bali’s natural wonders with instruction from a local artist in a peaceful garden.',
        dateTime: new Date('2025-09-22T09:00:00Z'),
        locationId: ubud.id,
        hostId: ubud.locationHead.id,
        price: 18,
        type: 'Art',
        maxParticipants: 20,
        status: Status.ACTIVE,
        agenda: ['9:00 AM - Materials & Setup', '9:30 AM - Sketching', '11:30 AM - Critique & Share'],
        imageUrl: 'https://sheencotraveldmc.com/wp-content/uploads/2018/08/Events.jpg',
      },
    ],
    skipDuplicates: true,
  });
  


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
          roleId: hostRole.id,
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
          roleId: hostRole.id,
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
          roleId: hostRole.id,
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
          roleId: hostRole.id,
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
          roleId: hostRole.id,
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

  // Create reviews for events
  const eventIds = ["1", "2", "3", "4", "5"];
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

  // Create additional reviews for more events
  const additionalReviewData = [
    { rating: 4, comment: "Really fun and educational experience. The instructor was patient and helpful." },
    { rating: 5, comment: "Absolutely loved this! The location was perfect and the activities were well-planned." },
    { rating: 4, comment: "Great value for money. Met some amazing people and learned a lot." },
    { rating: 5, comment: "This exceeded all my expectations. Highly recommend to anyone visiting the area." },
    { rating: 4, comment: "Well-organized event with a friendly atmosphere. Would definitely do it again!" }
  ];

  for (let i = 0; i < 5; i++) {
    await prisma.review.create({
      data: {
        eventId: eventIds[i % eventIds.length], // Cycle through events
        userId: customer.id,
        rating: additionalReviewData[i].rating,
        comment: additionalReviewData[i].comment,
        date: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000) // Random date within last 30 days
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
