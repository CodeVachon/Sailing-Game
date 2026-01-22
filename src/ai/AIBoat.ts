import * as THREE from "three";
import { Boat } from "../boat";
import { Wind } from "../wind";
import { Course } from "../course";
import { AIController } from "./AIController";
import type { RaceWaypoint } from "./AIController";
import type { AIDifficulty } from "./DifficultyPresets";

export interface AIBoatConfig {
  name: string;
  difficulty: AIDifficulty;
  hullColor: number;
}

export class AIBoat {
  public readonly name: string;
  public readonly boat: Boat;
  private controller: AIController;

  // Lap progress tracking (mirrors player tracking)
  public hasStartedLap: boolean = false;
  public passedWindward: boolean = false;
  public passedWing: boolean = false;
  public lapCount: number = 0;
  public lapTimes: number[] = [];
  public currentLapTime: number = 0;
  private lapStartTime: number = 0;
  private previousPosition: THREE.Vector3;

  constructor(
    scene: THREE.Scene,
    startPosition: THREE.Vector3,
    config: AIBoatConfig
  ) {
    this.name = config.name;
    this.boat = new Boat(scene, startPosition, config.hullColor);
    this.controller = new AIController(config.difficulty);
    this.previousPosition = startPosition.clone();
  }

  /**
   * Set the race waypoints for the AI to navigate.
   */
  public setWaypoints(waypoints: RaceWaypoint[]): void {
    this.controller.setWaypoints(waypoints);
  }

  /**
   * Update the AI boat each frame.
   */
  public update(wind: Wind, course: Course, gameTime: number, deltaTime: number): void {
    // Get AI decisions
    const controls = this.controller.update(
      this.boat.position,
      this.boat.rotation,
      this.boat.sailTrim,
      wind.direction,
      gameTime
    );

    // Apply controls to boat
    this.boat.handleInput(controls, deltaTime);

    // Update boat physics
    this.boat.updatePhysics(wind, deltaTime);

    // Check lap progress
    this.checkLapProgress(course, gameTime);

    // Update lap timer
    if (this.hasStartedLap) {
      this.currentLapTime = gameTime - this.lapStartTime;
    }

    // Store previous position
    this.previousPosition.copy(this.boat.position);
  }

  private checkLapProgress(course: Course, gameTime: number): void {
    const boatPos = this.boat.position;

    // Check if crossed start/finish line
    if (course.checkLineCrossing(this.previousPosition, boatPos)) {
      const direction = course.getCrossingDirection(this.previousPosition, boatPos);

      if (direction === "forward") {
        if (!this.hasStartedLap) {
          // Starting a new lap
          this.hasStartedLap = true;
          this.lapStartTime = gameTime;
          this.passedWindward = false;
          this.passedWing = false;
        } else if (this.passedWindward && this.passedWing) {
          // Completed a lap
          this.lapTimes.push(this.currentLapTime);
          this.lapCount++;

          // Keep only best 5 times
          this.lapTimes.sort((a, b) => a - b);
          if (this.lapTimes.length > 5) {
            this.lapTimes = this.lapTimes.slice(0, 5);
          }

          // Start new lap
          this.lapStartTime = gameTime;
          this.passedWindward = false;
          this.passedWing = false;
        }
      }
    }

    // Check mark rounding (simple proximity check)
    const markers = course.markers;
    const windwardMark = markers.find(m => m.name === "Windward");
    const wingMark = markers.find(m => m.name === "Wing");

    if (windwardMark && !this.passedWindward) {
      const dist = boatPos.distanceTo(windwardMark.position);
      if (dist < 15) {
        this.passedWindward = true;
      }
    }

    if (wingMark && !this.passedWing) {
      const dist = boatPos.distanceTo(wingMark.position);
      if (dist < 15) {
        this.passedWing = true;
      }
    }
  }

  /**
   * Get the race progress score for position comparison.
   * Higher score = further along in the race.
   */
  public getRaceProgress(): number {
    // Score based on:
    // - Completed laps (major factor)
    // - Marks passed in current lap
    // - Progress towards next mark

    let progress = this.lapCount * 1000;

    if (this.hasStartedLap) {
      if (this.passedWindward) progress += 200;
      if (this.passedWing) progress += 200;

      // Add progress toward next waypoint based on AI controller state
      const currentWaypointIndex = this.controller.getCurrentWaypointIndex();
      progress += currentWaypointIndex * 100;
    }

    return progress;
  }

  /**
   * Reset the AI boat for a new race.
   */
  public reset(startPosition: THREE.Vector3): void {
    this.boat.reset(startPosition);
    this.controller.reset();
    this.hasStartedLap = false;
    this.passedWindward = false;
    this.passedWing = false;
    this.lapCount = 0;
    this.currentLapTime = 0;
    this.lapStartTime = 0;
    this.previousPosition.copy(startPosition);
  }
}
