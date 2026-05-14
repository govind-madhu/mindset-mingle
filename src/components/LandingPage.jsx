import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";

const images = [
  "/images/slide item-1.png",
  "/images/slide item-2.png",
  "/images/slide item-3.png",
  "/images/slide item-4.png",
  "/images/slide item-5.png",
  "/images/slide item-6.png",
  "/images/slide item-7.png"
];

const cardLabels = {
  0: "KAYAKING",
  1: "SURFING",
  2: "YOGA",
  3: "TREKKING",
  4: "YACHTING",
  5: "CLIMBING",
  6: "PARTY"
};

const headings = [
  { line1: "Discover local experiences ", line2: "worth remembering" },
  { line1: "Connect with Local Cultural", line2: "Experts" },
  { line1: "Experience Authentic Local", line2: "Adventures" },
  { line1: "Immerse Yourself in Local", line2: "Traditions" }
];

export default function DiscoverPage({ onSearch }) {
  const availableLocations = ["Varkala"];
  const [query, setQuery] = useState("Varkala");
  const [isLocationDropdownOpen, setIsLocationDropdownOpen] = useState(false);
  const [currentHeadingIndex, setCurrentHeadingIndex] = useState(0);
  const [fadeIn, setFadeIn] = useState(true);
  const [imagePositions, setImagePositions] = useState([0, 1, 2, 3, 4, 5, 6]);
  const [cardTransforms, setCardTransforms] = useState({});
  const [isMobile, setIsMobile] = useState(false);
  const animationFrameRef = useRef();
  const animationStartTime = useRef();
  const isAnimatingRef = useRef(false);
  const locationDropdownRef = useRef(null);

  // Responsive card positions
  const getCardPositions = () => {
    if (isMobile) {
      return [
        { left: 50, top: 40, width: 140, height: 190, zIndex: 10, scale: 1, rotateY: 0, opacity: 1, brightness: 1, shadow: '0 6px 10px rgba(0,0,0,0.3)' },
        { left: 25, top: 40, width: 80, height: 110, zIndex: 5, scale: 0.75, rotateY: 12, opacity: 0.8, brightness: 0.7, shadow: '0 3px 5px rgba(0,0,0,0.2)' },
        { left: 32, top: 40, width: 100, height: 135, zIndex: 6, scale: 0.8, rotateY: 8, opacity: 0.85, brightness: 0.75, shadow: '0 4px 6px rgba(0,0,0,0.25)' },
        { left: 41, top: 40, width: 120, height: 165, zIndex: 7, scale: 0.85, rotateY: 4, opacity: 0.9, brightness: 0.85, shadow: '0 5px 8px rgba(0,0,0,0.28)' },
        { left: 59, top: 40, width: 120, height: 165, zIndex: 7, scale: 0.85, rotateY: -4, opacity: 0.9, brightness: 0.85, shadow: '0 5px 8px rgba(0,0,0,0.28)' },
        { left: 68, top: 40, width: 100, height: 135, zIndex: 6, scale: 0.8, rotateY: -8, opacity: 0.85, brightness: 0.75, shadow: '0 4px 6px rgba(0,0,0,0.25)' },
        { left: 75, top: 40, width: 80, height: 110, zIndex: 5, scale: 0.75, rotateY: -12, opacity: 0.8, brightness: 0.7, shadow: '0 3px 5px rgba(0,0,0,0.2)' }
      ];
    } else {
      return [
        { left: 50, top: 40, width: 236, height: 330, zIndex: 10, scale: 1, rotateY: 0, opacity: 1, brightness: 1, shadow: '0 10px 15px rgba(0,0,0,0.3)' },
        { left: 23, top: 40, width: 131, height: 182, zIndex: 5, scale: 0.8, rotateY: 15, opacity: 0.85, brightness: 0.7, shadow: '0 5px 8px rgba(0,0,0,0.2)' },
        { left: 30, top: 40, width: 168, height: 235, zIndex: 6, scale: 0.85, rotateY: 10, opacity: 0.9, brightness: 0.8, shadow: '0 7px 10px rgba(0,0,0,0.25)' },
        { left: 38, top: 40, width: 204, height: 286, zIndex: 7, scale: 0.9, rotateY: 5, opacity: 0.95, brightness: 0.9, shadow: '0 8px 12px rgba(0,0,0,0.28)' },
        { left: 62, top: 40, width: 204, height: 286, zIndex: 7, scale: 0.9, rotateY: -5, opacity: 0.95, brightness: 0.9, shadow: '0 8px 12px rgba(0,0,0,0.28)' },
        { left: 70, top: 40, width: 168, height: 235, zIndex: 6, scale: 0.85, rotateY: -10, opacity: 0.9, brightness: 0.8, shadow: '0 7px 10px rgba(0,0,0,0.25)' },
        { left: 77, top: 40, width: 131, height: 182, zIndex: 5, scale: 0.8, rotateY: -15, opacity: 0.85, brightness: 0.7, shadow: '0 5px 8px rgba(0,0,0,0.2)' }
      ];
    }
  };

  // Check screen size
  useEffect(() => {
    const checkScreenSize = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  useEffect(() => {
    const cardPositions = getCardPositions();
    const initialTransforms = {};
    imagePositions.forEach((imgIdx, slotIndex) => {
      initialTransforms[imgIdx] = { ...cardPositions[slotIndex] };
    });
    setCardTransforms(initialTransforms);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMobile]);

  const easeInOutCubic = (t) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const interpolateValue = (start, end, progress) => {
    const smooth = easeInOutCubic(progress);
    return start + (end - start) * smooth;
  };

  const animateCards = (targetPositions) => {
    if (isAnimatingRef.current) return;
  
    const cardPositions = getCardPositions();
    const startTransforms = { ...cardTransforms };
    animationStartTime.current = performance.now();
    isAnimatingRef.current = true;
  
    const animate = (time) => {
      const elapsed = time - animationStartTime.current;
      const duration = 900;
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
        setImagePositions(targetPositions);
        isAnimatingRef.current = false;
      }
    };
  
    animationFrameRef.current = requestAnimationFrame(animate);
  };
  // add this effect below your useState declarations
useEffect(() => {
  const delayDebounce = setTimeout(() => {
    // Always update parent, even if query is empty
    handleSubmit(); 
  }, 400);

  return () => clearTimeout(delayDebounce);
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [query]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (locationDropdownRef.current && !locationDropdownRef.current.contains(event.target)) {
        setIsLocationDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);



  useEffect(() => {
    const rotateImages = () => {
      if (isAnimatingRef.current) return;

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
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imagePositions, cardTransforms, isMobile]);

const handleSubmit = (e) => {
  if (e && e.preventDefault) e.preventDefault();  // only call if it's an event
  if (onSearch) {
    onSearch(query.trim());
  }
};


  return (
    <div className="bg-gray-900 relative pt-6 md:pt-10">
      {/* Background */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: `url('/images/home_bg.png')`
        }}
      >
      </div>

      <div className="relative z-10 flex flex-col items-center justify-center px-4 pt-12 md:pt-15">
        {/* Heading */}
        <div className="text-center mb-2 md:mb-6">
          <div
            className={`transition-opacity duration-700 ${
              fadeIn ? "opacity-100" : "opacity-0"
            }`}
          >
            <h1
              className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-white mb-1 md:mb-2 leading-tight"
              style={{
                fontFamily: 'Poppins, sans-serif',
                fontWeight: 700,
                // lineHeight: '1',
                letterSpacing: '0%',
                textAlign: 'center',  
              }}
            >
              {headings[currentHeadingIndex].line1}
            </h1>
            <h1
              className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-white mb-2 md:mb-4 leading-tight"
              style={{
                fontFamily: 'Poppins, sans-serif',
                fontWeight: 700,
                // lineHeight: '1',
                letterSpacing: '0%',
                textAlign: 'center',
              }}
            >
              {headings[currentHeadingIndex].line2}
            </h1>
          </div>
          {/* Mobile subtitle: 2 lines, big + small */}
          <div className="flex flex-col items-center gap-0.5 md:hidden px-6">
            <p className="text-sm text-white text-center leading-snug">
              Book authentic local experiences hosted by real people.
            </p>
            <p className="text-xs text-white/80 text-center leading-snug">
              Clear details, simple booking, and no surprises.
            </p>
          </div>
          {/* Desktop subtitle: original layout */}
          <p style={{ fontWeight: 500 }} className="hidden md:block text-xs sm:text-sm md:text-base text-white max-w-4xl mx-auto px-10 md:px-0">
            <span className="">
            Book authentic local experiences, events, and cultural activities hosted by real people. <br />
            </span>
            <span className="">
            Clear details, simple booking, and memorable moments without confusion.
            </span>
          </p>
        </div>

        {/* Carousel */}
        <div 
          className="relative w-full max-w-6xl mt-4 md:mt-[26px]" 
          data-nosnippet
          style={{ 
            perspective: "1000px",
            height: isMobile ? "12rem" : "22rem"
          }}
        >
          {imagePositions.map((imageIndex, slotIndex) => {
            const transform =
              cardTransforms[imageIndex] || getCardPositions()[slotIndex];
            const maxZ = Math.max(...Object.values(cardTransforms).map(t => t?.zIndex ?? 0));
            const showLabel = transform.zIndex === maxZ;
            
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
                  className="w-full h-full bg-gray-800/80 rounded-xl md:rounded-2xl overflow-hidden relative"
                  style={{ boxShadow: transform.shadow }}
                >
                  <Image
                    src={images[imageIndex]}
                    alt="Experience"
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 400px"
                    priority={imageIndex === 0}
                  />
                  {showLabel && (
                    <div
                      className="absolute bottom-1 md:bottom-2 left-1 md:left-2 text-left transition-opacity duration-300 rounded-md"
                      style={{
                        fontFamily: 'Open Sans, sans-serif',
                        fontWeight: 400,
                        fontSize: isMobile ? '12px' : '16px',
                        lineHeight: '100%',
                        letterSpacing: 0,
                        color: 'white',
                        padding: isMobile ? '4px 8px' : '6px 16px',
                        maxWidth: '90%',
                        opacity: showLabel ? 1 : 0
                      }}
                    >
                      {cardLabels[imageIndex]}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

<div className="flex justify-center w-full px-4 mb-10  md:mb-16 mt-3 md:mt-2 relative z-50">  
 <div ref={locationDropdownRef} className="relative w-full max-w-xl">
 <div className="flex items-center w-full border border-white rounded-full shadow-lg bg-transparent p-1 md:p-1.5">
        
        {/* Map Icon */}
        <span className="pl-2 md:pl-3 pr-2 text-white flex items-center flex-shrink-0">
          <Image
            src="/images/bx_map.png"
            alt="Map Icon"
            width={20}
            height={20}
            className="h-4 w-4 md:h-5 md:w-5 object-contain"
          />
        </span> 

        {/* Location Selector (select-only, no free-text) */}
        <div
          className="flex-1 min-w-0 flex items-center justify-between cursor-pointer"
          onClick={() => setIsLocationDropdownOpen((prev) => !prev)}
        >
          <span className="flex-1 text-white text-sm md:text-base px-2 md:px-3 py-1.5 md:py-2 select-none truncate">
            {query || <span className="text-white/70">Select location</span>}
          </span>
          <span className="text-white/90 pr-1" aria-label="Toggle location dropdown">
            <svg className={`w-4 h-4 ml-2 transition-transform ${isLocationDropdownOpen ? "rotate-180" : ""}`} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.51a.75.75 0 01-1.08 0l-4.25-4.51a.75.75 0 01.02-1.06z" clipRule="evenodd" />
            </svg>
          </span>
        </div>



        {/* (Optional) keep button for UX but no need to click */}
        <button
          type="button"
          onClick={handleSubmit}
          className="flex items-center gap-2 bg-[#13294B] text-white font-medium px-4 md:px-5 py-2 rounded-full hover:bg-[#0f2140] transition"
        >
          <Image 
            src="/images/iconoir_search.png" 
            alt="Search Icon" 
            width={20}
            height={20}
            className="h-4 w-4 md:h-5 md:w-5" 
          />
          <span className="text-sm md:text-base">Search</span>
        </button>
      </div>

      {isLocationDropdownOpen && (
        <div className="absolute top-full left-0 mt-2 w-full rounded-2xl border border-white/30 bg-[#13294B]/95 backdrop-blur-md shadow-xl overflow-hidden z-50">
          {availableLocations.length > 0 ? (
            availableLocations.map((location) => (
              <button
                key={location}
                type="button"
                onClick={() => {
                  setQuery(location);
                  setIsLocationDropdownOpen(false);
                }}
                className="w-full text-left px-4 py-3 text-white text-sm md:text-base hover:bg-white/10 transition-colors"
              >
                {location}
              </button>
            ))
          ) : (
            <div className="w-full px-4 py-3 text-white/80 text-sm md:text-base">
              Currently not available
            </div>
          )}
        </div>
      )}
      </div>
</div>


      </div>
    </div>
  );
}
