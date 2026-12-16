export interface ProvinceYear {
  year: number;
  total: number;
  counts: Record<string, number>;
}

export interface ProvinceRaceData {
  asOf: string;
  source: string;
  firstYear: number;
  lastYear: number;
  provinces: string[];
  years: ProvinceYear[];
}

export interface RankedProvince {
  province: string;
  count: number;
}
