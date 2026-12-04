export interface FarmAlert {
  id: string;
  date: string;
  category: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  message: string;
}

export interface CelebrationEvent {
  id: string;
  name: string;
  themeKey: string;
  emoji: string;
  bannerTitle: string;
  bannerSubtitle: string;
  dateLabel: string;
}

const alert = (overrides: Partial<FarmAlert> & Pick<FarmAlert, 'id' | 'title'>): FarmAlert => ({
  date: '2030-06-01',
  category: 'weather',
  severity: 'low',
  message: 'Mocked alert message.',
  ...overrides,
});

export const TODAY_ALERTS: FarmAlert[] = [
  alert({
    id: 'hail',
    title: 'Hail Storm Warning',
    severity: 'critical',
    message: 'Cover greenhouses.',
  }),
  alert({ id: 'frost', title: 'Ground Frost', severity: 'medium', category: 'weather' }),
  alert({ id: 'locust', title: 'Locust Swarm Nearby', severity: 'high', category: 'pest' }),
];

export const UPCOMING_ALERTS: FarmAlert[] = [
  alert({ id: 'wheat', date: '2030-06-02', title: 'Wheat Price Drop', category: 'market' }),
];

export const alertsResponse = (today: FarmAlert[], upcoming: FarmAlert[] = []): unknown => ({
  seed: '2030-06-01',
  today: { date: '2030-06-01', alerts: today },
  upcoming: { date: '2030-06-02', alerts: upcoming },
  history: [],
  celebrationEvents: [],
});

export const HARVEST_FESTIVAL: CelebrationEvent = {
  id: 'harvest-festival',
  name: 'Harvest Festival',
  themeKey: 'harvest-gold',
  emoji: '🌾',
  bannerTitle: 'Golden Harvest Week',
  bannerSubtitle: 'Celebrate the season with the whole village.',
  dateLabel: 'Jun 1–Jun 3',
};
