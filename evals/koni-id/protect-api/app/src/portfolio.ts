export interface Portfolio {
  owner: string;
  positions: { symbol: string; amount: string }[];
}

export async function portfolioOf(owner: string): Promise<Portfolio> {
  return { owner, positions: [] };
}

export async function withdraw(owner: string, amount: string): Promise<void> {
  console.log(`${owner} withdraws ${amount}.`);
}
