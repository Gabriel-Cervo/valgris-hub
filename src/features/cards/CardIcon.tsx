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
