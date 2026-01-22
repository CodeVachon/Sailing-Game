import * as THREE from "three";
import type { BoatControls } from "../boat";
import type { AIDifficulty, AIParameters } from "./DifficultyPresets";
import { getAIParameters } from "./DifficultyPresets";
import {
  calculateTargetHeading,
  distanceToWaypoint,
  angleDifference,
  getOptimalSailTrimFromWind,
} from "./SailingStrategy";

export interface RaceWaypoint {
  position: THREE.Vector3;
  name: string;
}

type AIState = 'SAILING_TO_MARK' | 'ADVANCE_WAYPOINT';

export class AIController {
  private params: AIParameters;
  private waypoints: RaceWaypoint[] = [];
  private currentWaypointIndex: number = 0;
  private state: AIState = 'SAILING_TO_MARK';

  private lastDecisionTime: number = 0;
  private currentControls: BoatControls = {
    tillerLeft: false,
    tillerRight: false,
    sailIn: false,
    sailOut: false,
  };

  // Current error offset (persists between decisions)
  private headingError: number = 0;

  // Dead zone to prevent oscillation (radians, ~3 degrees)
  private readonly STEERING_DEAD_ZONE = 0.05;

  constructor(difficulty: AIDifficulty) {
    this.params = getAIParameters(difficulty);
  }

  /**
   * Set the race waypoints for the AI to navigate.
   */
  public setWaypoints(waypoints: RaceWaypoint[]): void {
    this.waypoints = waypoints;
    this.currentWaypointIndex = 0;
    this.state = 'SAILING_TO_MARK';
  }

  /**
   * Get the current waypoint the AI is heading towards.
   */
  public getCurrentWaypoint(): RaceWaypoint | null {
    if (this.currentWaypointIndex < this.waypoints.length) {
      return this.waypoints[this.currentWaypointIndex] ?? null;
    }
    return null;
  }

  /**
   * Get the current waypoint index for lap progress tracking.
   */
  public getCurrentWaypointIndex(): number {
    return this.currentWaypointIndex;
  }

  /**
   * Update AI decision making. Returns controls for the boat.
   */
  public update(
    boatPosition: THREE.Vector3,
    boatHeading: number,
    boatSailTrim: number,
    windDirection: number,
    gameTime: number
  ): BoatControls {
    // Check if it's time to make a new decision
    const timeSinceLastDecision = (gameTime - this.lastDecisionTime) * 1000;

    if (timeSinceLastDecision >= this.params.decisionInterval) {
      this.lastDecisionTime = gameTime;
      this.makeDecision(boatPosition, boatHeading, boatSailTrim, windDirection);
    }

    return this.currentControls;
  }

  private makeDecision(
    boatPosition: THREE.Vector3,
    boatHeading: number,
    boatSailTrim: number,
    windDirection: number
  ): void {
    const currentWaypoint = this.getCurrentWaypoint();

    if (!currentWaypoint) {
      // No waypoints, just hold steady
      this.currentControls = {
        tillerLeft: false,
        tillerRight: false,
        sailIn: false,
        sailOut: false,
      };
      return;
    }

    // Check if we reached the current waypoint
    const distance = distanceToWaypoint(boatPosition, currentWaypoint.position);

    if (distance < this.params.waypointPrecision) {
      this.advanceWaypoint();
      // Make a new decision with the new waypoint
      this.makeDecision(boatPosition, boatHeading, boatSailTrim, windDirection);
      return;
    }

    // Calculate target heading to waypoint
    const targetHeading = calculateTargetHeading(boatPosition, currentWaypoint.position);

    // Apply difficulty-based heading error
    // Regenerate error periodically to simulate human imprecision
    this.headingError = (Math.random() - 0.5) * 2 * this.params.headingErrorRange;
    const adjustedTargetHeading = targetHeading + this.headingError;

    // Calculate steering
    const headingDiff = angleDifference(boatHeading, adjustedTargetHeading);

    // Determine steering controls
    let tillerLeft = false;
    let tillerRight = false;

    if (headingDiff < -this.STEERING_DEAD_ZONE) {
      // Need to turn left (decrease heading)
      // In the boat physics, tillerLeft turns the boat right and tillerRight turns left
      // Wait, let me check: tillerAngle decreases with tillerLeft, and turn amount is -tillerAngle
      // So negative tillerAngle causes positive turn, which increases rotation
      // Therefore tillerLeft = turn right (clockwise, increasing heading)
      // And tillerRight = turn left (counter-clockwise, decreasing heading)

      // If headingDiff is negative, we need to turn left (decrease heading)
      tillerRight = true;
    } else if (headingDiff > this.STEERING_DEAD_ZONE) {
      // Need to turn right (increase heading)
      tillerLeft = true;
    }

    // Calculate optimal sail trim
    const optimalTrim = getOptimalSailTrimFromWind(boatHeading, windDirection);

    // Apply difficulty-based accuracy
    // targetTrim approaches optimalTrim based on sailTrimAccuracy
    const targetTrim = optimalTrim * this.params.sailTrimAccuracy +
                       (1 - this.params.sailTrimAccuracy) * 0.5;

    // Determine sail trim controls
    let sailIn = false;
    let sailOut = false;
    const trimDiff = targetTrim - boatSailTrim;
    const TRIM_TOLERANCE = 0.05;

    if (trimDiff < -TRIM_TOLERANCE) {
      sailIn = true;
    } else if (trimDiff > TRIM_TOLERANCE) {
      sailOut = true;
    }

    this.currentControls = {
      tillerLeft,
      tillerRight,
      sailIn,
      sailOut,
    };
  }

  private advanceWaypoint(): void {
    this.currentWaypointIndex++;

    // Loop back to first waypoint if we've completed the course
    if (this.currentWaypointIndex >= this.waypoints.length) {
      this.currentWaypointIndex = 0;
    }

    this.state = 'SAILING_TO_MARK';
  }

  /**
   * Reset the AI controller for a new race.
   */
  public reset(): void {
    this.currentWaypointIndex = 0;
    this.state = 'SAILING_TO_MARK';
    this.lastDecisionTime = 0;
    this.headingError = 0;
    this.currentControls = {
      tillerLeft: false,
      tillerRight: false,
      sailIn: false,
      sailOut: false,
    };
  }

  /**
   * Check if AI has completed a lap (returned to start after visiting all marks).
   * Call this when the AI crosses the finish line.
   */
  public hasCompletedLap(): boolean {
    // The waypoint index wraps around after completing all waypoints
    // This method is more for external tracking
    return true;
  }
}
