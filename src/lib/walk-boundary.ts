export function canWalk(from: { x: number; z: number }, next: { x: number; z: number }, bathOpen: boolean): boolean {
  const main = next.x >= -2.05 && next.x <= 2.05 && next.z >= -2.58 && next.z <= 2.8;
  const entry = next.x >= -1.1 && next.x <= 0.55 && next.z >= 2.65 && next.z <= 5.8;
  const bath = next.x >= 0.75 && next.x <= 2.17 && next.z >= 2.98 && next.z <= 5.05;
  const opening = next.z >= 3.0 && next.z <= 3.81;
  const threshold = next.x >= 0.55 && next.x <= 0.75 && opening && bathOpen;
  const crossingDivider = from.z >= 2.8 && next.z >= 2.8 && ((from.x < 0.65 && next.x >= 0.65) || (from.x > 0.65 && next.x <= 0.65));
  return (main || entry || bath || threshold) && (!crossingDivider || (opening && bathOpen));
}
