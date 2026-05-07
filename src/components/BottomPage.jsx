import React from "react";
import Image from "next/image";
import { Compass, Users, Heart } from "lucide-react";

export default function BottomPage() {
  const features = [
    {
      icon: Compass,
      title: "Explore Unique Experiences",
      description:
        "Browse handpicked events, activities, and experiences created to help you discover something different.",
      image: "/images/Landing-page-img1.jpeg",
    },
    {
      icon: Users,
      title: "Meet the People Behind Them",
      description:
        "Connect with hosts, creators, artists, and local experts who bring each experience to life.",
      image: "/images/Landing-page-img2.jpeg",
    },
    {
      icon: Heart,
      title: "Make It Memorable",
      description:
        "Step beyond the usual plans and create stories, moments, and connections you will actually remember.",
      image: "/images/Landing-page-img3.jpeg",
    },
  ];

  return (
    <div className="px-4 py-12 sm:py-16 bg-[#fafafa]">
      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="mb-10 text-center sm:mb-12">
          <h2 className="text-4xl md:text-5xl font-bold text-[#13294B] mb-6 leading-tight">
            Experience Places Differently
          </h2>
          <div className="h-1 w-16 bg-[#327d81] mx-auto mb-6"></div>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto leading-relaxed">
            Go beyond the usual plans and discover experiences shaped by local people, culture, and creativity.
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <div key={index} className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm transition-all duration-300 hover:shadow-md flex flex-col">
                <div className="flex justify-center mb-6 mt-4">
                  <div className="w-16 h-16 bg-[#e6f4f1] rounded-full flex items-center justify-center">
                    <Icon className="w-8 h-8 text-[#327d81]" />
                  </div>
                </div>

                <div className="text-center flex-grow flex flex-col px-2 mb-6">
                  <h3 className="text-xl font-bold text-gray-900 mb-3">
                    {feature.title}
                  </h3>
                  <p className="text-gray-600 text-sm leading-relaxed">
                    {feature.description}
                  </p>
                </div>

                <div className="relative w-full h-72 mt-auto rounded-2xl overflow-hidden">
                  <Image
                    src={feature.image}
                    alt={feature.title}
                    fill
                    className="object-cover"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
