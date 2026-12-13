import React from 'react';
import {
  AlertTriangle,
  Bandage,
  Bell,
  BookOpen,
  Brain,
  Castle,
  Coins,
  Compass,
  Crown,
  Droplet,
  Eye,
  Feather,
  Flame,
  FlaskConical,
  Ghost,
  Hammer,
  HeartCrack,
  Hourglass,
  Key,
  Leaf,
  Moon,
  PawPrint,
  ScrollText,
  Shield,
  Skull,
  Sparkles,
  Sun,
  Swords,
  Wheat,
  Zap,
} from 'lucide-react';

/** Arco e flecha (armas à distância). O lucide-react instalado não traz um arco. */
const Bow: React.FC<{ size: number; color?: string; className?: string; strokeWidth: number }> = ({
  size,
  color = 'currentColor',
  className,
  strokeWidth,
}) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M8 3c6 3 6 15 0 18" />
    <path d="M8 3v18" />
    <path d="M3 12h18" />
    <path d="M18 9l3 3-3 3" />
    <path d="M3 10l2 2-2 2" />
  </svg>
);

interface CardIconProps {
  name: string;
  size?: number;
  color?: string;
  className?: string;
  strokeWidth?: number;
}

export const CardIcon: React.FC<CardIconProps> = ({
  name,
  size = 16,
  color,
  className,
  strokeWidth = 2,
}) => {
  const props = { size, color, className, strokeWidth };
  switch (name.toLowerCase()) {
    case 'flask':
      return <FlaskConical {...props} />;
    case 'shield':
      return <Shield {...props} />;
    case 'flame':
      return <Flame {...props} />;
    case 'book':
      return <BookOpen {...props} />;
    case 'skull':
      return <Skull {...props} />;
    case 'eye':
      return <Eye {...props} />;
    case 'compass':
      return <Compass {...props} />;
    case 'scroll':
      return <ScrollText {...props} />;
    case 'sparkles':
      return <Sparkles {...props} />;
    case 'heart':
      return <HeartCrack {...props} />;
    case 'swords':
      return <Swords {...props} />;
    case 'castle':
      return <Castle {...props} />;
    case 'feather':
      return <Feather {...props} />;
    case 'bow':
      return <Bow {...props} />;
    case 'coins':
      return <Coins {...props} />;
    case 'alert':
      return <AlertTriangle {...props} />;
    case 'bell':
      return <Bell {...props} />;
    case 'key':
      return <Key {...props} />;
    case 'moon':
      return <Moon {...props} />;
    case 'sun':
      return <Sun {...props} />;
    case 'paw':
      return <PawPrint {...props} />;
    case 'leaf':
      return <Leaf {...props} />;
    case 'bandage':
      return <Bandage {...props} />;
    case 'brain':
      return <Brain {...props} />;
    case 'droplet':
      return <Droplet {...props} />;
    case 'hourglass':
      return <Hourglass {...props} />;
    case 'zap':
      return <Zap {...props} />;
    case 'ghost':
      return <Ghost {...props} />;
    case 'hammer':
      return <Hammer {...props} />;
    case 'wheat':
      return <Wheat {...props} />;
    case 'crown':
      return <Crown {...props} />;
    default:
      return <Sparkles {...props} />;
  }
};
