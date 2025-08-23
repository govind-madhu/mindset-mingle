import React, { useState, useEffect, useRef } from "react";

const images = [
  "https://images.unsplash.com/photo-1539650116574-75c0c6d73f6e?w=400&h=300&fit=crop",
  "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=300&fit=crop",
  "https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=400&h=300&fit=crop",
  "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=400&h=300&fit=crop",
  "https://images.unsplash.com/photo-1506197603052-3cc9c3a201bd?w=400&h=300&fit=crop",
  "https://images.unsplash.com/photo-1501436513145-30f24e19fcc4?w=400&h=300&fit=crop",
  "https://images.unsplash.com/photo-1540979388789-6cee28a1cdc9?w=400&h=300&fit=crop"
];

const cardLabels = {
  0: "KAYAKING",
  1: "HIKING",
  2: "SNORKELING",
  3: "CAMPING",
  4: "SIGHTSEEING",
  5: "CYCLING",
  6: "PHOTOGRAPHY"
};

const headings = [
  { line1: "Discover Amazing Local", line2: "Tours & Activities" },
  { line1: "Connect with Local", line2: "Cultural Experts" },
  { line1: "Experience Authentic", line2: "Local Adventures" },
  { line1: "Immerse Yourself in", line2: "Local Traditions" }
];

