export type ZPlace = readonly [map: number, event: number];

export const Z_CLOSED: readonly ZPlace[] = [
  [24, 33],
  [24, 34],
  [48, 5],
  [56, 17],
  [360, 47],
  [331, 8],
  [181, 11],
  [2, 23],
  [257, 23],
  [56, 20],
  [56, 26],
  [157, 9],
];

export const Z_SHUT: Readonly<Record<number, readonly ZPlace[]>> = {
  758: [[405, 24]],
  800: [
    [25, 44],
    [25, 46],
    [160, 48],
    [163, 49],
    [258, 26],
    [258, 27],
    [408, 26],
    [422, 7],
    [431, 24],
    [437, 22],
    [491, 1],
  ],
};

export const Z_SHUT_MAPS: readonly number[] = [415, 418];
