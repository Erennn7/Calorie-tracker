import React, { useEffect, useState, useRef } from 'react';
import { Text } from 'react-native';

const AnimatedNumber = ({ value = 0, duration = 600, style }) => {
  const [displayNum, setDisplayNum] = useState(Math.round(value));
  const prevValueRef = useRef(Math.round(value));
  const frameRef = useRef(null);

  useEffect(() => {
    const start = prevValueRef.current;
    const end = Math.round(value);
    prevValueRef.current = end;

    if (start === end) return;

    const startTime = Date.now();

    const update = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
      const current = Math.round(start + (end - start) * eased);
      setDisplayNum(current);
      if (progress < 1) {
        frameRef.current = requestAnimationFrame(update);
      }
    };

    frameRef.current = requestAnimationFrame(update);
    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, [value, duration]);

  return <Text style={style}>{displayNum}</Text>;
};

export default AnimatedNumber;
