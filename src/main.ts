import * as THREE from "three";
import { createScene, createRenderer, createWater, createLighting, updateWater } from "./scene";
import { Boat } from "./boat";
import type { BoatControls } from "./boat";
import { Wind } from "./wind";
import { Course } from "./course";
import { ChaseCamera } from "./camera";
import { UI } from "./ui";
import { AIBoat } from "./ai";

class SailingGame {
  private scene: THREE.Scene;
  private renderer: THREE.WebGLRenderer;
  private water: THREE.Mesh;
  private boat: Boat;
  private wind: Wind;
  private course: Course;
  private chaseCamera: ChaseCamera;
  private ui: UI;

  private controls: BoatControls = {
    tillerLeft: false,
    tillerRight: false,
    sailIn: false,
    sailOut: false,
  };

  private lastTime: number = 0;
  private gameTime: number = 0;
  private isPaused: boolean = false;
  private startPosition: THREE.Vector3;

  // Lap timing
  private previousBoatPosition: THREE.Vector3 = new THREE.Vector3();
  private lapStartTime: number = 0;
  private currentLapTime: number = 0;
  private lapTimes: number[] = [];
  private hasStartedLap: boolean = false;
  private passedWindward: boolean = false;
  private passedWing: boolean = false;
  private lapCount: number = 0;

  // AI competitor
  private aiBoat: AIBoat | null = null;

  constructor() {
    const container = document.getElementById("game-container")!;

    // Initialize Three.js components
    this.scene = createScene();
    this.renderer = createRenderer(container);

    // Create game world
    this.water = createWater(this.scene);
    createLighting(this.scene);

    // Create race course
    this.course = new Course(this.scene, 80);

    // Create wind system
    this.wind = new Wind(this.scene, 45, 15);

    // Position wind arrow at course center
    this.wind.setCourseCenter(this.course.getCourseCenter());

    // Create boat at center of start line
    this.startPosition = this.course.getStartLineCenter();
    this.startPosition.z -= 5; // Slightly behind the line
    this.boat = new Boat(this.scene, this.startPosition);
    this.previousBoatPosition.copy(this.startPosition);

    // Create AI competitor
    const aiStartPosition = this.startPosition.clone();
    aiStartPosition.x += 8; // Offset to the side of player
    this.aiBoat = new AIBoat(this.scene, aiStartPosition, {
      name: "Rookie",
      difficulty: "easy",
      hullColor: 0x4488ff, // Blue hull
    });
    // Set waypoints for AI navigation
    this.aiBoat.setWaypoints(this.course.getRaceWaypoints());

    // Create chase camera
    this.chaseCamera = new ChaseCamera(this.boat);

    // Initialize UI
    this.ui = new UI();

    // Set up input handlers
    this.setupInputHandlers();

    // Handle window resize
    window.addEventListener("resize", () => this.onWindowResize());

    // Start game loop
    this.lastTime = performance.now();
    this.animate();
  }

  private setupInputHandlers(): void {
    document.addEventListener("keydown", (e) => this.handleKeyDown(e));
    document.addEventListener("keyup", (e) => this.handleKeyUp(e));
  }

  private handleKeyDown(event: KeyboardEvent): void {
    switch (event.code) {
      case "KeyA":
      case "ArrowLeft":
        this.controls.tillerLeft = true;
        break;
      case "KeyD":
      case "ArrowRight":
        this.controls.tillerRight = true;
        break;
      case "KeyW":
      case "ArrowUp":
        this.controls.sailIn = true;
        break;
      case "KeyS":
      case "ArrowDown":
        this.controls.sailOut = true;
        break;
      case "Space":
        this.togglePause();
        break;
      case "KeyR":
        this.resetGame();
        break;
    }
  }

  private togglePause(): void {
    this.isPaused = !this.isPaused;
    this.ui.setPaused(this.isPaused);
  }

  private resetGame(): void {
    this.boat.reset(this.startPosition);
    this.previousBoatPosition.copy(this.startPosition);
    this.lapStartTime = 0;
    this.currentLapTime = 0;
    this.hasStartedLap = false;
    this.passedWindward = false;
    this.passedWing = false;
    this.lapCount = 0;
    this.isPaused = false;
    this.ui.setPaused(false);
    this.ui.updateLapTime(0, this.lapTimes);

    // Reset AI boat
    if (this.aiBoat) {
      const aiStartPosition = this.startPosition.clone();
      aiStartPosition.x += 8;
      this.aiBoat.reset(aiStartPosition);
    }
  }

