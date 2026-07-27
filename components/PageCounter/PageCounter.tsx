"use client";

import { useState, useRef, useEffect } from "react";

interface Props {
  isRunning: boolean;
  setIsRunning: (isRunning: boolean) => void;
}

export const PageCounter = ({ isRunning, setIsRunning }: Props) => {
  const [count, setCount] = useState(0);
  const timerRef = useRef<NodeJS.Timeout>(null);

  useEffect(() => {
    if (isRunning && count < 100) {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }

      const interval = Math.floor(Math.random() * 200) + 200; // Between 200ms and 400ms

      timerRef.current = setTimeout(() => {
        const increment = Math.floor(Math.random() * 10) + 1;
        const newCount = count + increment;

        if (newCount >= 100) {
          setCount(0);
          setIsRunning(false);
        } else {
          setCount(newCount);
        }
      }, interval);
    }

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isRunning, count, setIsRunning]);

  return 100 + count;
};

export default PageCounter;
