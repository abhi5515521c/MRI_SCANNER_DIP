import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import { BsCheckCircleFill } from 'react-icons/bs';
import { cn } from '@/lib/utils';

export const SaveToggle = ({
  size = 'md',
  idleText = 'Download Report',
  savedText = 'Downloaded',
  loadingDuration = 1000,
  successDuration = 800,
  onStatusChange,
  onClick
}) => {
  const [status, setStatus] = useState('idle');

  const SIZE_CONFIG = {
    sm: { height: 52, circleWidth: 52, idleWidth: 160, text: 'text-[16px]', icon: 'text-2xl', spinner: 'w-7 h-7' },
    md: { height: 56, circleWidth: 56, idleWidth: 200, text: 'text-[18px]', icon: 'text-3xl', spinner: 'w-8 h-8' },
    lg: { height: 68, circleWidth: 68, idleWidth: 240, text: 'text-[20px]', icon: 'text-[28px]', spinner: 'w-9 h-9' },
  };

  const cfg = SIZE_CONFIG[size];

  useEffect(() => {
    onStatusChange?.(status);
  }, [status, onStatusChange]);

  const handleClick = () => {
    if (status === 'idle') {
      setStatus('loading');
      if (onClick) onClick();
      
      setTimeout(() => {
        setStatus('success');
        setTimeout(() => {
          setStatus('saved');
        }, successDuration);
      }, loadingDuration);
    } else if (status === 'saved') {
      setStatus('idle');
    }
  };

  const isCircle = status === 'loading' || status === 'success';

  return (
    <MotionConfig transition={{ type: 'spring', stiffness: 400, damping: 30 }}>
      <motion.button
        onClick={handleClick}
        animate={{
          width: isCircle ? cfg.circleWidth : cfg.idleWidth,
          height: cfg.height,
          backgroundColor: isCircle ? '#18181b' : status === 'saved' ? '#f4f4f5' : '#3a342f',
        }}
        className={cn(
          'relative flex cursor-pointer items-center justify-center rounded-full select-none focus:outline-none active:scale-[0.97]',
        )}
      >
        <AnimatePresence mode="popLayout">
          {status === 'idle' && (
            <motion.span
              key="idle"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className={`font-bold tracking-tight ${cfg.text} text-white`}
            >
              {idleText}
            </motion.span>
          )}

          {status === 'loading' && (
            <motion.div
              key="loading"
              className="absolute inset-0 flex items-center justify-center"
            >
              <motion.svg
                viewBox="0 0 26 26"
                className={cfg.spinner}
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 0.7, ease: 'linear' }}
              >
                <circle cx="13" cy="13" r="10" stroke="#3f3f46" strokeWidth="3" fill="none" />
                <path d="M13 3 A10 10 0 0 1 23 13" stroke="white" strokeWidth="3" strokeLinecap="round" fill="none" />
              </motion.svg>
            </motion.div>
          )}

          {(status === 'success' || status === 'saved') && (
            <motion.div
              key="check"
              className="flex items-center gap-2"
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <BsCheckCircleFill className={`${cfg.icon} ${status === 'success' ? 'text-white' : 'text-green-600'}`} />
              {status === 'saved' && (
                <span className={`font-bold ${cfg.text} text-zinc-900`}>{savedText}</span>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.button>
    </MotionConfig>
  );
};
