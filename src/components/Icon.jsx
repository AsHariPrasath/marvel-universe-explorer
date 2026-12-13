import {
  User, Film, Tv, ListVideo, Orbit, Gem, Cpu, Zap, Sparkles, Dna, MapPin, Building2, Users, Swords, Lightbulb,
  MessageCircleQuestion, House, Search, Bot, GraduationCap, ShieldAlert, BookOpen, Clapperboard, Network, GitBranch,
  Bookmark, Settings, Gauge, Wrench, Circle,
} from 'lucide-react';

const MAP = {
  User, Film, Tv, ListVideo, Orbit, Gem, Cpu, Zap, Sparkles, Dna, MapPin, Building2, Users, Swords, Lightbulb,
  MessageCircleQuestion, Home: House, Search, Bot, GraduationCap, ShieldAlert, BookOpen, Clapperboard, Network,
  GitBranch, Bookmark, Settings, Gauge, Wrench,
};

export default function Icon({ name, ...props }) {
  const C = MAP[name] ?? Circle;
  return <C aria-hidden="true" {...props} />;
}

export const ICON_NAMES = Object.keys(MAP);
