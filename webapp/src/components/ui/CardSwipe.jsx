import React, { useState, useEffect } from 'react';
import { motion, useMotionValue, useTransform, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

const ITEM_WIDTH = 320;
const GAP = 16;
const CONTAINER_WIDTH = ITEM_WIDTH + GAP;

export const CardSwipe = ({ items }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const x = useMotionValue(0);

  const handleDragEnd = (_, info) => {
    const offset = info.offset.x;
    if (offset < -50) setCurrentIndex((prev) => Math.min(prev + 1, items.length - 1));
    else if (offset > 50) setCurrentIndex((prev) => Math.max(prev - 1, 0));
  };

  return (
    <div className="flex flex-col items-center justify-center py-12">
      <div className="relative overflow-hidden" style={{ width: ITEM_WIDTH, height: 450 }}>
        <motion.div
          className="flex"
          drag="x"
          dragConstraints={{ left: -((ITEM_WIDTH + GAP) * (items.length - 1)), right: 0 }}
          style={{ gap: GAP, x }}
          onDragEnd={handleDragEnd}
          animate={{ x: -(currentIndex * CONTAINER_WIDTH) }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        >
          {items.map((item, index) => (
            <motion.div
              key={item.id}
              className="flex shrink-0 flex-col items-start rounded-[40px] border-[1.6px] border-[#ECECEC] bg-white p-8 shadow-sm"
              style={{ width: ITEM_WIDTH, height: 420 }}
            >
              <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-[20px] bg-[#f8f8f8] shadow-inner text-4xl">
                {item.icon}
              </div>
              <h2 className="mb-2 text-2xl font-bold text-[#010101]">{item.title}</h2>
              <p className="mb-8 text-lg text-[#77767B] leading-relaxed">{item.description}</p>
              <button className="rounded-full bg-[#262626] px-8 py-3 text-sm text-white font-bold hover:scale-105 transition-transform">
                Details
              </button>
            </motion.div>
          ))}
        </motion.div>
      </div>
      <div className="mt-6 flex gap-3">
        {items.map((_, i) => (
          <div
            key={i}
            className={cn(
              'h-2 w-2 cursor-pointer rounded-full transition-all',
              currentIndex === i ? 'bg-[#262626] w-6' : 'bg-zinc-200'
            )}
            onClick={() => setCurrentIndex(i)}
          />
        ))}
      </div>
    </div>
  );
};
