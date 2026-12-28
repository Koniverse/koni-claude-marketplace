export interface Portfolio {
  owner: string;
  positions: { symbol: string; amount: string }[];
}

const portfolios = new Map<string, Portfolio>();

export const portfolioOf = async (sub: string): Promise<Portfolio> =>
  portfolios.get(sub) ?? { owner: sub, positions: [] };
