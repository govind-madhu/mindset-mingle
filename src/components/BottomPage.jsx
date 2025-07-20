import { motion } from "framer-motion";
import {
  Users,
  Star,
  CalendarCheck,
  Smile,
  ShieldCheck,
  CheckCircle,
  Globe2,
} from "lucide-react";

export default function CommunityStats() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-4 md:py-8 md:px-8 text-center">
      {/* Stats Row */}
      <motion.div
        className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-6 text-center text-gray-700 mb-16"
        initial={{ opacity: 0, y: 50 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
      >
        {[ 
          { count: "50K+", icon: <Users className="w-5 h-5 text-primary" />, label: "Happy Travelers" },
          { count: "4.9", icon: <Star className="w-5 h-5 text-yellow-500" />, label: "Average Rating" },
          { count: "125K+", icon: <CalendarCheck className="w-5 h-5 text-green-500" />, label: "Experiences Booked" },
          { count: "98%", icon: <Smile className="w-5 h-5 text-rose-500" />, label: "Satisfaction Rate" }
        ].map((item, idx) => (
          <motion.div
            key={idx}
            className="bg-white p-5 rounded-xl shadow-sm hover:shadow-md transition hover:scale-105 duration-300"
          >
            <h2 className="text-3xl md:text-4xl font-bold text-black">{item.count}</h2>
            <div className="flex items-center justify-center gap-2 mt-2 text-sm font-medium">
              {item.icon}
              <span>{item.label}</span>
            </div>
          </motion.div>
        ))}
      </motion.div>

      {/* Testimonial */}
      <motion.div
        className="bg-gray-100 p-6 md:p-10 rounded-2xl shadow-md max-w-3xl mx-auto mb-20"
        initial={{ opacity: 0, scale: 0.95 }}
        whileInView={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6 }}
      >
        <p className="text-lg md:text-xl font-medium mb-4">
          "The pottery class in Florence changed my perspective on art. Maria’s passion was
          infectious, and I left with not just a beautiful bowl, but a new appreciation for craftsmanship."
        </p>
        <div className="text-sm text-gray-600">
          <p className="font-semibold text-black">Sarah Chen</p>
          <p>San Francisco, USA</p>
          <p className="text-primary font-medium">Pottery Making in Florence</p>
        </div>
      </motion.div>

      {/* Safety Section */}
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
        className="mb-10"
      >
        <h3 className="text-2xl md:text-3xl font-bold mb-4">Your Safety, Our Priority</h3>
        <p className="max-w-xl mx-auto text-gray-600 text-sm md:text-base">
          We're committed to creating a safe, authentic, and meaningful experience platform for everyone.
        </p>
      </motion.div>

      <motion.div
        className="grid grid-cols-1 md:grid-cols-3 gap-6"
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
      >
        {[ 
          { icon: ShieldCheck, title: "Verified Hosts", desc: "All hosts are background-checked and verified for your safety" },
          { icon: CheckCircle, title: "Quality Guaranteed", desc: "Every experience meets our high standards for authenticity" },
          { icon: Globe2, title: "Global Community", desc: "Connect with travelers and locals from around the world" }
        ].map((item, idx) => (
          <div
            key={idx}
            className="text-center p-6 bg-white rounded-lg shadow-md hover:shadow-lg hover:scale-105 transition duration-300"
          >
            <item.icon className="mx-auto text-primary mb-4" size={40} />
            <h4 className="text-lg font-semibold mb-2">{item.title}</h4>
            <p className="text-sm text-gray-600">{item.desc}</p>
          </div>
        ))}
      </motion.div>
    </div>
  );
}
