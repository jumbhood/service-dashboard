'use client';

import { useState, useEffect } from 'react';

type GridConfig = {
  cols: 1 | 2 | 3 | 4;
  limit: 4 | 6 | 9 | 12;
  gridClass: string;
};

function getConfig(width: number): GridConfig {
  if (width >= 1024) return { cols: 4, limit: 12, gridClass: 'grid-cols-4' };
  if (width >= 768)  return { cols: 3, limit: 9,  gridClass: 'grid-cols-3' };
  if (width >= 500)  return { cols: 2, limit: 6,  gridClass: 'grid-cols-2' };
  return                     { cols: 1, limit: 4,  gridClass: 'grid-cols-1' };
}

const DEFAULT: GridConfig = { cols: 4, limit: 12, gridClass: 'grid-cols-4' };

export function useResponsiveGrid(): GridConfig {
  const [config, setConfig] = useState<GridConfig>(DEFAULT);

  useEffect(() => {
    function update() {
      setConfig(getConfig(window.innerWidth));
    }
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  return config;
}
