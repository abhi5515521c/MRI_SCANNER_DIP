import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronUp, Globe, MousePointer2, Flame, MapPin, Tag, Users, DollarSign, Flag, Link as LinkIcon, Brain } from 'lucide-react';
import { RiClaudeFill } from 'react-icons/ri';
import { RxArrowTopRight } from 'react-icons/rx';

export const ProfileCard = ({
  name,
  website,
  visits,
  heatScore,
  location,
  categories,
  employees,
  arr,
  founders,
  extraFounders = 5,
}) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const springConfig = { type: 'spring', stiffness: 300, damping: 30 };

  return (
    <div className="flex w-full items-center justify-center p-4">
      <motion.div
        layout
        transition={springConfig}
        className="w-full max-w-[400px] overflow-hidden rounded-xl border border-[#E5E5E5] bg-[#F5F5F7] shadow-lg"
      >
        <div
          className="flex cursor-pointer items-center justify-between bg-[#F5F5F7] p-3.5"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-blue-600 text-white shadow-inner">
              <Brain size={24} />
            </div>
            <span className="truncate text-[15px] font-semibold text-[#1A1A1A]">
              {name}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-16">
              <svg viewBox="0 0 80 20" fill="none" className="h-auto w-full">
                <path
                  d="M2 18C15 15 25 5 45 8C65 11 70 2 78 2"
                  stroke="#22C55E"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <motion.div
              animate={{ rotate: isExpanded ? 0 : 180 }}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#A9A9AB]/40 bg-[#F5F5F7] text-[#A9A9AB]"
            >
              <ChevronUp size={22} />
            </motion.div>
          </div>
        </div>

        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={springConfig}
              className="border-t-[1.4px] border-[#E9E8EF] bg-white"
            >
              <div className="space-y-4 p-5">
                <DataRow icon={<Globe size={16} />} label="Voxel Map">
                  <div className="flex items-center gap-1.5 truncate rounded-full border-[1.5px] border-[#e3e2e8] px-2 py-1 text-[11px] font-medium text-[#666]">
                    <LinkIcon size={12} className="shrink-0" />
                    <span className="truncate">{website}</span>
                  </div>
                </DataRow>

                <DataRow icon={<MousePointer2 size={16} />} label="Lesion Area">
                  <span className="text-[14px] font-semibold text-[#464646]">
                    {visits}
                  </span>
                </DataRow>

                <DataRow icon={<Flame size={16} />} label="Confidence">
                  <div className="flex items-center gap-1 rounded-full border border-[#D1F0DB] bg-[#EBF9EC] px-2 py-0.5 text-[12px] font-bold text-[#107F3E]">
                    {heatScore} <RxArrowTopRight size={14} />
                  </div>
                </DataRow>

                <DataRow icon={<MapPin size={16} />} label="Anatomical Site">
                  <span className="truncate text-right text-[14px] font-semibold text-[#464646]">
                    {location}
                  </span>
                </DataRow>

                <DataRow icon={<Tag size={16} />} label="DIP Indicators">
                  <div className="flex flex-wrap justify-end gap-2">
                    {categories.map((cat) => (
                      <span
                        key={cat}
                        className="rounded-full border border-[#E1D8F5] bg-[#F6EFFF] px-2.5 py-0.5 text-[11px] font-bold text-[#7C3AED]"
                      >
                        {cat}
                      </span>
                    ))}
                  </div>
                </DataRow>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};

const DataRow = ({ icon, label, children }) => (
  <div className="flex items-center justify-between gap-4 py-0.5">
    <div className="flex shrink-0 items-center gap-3 text-[#A1A1A1]">
      {icon}
      <span className="text-[13px] font-medium text-[#71717A]">
        {label}
      </span>
    </div>
    <div className="flex min-w-0 flex-1 justify-end">{children}</div>
  </div>
);
