export interface Stock {
  rank: number;
  name: string;
  amount: number;
  changePct: number;
}

export interface Page {
  rangeLabel: string;
  stocks: Stock[];
}

export interface Top100Data {
  date: string;
  source: string;
  count: number;
  totalAmount: number;
  top10Share: number;
  upCount: number;
  downCount: number;
  flatCount: number;
  pages: Page[];
}
