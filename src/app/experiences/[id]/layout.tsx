import type { Metadata } from "next";

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  try {
    // Fetch experience details for metadata
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://www.mindsetmingle.com';
    const response = await fetch(`${baseUrl}/api/experiences/${params.id}`, {
      cache: 'no-store'
    });
    
    if (!response.ok) {
      return {
        title: "Experience | Mindset Mingle",
        description: "Discover unique local experiences with Mindset Mingle. Book authentic activities, workshops, and adventures curated by passionate local hosts.",
        alternates: {
          canonical: `/experiences/${params.id}`,
        },
      };
    }

    const experience = await response.json();
    
    return {
      title: `${experience.title} | Mindset Mingle`,
      description: experience.description?.slice(0, 160) || `Experience ${experience.title} - Book this unique local experience in ${experience.location?.name || 'your area'}.`,
      alternates: {
        canonical: `/experiences/${params.id}`,
      },
      openGraph: {
        title: experience.title,
        description: experience.description?.slice(0, 160),
        images: experience.images?.[0] ? [experience.images[0]] : [],
        url: `/experiences/${params.id}`,
        type: 'website',
      },
    };
  } catch (error) {
    console.error('Error generating experience metadata:', error);
    return {
      title: "Experience | Mindset Mingle",
      description: "Discover unique local experiences with Mindset Mingle. Book authentic activities, workshops, and adventures curated by passionate local hosts.",
      alternates: {
        canonical: `/experiences/${params.id}`,
      },
    };
  }
}

export default function ExperienceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
