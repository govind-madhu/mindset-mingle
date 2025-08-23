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
    <div className="min-h-screen py-16 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="text-center mb-16">
          <div className="inline-block">
            <h2 className="text-4xl md:text-5xl font-bold text-[#13294B] mb-6 leading-tight">
              How It Works
            </h2>
            <div className="h-1 w-20 bg-teal-400 mx-auto rounded-full mb-6"></div>
          </div>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto leading-relaxed">
            Handpicked experiences that showcase the best of what our city has
            to offer.
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
          {features.map((feature, index) => (
            <div key={index} className="group relative flex">
              {/* Card */}
              <div className="relative bg-white backdrop-blur-sm bg-opacity-90 rounded-3xl p-8 border border-gray-100 shadow-xl shadow-black/5 transition-all duration-700 ease-out hover:shadow-2xl hover:shadow-black/10 hover:-translate-y-2 hover:scale-105 flex flex-col w-full min-h-[380px]">
                {/* Icon Container */}
                <div className="relative mb-6 flex-shrink-0">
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
                  <h3 className="text-xl md:text-2xl font-bold text-gray-800 mb-4 transition-colors duration-300 group-hover:text-gray-900">
                    {feature.title}
                  </h3>
                  <p className="text-gray-600 text-base leading-relaxed transition-colors duration-300 group-hover:text-gray-700 flex-grow flex items-center justify-center">
                    {feature.description}
                  </p>
                </div>

                {/* Subtle border glow on hover */}
                <div className="absolute inset-0 rounded-3xl border-2 border-transparent bg-gradient-to-br from-white/20 to-transparent bg-clip-border opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom decorative elements */}
        <div className="flex justify-center mt-16">
          <div className="flex space-x-2">
            {[...Array(3)].map((_, i) => (
              <div
                key={i}
                className="w-2 h-2 rounded-full bg-teal-400 opacity-60 animate-pulse"
                style={{ animationDelay: `${i * 0.2}s` }}
              ></div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
