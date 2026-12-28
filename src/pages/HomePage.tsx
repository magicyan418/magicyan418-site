import { StudioHeroScene } from '../components/StudioHeroScene';
import type { RouteKey } from '../types';

interface HomePageProps {
  motionPaused: boolean;
  warmDusk: boolean;
  entered: boolean;
  onToggleWarmDusk: () => void;
  onNavigate: (route: RouteKey) => void;
  onNotify: (msg: string) => void;
}

export function HomePage({
  motionPaused,
  warmDusk,
  entered,
  onToggleWarmDusk,
  onNavigate,
  onNotify,
}: HomePageProps) {
  return (
    <StudioHeroScene
      motionPaused={motionPaused}
      warmDusk={warmDusk}
      entered={entered}
      onToggleWarmDusk={onToggleWarmDusk}
      onNavigate={onNavigate}
      onNotify={onNotify}
    />
  );
}
