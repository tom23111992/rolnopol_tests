export interface CommodityPrice {
  symbol: string;
  price: number;
  buyPrice: number;
  sellPrice: number;
  hourStartUtc: string;
}

export interface Holding {
  symbol: string;
  quantity: number;
  avgBuyPrice: number;
  currentPrice: number;
  profitLoss: number;
}

export const COMMODITY_PRICES: CommodityPrice[] = [
  {
    symbol: 'WHEAT',
    price: 812.4,
    buyPrice: 820.52,
    sellPrice: 804.28,
    hourStartUtc: '2030-06-01T10:00:00Z',
  },
  {
    symbol: 'CORN',
    price: 655.1,
    buyPrice: 661.65,
    sellPrice: 648.55,
    hourStartUtc: '2030-06-01T10:00:00Z',
  },
  {
    symbol: 'MILK',
    price: 2.35,
    buyPrice: 2.37,
    sellPrice: 2.33,
    hourStartUtc: '2030-06-01T10:00:00Z',
  },
];

export const HOLDINGS: Holding[] = [
  { symbol: 'WHEAT', quantity: 2.5, avgBuyPrice: 790, currentPrice: 812.4, profitLoss: 56 },
  { symbol: 'CORN', quantity: 1, avgBuyPrice: 700, currentPrice: 655.1, profitLoss: -44.9 },
];

export const PORTFOLIO = {
  holdings: HOLDINGS,
  summary: { totalInvested: 2675, currentValue: 2686.1, profitLoss: 11.1 },
};

export const EMPTY_PORTFOLIO = {
  holdings: [],
  summary: { totalInvested: 0, currentValue: 0, profitLoss: 0 },
};
