"use client";

import { useRef } from "react";
import type { Swiper as SwiperInstance } from "swiper";
import { A11y } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import { CulinaryFrame, VenueCard, type CulinaryProps } from "@/components/stay/CulinaryParts";

/**
 * "Embark on a culinary journey": a Swiper slider of the hotel's venues
 * (Outlets under "The Jeddah EDITION" term in Drupal).
 *
 * Swiper only runs in the browser, so on the page this must be wrapped in
 * <Suspense fallback={<CulinaryFallback … />}> (like the Trips slider).
 */
export default function Culinary({ venues, labels, ...frame }: CulinaryProps) {
  const swiper = useRef<SwiperInstance | null>(null);

  // Loops forever. Swiper needs more slides than fit on screen to loop
  // smoothly (about 4 are visible on large screens), so a short list is repeated.
  const slides = venues.length > 0 && venues.length < 8 ? [...venues, ...venues] : venues;

  return (
    <CulinaryFrame
      labels={labels}
      {...frame}
      onPrevious={() => swiper.current?.slidePrev()}
      onNext={() => swiper.current?.slideNext()}
    >
      <Swiper
        modules={[A11y]}
        onSwiper={(instance) => {
          swiper.current = instance;
        }}
        loop
        speed={650}
        grabCursor
        spaceBetween={24}
        slidesPerView={1.2}
        breakpoints={{
          640: { slidesPerView: 2.2 },
          1024: { slidesPerView: 3.2 },
          1280: { slidesPerView: "auto" },
        }}
        className="w-full"
      >
        {slides.map((venue, index) => (
          <SwiperSlide key={`${venue.name}-${index}`} className="!h-auto xl:!w-[341px]">
            <VenueCard venue={venue} reserve={labels.reserve} />
          </SwiperSlide>
        ))}
      </Swiper>
    </CulinaryFrame>
  );
}
