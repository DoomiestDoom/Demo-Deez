import { solarRotationInfo, solarSpin } from './solarRotation.ts';
import type { Disk } from './sizeComparison.ts';

// Stop when the faster body completes a sidereal turn. This keeps even
// Jupiter vs Venus legible without changing either body's relative speed.
export function spinPair(a: number, b: number) {
  const [first, second] = solarRotationInfo(a).periodHours < solarRotationInfo(b).periodHours
    ? [a, b] : [b, a];
  const duration = solarRotationInfo(first).periodHours;
  return { first, second, duration };
}

export function spinPose(index: number, hours: number) {
  const { tiltDegrees, retrograde } = solarRotationInfo(index);
  // Show each orbit edge-on with its normal up. The arrow points along
  // angular momentum, whereas the texture's north pole is the IAU pole.
  // For retrograde spin these are opposites and the spin rate is negative.
  const roll = (retrograde ? Math.PI : 0) - tiltDegrees * Math.PI / 180;
  const phase = solarSpin(index) * hours / 24;
  const angle = Math.abs(phase);
  return {
    roll, phase, tiltDegrees,
    degrees: angle * 180 / Math.PI,
    marker: Math.sin(angle),
    behind: Math.cos(angle) < 0,
  };
}

// Each cell reserves space beyond the poles for the arrow and a label.
export function spinLayout(width: number, height: number) {
  const vertical = height > width + 24;
  const w = vertical ? width : width / 2;
  const h = vertical ? height / 2 : height;
  const available = h - Math.min(26, h / 4);
  const radius = Math.min(w, available) / 2.4;
  const disk = (i: number): Disk => ({
    x: w * (vertical ? 0.5 : i + 0.5),
    y: available / 2 + (vertical ? h * i : 0),
    radius,
  });
  return { disks: [disk(0), disk(1)] as [Disk, Disk], vertical };
}
