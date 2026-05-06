import React, { useState, useEffect } from "react";
import { motion, LayoutGroup } from "framer-motion";

export const ContinuousTabs = ({
    tabs,
    activeId,
    onChange,
}) => {
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        requestAnimationFrame(() => setIsMounted(true));
    }, []);

    const handleChange = (id) => {
        onChange?.(id);
    };

    if (!isMounted) return null;

    return (
        <LayoutGroup>
            <nav
                className="
                  relative flex flex-col items-start gap-1 p-2
                  rounded-[24px]
                  border border-[#E5E5E9]
                  bg-white/50 backdrop-blur-md
                  shadow-sm
                  transition-all duration-300
                "
            >
                {tabs.map((tab) => {
                    const isActive = activeId === tab.id;

                    return (
                        <button
                            key={tab.id}
                            onClick={() => handleChange(tab.id)}
                            className="relative w-full text-left px-6 py-3 rounded-xl outline-none group"
                        >
                            {/* Active pill */}
                            {isActive && (
                                <motion.div
                                    layoutId="active-pill"
                                    transition={{
                                        type: "spring",
                                        stiffness: 380,
                                        damping: 30,
                                        mass: 0.9,
                                    }}
                                    className="
                                      absolute inset-0 rounded-xl
                                      bg-[#252528]
                                      shadow-md
                                    "
                                />
                            )}

                            {/* Text content */}
                            <div className="relative z-10 flex flex-col">
                                <motion.span
                                    layout="position"
                                    className={`text-[11px] font-bold tracking-widest uppercase transition-colors duration-200
                                        ${isActive ? "text-white" : "text-[#343437] opacity-60 group-hover:opacity-100"}
                                    `}
                                >
                                    {tab.label}
                                </motion.span>
                                <motion.span
                                    layout="position"
                                    className={`text-[9px] uppercase transition-colors duration-200
                                        ${isActive ? "text-white/60" : "text-[#343437] opacity-40"}
                                    `}
                                >
                                    {tab.desc}
                                </motion.span>
                            </div>
                        </button>
                    );
                })}
            </nav>
        </LayoutGroup>
    );
};
