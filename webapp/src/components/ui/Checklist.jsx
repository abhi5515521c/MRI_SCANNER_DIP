import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronUp, ChevronRight, Check } from 'lucide-react';

export const OnboardingChecklist = ({
  steps,
  title = "System Diagnostics"
}) => {
  const [isExpanded, setIsExpanded] = useState(true);

  const completedCount = steps.filter(s => s.isCompleted).length;
  const totalSteps = steps.length;
  const springConfig = { type: "spring", stiffness: 300, damping: 30 };

  return (
    <div className="w-full flex flex-col items-center justify-center p-4">
      <motion.div
        layout
        transition={springConfig}
        className="w-full max-w-[400px] bg-[#F5F5F7] border border-[#E5E5E5] rounded-xl shadow-lg overflow-hidden"
      >
        <div
          onClick={() => setIsExpanded(!isExpanded)}
          className="p-4 flex items-center justify-between cursor-pointer select-none"
        >
          <div className="flex items-center gap-3">
            <motion.div
              animate={{ rotate: isExpanded ? 0 : 180 }}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#A1A1A1]"
            >
              <ChevronUp size={22} />
            </motion.div>
            <span className="font-bold text-[#1A1A1A] text-[15px]">
              {title}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex gap-[3px]">
              {Array.from({ length: 14 }).map((_, i) => (
                <div
                  key={i}
                  className={`h-4 w-[3.5px] rounded-full transition-colors duration-500 ${
                    i < (completedCount / totalSteps) * 14
                      ? 'bg-[#22C55E]'
                      : 'bg-[#E5E5E7]'
                  }`}
                />
              ))}
            </div>
            <span className="text-[13px] font-bold text-[#71717A]">
              {completedCount}/{totalSteps}
            </span>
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
              <div className="p-2 space-y-1">
                {steps.map((step) => (
                  <div
                    key={step.id}
                    className="group flex items-center justify-between p-3 px-4 hover:bg-[#F9F9F9] rounded-xl cursor-pointer transition-all"
                  >
                    <div className="flex items-center gap-3">
                      {step.isCompleted ? (
                        <div className="w-6 h-5 rounded-full bg-[#00B613] flex items-center justify-center">
                          <Check size={12} strokeWidth={4} className="text-white" />
                        </div>
                      ) : (
                        <div className={`w-6 h-5 rounded-full border-2 flex items-center justify-center text-[12px] font-bold ${
                          step.isActive 
                            ? 'bg-[#292929] border-[#292929] text-white' 
                            : 'border-[#E5E5E7] text-[#A1A1A1]'
                        }`}>
                          {step.id}
                        </div>
                      )}
                      <span className={`text-[14px] font-medium transition-colors ${
                        step.isCompleted ? 'text-[#A1A1A1]' : 'text-[#1A1A1A]'
                      }`}>
                        {step.title}
                      </span>
                    </div>
                    {!step.isCompleted && (
                      <ChevronRight size={16} className="text-[#D1D1D6]" />
                    )}
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};
