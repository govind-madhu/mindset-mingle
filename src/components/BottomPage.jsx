import React from "react";
import Earth from "../assets/icons/Earth.png";
import Host from "../assets/icons/Frame.png";
import Travel from "../assets/icons/Group.png";
import Image from "next/image";

export default function CommunityStats() {
  const features = [
    {
      icon: Earth,
      title: "Discover Experiences",
      description:
        "Find unique activities that align with your travel style and passions.",
      bgColor: "bg-teal-100",
    },
    {
      icon: Host,
      title: "Connect with Hosts",
      description:
        "Communicate directly with passionate locals who share their culture.",
      bgColor: "bg-teal-100",
    },
    {
      icon: Travel,
      title: "Travel Meaningfully",
      description:
        "Go beyond tourism and create lasting memories and connections.",
      bgColor: "bg-teal-100",
    },
  ];

  return (
    <section className="px-4 py-12 md:py-16">
      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="text-center mb-10 md:mb-14">
          <div className="inline-block">
            <h2 className="text-3xl md:text-5xl font-bold text-[#13294B] mb-5 leading-tight">
              How It Works
            </h2>
            <div className="h-1 w-20 bg-teal-400 mx-auto rounded-full mb-5"></div>
          </div>
          <p className="text-base md:text-lg text-gray-600 max-w-2xl mx-auto leading-relaxed">
            Handpicked experiences that showcase the best of what our city has
            to offer.
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 items-stretch">
          {features.map((feature, index) => (
            <div key={index} className="group relative flex">
              {/* Card */}
              <div className="relative bg-white backdrop-blur-sm bg-opacity-90 rounded-3xl p-7 md:p-8 border border-gray-100 shadow-xl shadow-black/5 transition-all duration-700 ease-out hover:shadow-2xl hover:shadow-black/10 hover:-translate-y-2 hover:scale-105 flex flex-col w-full min-h-[280px] md:min-h-[340px]">
                {/* Icon Container */}
                <div className="relative mb-5 flex-shrink-0">
                  <div
                    className={`w-16 h-16 mx-auto ${feature.bgColor} rounded-full flex items-center justify-center shadow-lg shadow-black/10 transform transition-all duration-500 group-hover:rotate-6 group-hover:scale-110`}
                  >
                    <Image
                      src={feature.icon}
                      alt={feature.title}
                
                    />
                  </div>
                </div>

                {/* Content */}
                <div className="relative text-center flex flex-col flex-grow">
                  <h3 className="text-xl md:text-2xl font-bold text-gray-800 mb-3 transition-colors duration-300 group-hover:text-gray-900">
                    {feature.title}
                  </h3>
                  <p className="text-gray-600 text-sm md:text-base leading-relaxed transition-colors duration-300 group-hover:text-gray-700 flex-grow flex items-center justify-center">
                    {feature.description}
                  </p>
                </div>

                {/* Subtle border glow on hover */}
                <div className="absolute inset-0 rounded-3xl border-2 border-transparent bg-gradient-to-br from-white/20 to-transparent bg-clip-border opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
