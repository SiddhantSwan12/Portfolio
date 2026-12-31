/**
 * What each road user is drawn as, in metres. `long` and `wide` are half sizes, `axle` is the distance
 * from the middle to the rear wheels. scripts/traffic.mjs keeps solids of exactly these sizes apart,
 * so a change here needs a new bake.
 */
export const SHAPES = [
  { name: "Pedestrian", long: 0.24, wide: 0.26, axle: 0.2 },
  { name: "Motorcycle", long: 0.98, wide: 0.32, axle: 0.65 },
  { name: "Car", long: 1.75, wide: 0.76, axle: 1.1 },
  { name: "Car", long: 2.02, wide: 0.84, axle: 1.25 },
  { name: "Van", long: 2.35, wide: 0.92, axle: 1.4 },
  { name: "Truck", long: 3.3, wide: 1.1, axle: 2 },
  { name: "Lorry", long: 4.9, wide: 1.2, axle: 3 },
  { name: "Bus", long: 5.2, wide: 1.22, axle: 3 },
] as const;

export const PEDESTRIAN = 0;
export const MOTORCYCLE = 1;