export default function DiscoverPage() {
  const [currentHeadingIndex, setCurrentHeadingIndex] = useState(0);
  const [fadeIn, setFadeIn] = useState(true);
  const [imagePositions, setImagePositions] = useState([0, 1, 2, 3, 4, 5, 6]);
  const [cardTransforms, setCardTransforms] = useState({});
  const animationFrameRef = useRef();
  const animationStartTime = useRef();
  const isAnimatingRef = useRef(false);

  const cardPositions = [
    { left: 50, top: 40, width: 235, height: 330, zIndex: 10, scale: 1, rotateY: 0, opacity: 1, brightness: 1, shadow: '0 10px 15px rgba(0,0,0,0.3)' },
    { left: 21, top: 40, width: 131, height: 182, zIndex: 5, scale: 0.8, rotateY: 15, opacity: 0.85, brightness: 0.7, shadow: '0 5px 8px rgba(0,0,0,0.2)' },
    { left: 29, top: 40, width: 168, height: 235, zIndex: 6, scale: 0.85, rotateY: 10, opacity: 0.9, brightness: 0.8, shadow: '0 7px 10px rgba(0,0,0,0.25)' },
    { left: 39, top: 40, width: 204, height: 286, zIndex: 7, scale: 0.9, rotateY: 5, opacity: 0.95, brightness: 0.9, shadow: '0 8px 12px rgba(0,0,0,0.28)' },
    { left: 61, top: 40, width: 204, height: 286, zIndex: 7, scale: 0.9, rotateY: -5, opacity: 0.95, brightness: 0.9, shadow: '0 8px 12px rgba(0,0,0,0.28)' },
    { left: 71, top: 40, width: 168, height: 235, zIndex: 6, scale: 0.85, rotateY: -10, opacity: 0.9, brightness: 0.8, shadow: '0 7px 10px rgba(0,0,0,0.25)' },
    { left: 79, top: 40, width: 131, height: 182, zIndex: 5, scale: 0.8, rotateY: -15, opacity: 0.85, brightness: 0.7, shadow: '0 5px 8px rgba(0,0,0,0.2)' }
  ];

  useEffect(() => {
    const initialTransforms = {};
    imagePositions.forEach((imgIdx, slotIndex) => {
      initialTransforms[imgIdx] = { ...cardPositions[slotIndex] };
    });
    setCardTransforms(initialTransforms);
  }, []);

  const easeInOutCubic = (t) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const interpolateValue = (start, end, progress) => {
    const smooth = easeInOutCubic(progress);
    return start + (end - start) * smooth;
  };

  const animateCards = (targetPositions) => {
    if (isAnimatingRef.current) return;
  
    // snapshot current transforms
    const startTransforms = { ...cardTransforms };
    animationStartTime.current = performance.now();
    isAnimatingRef.current = true;
  
    const animate = (time) => {
      const elapsed = time - animationStartTime.current;
      const duration = 900; // 🔑 slower = smoother (try 1000–1500)
      const progress = Math.min(elapsed / duration, 1);
      const eased = easeInOutCubic(progress);
  
      const newTransforms = {};
  
      targetPositions.forEach((imgIdx, slotIndex) => {
        const startPos = startTransforms[imgIdx] || cardPositions[slotIndex];
        const endPos = cardPositions[slotIndex];
  
        newTransforms[imgIdx] = {
          left: interpolateValue(startPos.left, endPos.left, eased),
          top: interpolateValue(startPos.top, endPos.top, eased),
          width: interpolateValue(startPos.width, endPos.width, eased),
          height: interpolateValue(startPos.height, endPos.height, eased),
          scale: interpolateValue(startPos.scale, endPos.scale, eased),
          rotateY: interpolateValue(startPos.rotateY, endPos.rotateY, eased),
          opacity: interpolateValue(startPos.opacity, endPos.opacity, eased),
          brightness: interpolateValue(startPos.brightness, endPos.brightness, eased),
          zIndex: progress > 0.5 ? endPos.zIndex : startPos.zIndex,
          shadow: endPos.shadow
        };
      });
  
      setCardTransforms(newTransforms);
  
      if (progress < 1) {
        animationFrameRef.current = requestAnimationFrame(animate);
      } else {
        // only update positions when fully finished
        setImagePositions(targetPositions);
        isAnimatingRef.current = false;
      }
    };
  
    animationFrameRef.current = requestAnimationFrame(animate);
  };
  

  useEffect(() => {
    const rotateImages = () => {
      if (isAnimatingRef.current) return;

      // 🔑 keep your exact flow of rotation
      const newPositions = [...imagePositions];
      const movingImage = newPositions[6];
      newPositions[6] = newPositions[1];
      newPositions[1] = newPositions[2];
      newPositions[2] = newPositions[3];
      newPositions[3] = newPositions[0];
      newPositions[0] = newPositions[4];
      newPositions[4] = newPositions[5];
      newPositions[5] = movingImage;

      animateCards(newPositions);

      setFadeIn(false);
      setTimeout(() => {
        setCurrentHeadingIndex((prev) =>
          prev === headings.length - 1 ? 0 : prev + 1
        );
        setFadeIn(true);
      }, 500);
    };

    const interval = setInterval(rotateImages, 1000);
    return () => clearInterval(interval);
  }, [imagePositions, cardTransforms]);

  return (
    <div className="min-h-screen bg-gray-900 relative overflow-hidden pt-10">
      {/* Background */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: `url('https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1920&h=1080&fit=crop')`
        }}
      >
        <div className="absolute inset-0 bg-black bg-opacity-60"></div>
      </div>

      <div className="relative z-10 flex flex-col items-center justify-center px-4 pt-8">
        {/* Heading */}
        <div className="text-center mb-8">
          <div
            className={`transition-opacity duration-700 ${
              fadeIn ? "opacity-100" : "opacity-0"
            }`}
          >
            <h1 className="text-5xl md:text-4xl font-bold text-white mb-4 leading-tight">
              {headings[currentHeadingIndex].line1}
            </h1>
            <h1 className="text-5xl md:text-4xl font-bold text-white mb-6 leading-tight">
              {headings[currentHeadingIndex].line2}
            </h1>
          </div>
          <p className="text-gray-200 text-lg max-w-2xl mx-auto leading-relaxed">
            Explore hidden gems, cultural experiences, and unforgettable
            adventures in your city.
            <br />
            Book with local experts and create memories that last a lifetime.
          </p>
        </div>

        {/* Carousel */}
        <div className="relative w-full max-w-6xl h-96" style={{ perspective: "1000px" }}>
          {imagePositions.map((imageIndex, slotIndex) => {
            const transform =
              cardTransforms[imageIndex] || cardPositions[slotIndex];
            return (
              <div
                key={`${slotIndex}-${imageIndex}`}
                className="absolute"
                style={{
                  left: `${transform.left}%`,
                  top: `${transform.top}%`,
                  width: `${transform.width}px`,
                  height: `${transform.height}px`,
                  zIndex: transform.zIndex,
                  transform: `translate3d(-50%, -50%, 1px) scale(${transform.scale}) rotateY(${transform.rotateY}deg)`,
                  opacity: transform.opacity,
                  filter: `brightness(${transform.brightness})`,
                  transformStyle: "preserve-3d",
                  backfaceVisibility: "hidden",
                  willChange: "transform, opacity, filter"
                }}
              >
                <div
                  className="w-full h-full bg-gray-800/80 rounded-2xl overflow-hidden cursor-pointer relative"
                  style={{ boxShadow: transform.shadow }}
                >
                  <img
                    src={images[imageIndex]}
                    alt="Experience"
                    className="w-full h-full object-cover absolute inset-0"
                  />
                  <div className="absolute bottom-0 left-0 right-0 text-center bg-black/70 p-3">
                    <span className="text-white font-bold tracking-wider text-sm md:text-base">
                      {cardLabels[imageIndex]}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
