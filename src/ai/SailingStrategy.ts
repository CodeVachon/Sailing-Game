import * as THREE from "three";

/**
 * Point of sail describes the boat's angle relative to the wind.
 */
export type PointOfSail =
  | 'in_irons'      // Directly into the wind (no-go zone)
  | 'close_hauled'  // Sailing upwind at ~45 degrees
  | 'beam_reach'    // Wind perpendicular to the boat
  | 'broad_reach'   // Wind from behind at an angle
  | 'running';      // Wind directly from behind

/**
 * Calculate the point of sail based on boat heading and wind direction.
 * @param boatHeading Boat heading in radians (0 = north)
 * @param windDirection Wind direction in degrees (where wind comes FROM, 0 = from north)
 * @returns The point of sail
 */
export function getPointOfSail(boatHeading: number, windDirection: number): PointOfSail {
  const windRadians = windDirection * (Math.PI / 180);

  // Calculate relative wind angle (angle between boat heading and wind direction)
  let relativeAngle = Math.abs(windRadians - boatHeading);

  // Normalize to 0 to PI
  while (relativeAngle > Math.PI) relativeAngle = Math.abs(relativeAngle - 2 * Math.PI);

  // Convert to degrees for easier reasoning
  const angleDeg = relativeAngle * (180 / Math.PI);

  if (angleDeg < 30) {
    return 'in_irons';
  } else if (angleDeg < 60) {
    return 'close_hauled';
  } else if (angleDeg < 110) {
    return 'beam_reach';
  } else if (angleDeg < 150) {
    return 'broad_reach';
  } else {
    return 'running';
  }
}

/**
 * Calculate the optimal sail trim for a given point of sail.
 * @param pointOfSail The current point of sail
 * @returns Optimal sail trim value (0 = fully in, 1 = fully out)
 */
export function getOptimalSailTrim(pointOfSail: PointOfSail): number {
  switch (pointOfSail) {
    case 'in_irons':
      return 0.5; // Doesn't matter, no power
    case 'close_hauled':
      return 0.2; // Sails pulled in tight
    case 'beam_reach':
      return 0.5; // Medium trim
    case 'broad_reach':
      return 0.75; // Sails out more
    case 'running':
      return 0.9; // Sails almost fully out
  }
}

/**
 * Calculate optimal sail trim directly from wind angle (more precise).
 * Mirrors the boat physics calculation.
 * @param boatHeading Boat heading in radians
 * @param windDirection Wind direction in degrees
 * @returns Optimal sail trim (0-1)
 */
export function getOptimalSailTrimFromWind(boatHeading: number, windDirection: number): number {
  const windRadians = windDirection * (Math.PI / 180);

  // Relative wind angle
  let relativeWindAngle = windRadians - boatHeading;

  // Normalize to -PI to PI
  while (relativeWindAngle > Math.PI) relativeWindAngle -= 2 * Math.PI;
  while (relativeWindAngle < -Math.PI) relativeWindAngle += 2 * Math.PI;

  const absRelativeAngle = Math.abs(relativeWindAngle);

  // This mirrors the optimal trim calculation in boat physics
  return Math.min(1, absRelativeAngle / Math.PI);
}

/**
 * Calculate the target heading to reach a waypoint.
 * @param currentPos Current boat position
 * @param targetPos Target waypoint position
 * @returns Target heading in radians (0 = north/+Z)
 */
export function calculateTargetHeading(currentPos: THREE.Vector3, targetPos: THREE.Vector3): number {
  const dx = targetPos.x - currentPos.x;
  const dz = targetPos.z - currentPos.z;

  // atan2 gives angle from +X axis, but we want angle from +Z (north)
  // So we swap x and z: atan2(dx, dz) gives angle from +Z
  return Math.atan2(dx, dz);
}

/**
 * Calculate distance to a waypoint.
 * @param currentPos Current position
 * @param targetPos Target position
 * @returns Distance in world units (meters)
 */
export function distanceToWaypoint(currentPos: THREE.Vector3, targetPos: THREE.Vector3): number {
  return currentPos.distanceTo(targetPos);
}

/**
 * Normalize an angle to the range [-PI, PI].
 * @param angle Angle in radians
 * @returns Normalized angle
 */
export function normalizeAngle(angle: number): number {
  while (angle > Math.PI) angle -= 2 * Math.PI;
  while (angle < -Math.PI) angle += 2 * Math.PI;
  return angle;
}

/**
 * Calculate the angular difference between two headings.
 * @param from Starting heading in radians
 * @param to Target heading in radians
 * @returns Signed angular difference (positive = turn right, negative = turn left)
 */
export function angleDifference(from: number, to: number): number {
  let diff = to - from;
  return normalizeAngle(diff);
}
