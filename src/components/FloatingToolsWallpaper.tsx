import React, { useMemo } from 'react';
import {
  Wrench,
  Hammer,
  Scissors,
  Ruler,
  Paintbrush,
  HardHat,
  Cog,
  Truck,
  Sparkles,
  Package,
  Compass,
  PenTool
} from 'lucide-react';

const toolIcons = [
  Wrench,
  Hammer,
  Scissors,
  Ruler,
  Paintbrush,
  HardHat,
  Cog,
  Truck,
  Sparkles,
  Package,
  Compass,
  PenTool
];

export default function FloatingToolsWallpaper() {
  const floatingTools = useMemo(() => {
    const items = [];
    const count = 32;

    for (let i = 0; i < count; i++) {
      const Icon = toolIcons[i % toolIcons.length];
      const left = ((i * 13 + 7) % 94) + '%';
      const top = ((i * 19 + 5) % 92) + '%';
      const size = 28 + ((i * 7) % 26); // 28px to 54px
      const rotate = ((i * 47) % 360) - 180;
      const duration = 7 + ((i * 3) % 9);
      const delay = -((i * 2.3) % 8);
      const opacity = 0.1 + ((i * 3) % 10) * 0.015;

      items.push({
        id: i,
        Icon,
        left,
        top,
        size,
        rotate,
        duration,
        delay,
        opacity
      });
    }
    return items;
  }, []);

  return (
    <div
      className="absolute inset-0 pointer-events-none overflow-hidden z-0 select-none"
      aria-hidden="true"
    >
      {/* Soft blurred ambient backdrop */}
      <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-blue-200/45 blur-3xl" />
      <div className="absolute top-1/3 -right-24 w-96 h-96 rounded-full bg-amber-200/40 blur-3xl" />
      <div className="absolute -bottom-24 left-1/4 w-96 h-96 rounded-full bg-emerald-200/35 blur-3xl" />

      {/* Blurred floating tools layer */}
      <div className="absolute inset-0 blur-[5px] scale-105">
        {floatingTools.map((tool) => {
          const Icon = tool.Icon;
          return (
            <div
              key={tool.id}
              className="absolute transition-transform"
              style={{
                left: tool.left,
                top: tool.top,
                opacity: tool.opacity,
                transform: `rotate(${tool.rotate}deg)`,
                animation: `floatTool ${tool.duration}s ease-in-out infinite`,
                animationDelay: `${tool.delay}s`
              }}
            >
              <Icon
                size={tool.size}
                strokeWidth={1.8}
                className="text-[#242526]"
              />
            </div>
          );
        })}
      </div>

      {/* Subtle frosted veil over blurred wallpaper */}
      <div className="absolute inset-0 bg-white/35 backdrop-blur-xs" />
    </div>
  );
}
