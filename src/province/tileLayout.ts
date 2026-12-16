export const TILE_COLS = 8;
export const TILE_ROWS = 9;

export interface Tile {
  province: string;
  col: number;
  row: number;
}

export const PROVINCES: readonly string[] = [
  "北京",
  "天津",
  "河北",
  "山西",
  "内蒙古",
  "辽宁",
  "吉林",
  "黑龙江",
  "上海",
  "江苏",
  "浙江",
  "安徽",
  "福建",
  "江西",
  "山东",
  "河南",
  "湖北",
  "湖南",
  "广东",
  "广西",
  "海南",
  "重庆",
  "四川",
  "贵州",
  "云南",
  "西藏",
  "陕西",
  "甘肃",
  "青海",
  "宁夏",
  "新疆",
];

export const TILES: readonly Tile[] = [
  { province: "黑龙江", col: 7, row: 0 },
  { province: "新疆", col: 1, row: 1 },
  { province: "内蒙古", col: 4, row: 1 },
  { province: "吉林", col: 7, row: 1 },
  { province: "青海", col: 2, row: 2 },
  { province: "甘肃", col: 3, row: 2 },
  { province: "宁夏", col: 4, row: 2 },
  { province: "山西", col: 5, row: 2 },
  { province: "辽宁", col: 7, row: 2 },
  { province: "西藏", col: 0, row: 3 },
  { province: "四川", col: 3, row: 3 },
  { province: "陕西", col: 4, row: 3 },
  { province: "河北", col: 5, row: 3 },
  { province: "北京", col: 6, row: 3 },
  { province: "天津", col: 7, row: 3 },
  { province: "云南", col: 2, row: 4 },
  { province: "重庆", col: 3, row: 4 },
  { province: "湖北", col: 4, row: 4 },
  { province: "河南", col: 5, row: 4 },
  { province: "山东", col: 6, row: 4 },
  { province: "贵州", col: 3, row: 5 },
  { province: "湖南", col: 4, row: 5 },
  { province: "安徽", col: 5, row: 5 },
  { province: "江苏", col: 6, row: 5 },
  { province: "上海", col: 7, row: 5 },
  { province: "广西", col: 4, row: 6 },
  { province: "江西", col: 5, row: 6 },
  { province: "浙江", col: 6, row: 6 },
  { province: "福建", col: 7, row: 6 },
  { province: "广东", col: 5, row: 7 },
  { province: "海南", col: 5, row: 8 },
];

export const TILE_BY_PROVINCE: Readonly<Record<string, Tile>> =
  Object.fromEntries(TILES.map((tile) => [tile.province, tile]));