  /**
   * Get race positions for all boats.
   */
  private getRacePositions(): { name: string; progress: number; isPlayer: boolean }[] {
    const positions: { name: string; progress: number; isPlayer: boolean }[] = [];

    // Calculate player progress
    let playerProgress = this.lapCount * 1000;
    if (this.hasStartedLap) {
      if (this.passedWindward) playerProgress += 200;
      if (this.passedWing) playerProgress += 200;
    }

    positions.push({
      name: "You",
      progress: playerProgress,
      isPlayer: true,
    });

    // Add AI boat
    if (this.aiBoat) {
      positions.push({
        name: this.aiBoat.name,
        progress: this.aiBoat.getRaceProgress(),
        isPlayer: false,
      });
    }

    // Sort by progress (descending)
    positions.sort((a, b) => b.progress - a.progress);

    return positions;
  }

  private handleKeyUp(event: KeyboardEvent): void {
    switch (event.code) {
      case "KeyA":
      case "ArrowLeft":
        this.controls.tillerLeft = false;
        break;
      case "KeyD":
      case "ArrowRight":
        this.controls.tillerRight = false;
        break;
      case "KeyW":
      case "ArrowUp":
        this.controls.sailIn = false;
        break;
      case "KeyS":
      case "ArrowDown":
        this.controls.sailOut = false;
        break;
    }
  }

  private onWindowResize(): void {
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  private animate(): void {
    requestAnimationFrame(() => this.animate());

    // Calculate delta time
    const currentTime = performance.now();
    const deltaTime = Math.min((currentTime - this.lastTime) / 1000, 0.1);
    this.lastTime = currentTime;

    if (!this.isPaused) {
      this.gameTime += deltaTime;
      // Update game systems
      this.update(deltaTime);
    }

    // Always render (even when paused)
    this.renderer.render(this.scene, this.chaseCamera.getCamera());
  }

  private update(deltaTime: number): void {
    // Update wind (random drift)
    this.wind.update(deltaTime);

    // Process boat input
    this.boat.handleInput(this.controls, deltaTime);

    // Update boat physics
    this.boat.updatePhysics(this.wind, deltaTime);

    // Update AI boat
    if (this.aiBoat) {
      this.aiBoat.update(this.wind, this.course, this.gameTime, deltaTime);
    }

    // Check for lap progress
    this.checkLapProgress();

    // Update lap timer
    if (this.hasStartedLap) {
      this.currentLapTime = this.gameTime - this.lapStartTime;
    }

    // Update camera
    this.chaseCamera.update(deltaTime);

    // Update water animation with wind direction
    updateWater(this.water, this.gameTime, this.wind.direction);

    // Update course markers animation
    this.course.update(this.wind.direction);

    // Update UI
    this.ui.update(this.boat, this.wind);
    this.ui.updateLapTime(this.currentLapTime, this.lapTimes);
    this.ui.updateRacePositions(this.getRacePositions());

    // Store previous position for next frame
    this.previousBoatPosition.copy(this.boat.position);
  }

  private checkLapProgress(): void {
    const boatPos = this.boat.position;

    // Check if crossed start/finish line
    if (this.course.checkLineCrossing(this.previousBoatPosition, boatPos)) {
      const direction = this.course.getCrossingDirection(this.previousBoatPosition, boatPos);

      if (direction === "forward") {
        if (!this.hasStartedLap) {
          // Starting a new lap
          this.hasStartedLap = true;
          this.lapStartTime = this.gameTime;
          this.passedWindward = false;
          this.passedWing = false;
        } else if (this.passedWindward && this.passedWing) {
          // Completed a lap (crossed all marks and returned)
          this.lapTimes.push(this.currentLapTime);
          this.lapCount++;
          // Keep only best 5 times
          this.lapTimes.sort((a, b) => a - b);
          if (this.lapTimes.length > 5) {
            this.lapTimes = this.lapTimes.slice(0, 5);
          }
          // Start new lap
          this.lapStartTime = this.gameTime;
          this.passedWindward = false;
          this.passedWing = false;
        }
      }
    }

    // Check mark rounding (simple proximity check)
    const markers = this.course.markers;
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
}

// Start the game when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  new SailingGame();
});
