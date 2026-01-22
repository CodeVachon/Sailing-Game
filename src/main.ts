import * as THREE from "three";
import { createScene, createRenderer, createWater, createLighting, updateWater } from "./scene";
import { Boat } from "./boat";
import type { BoatControls } from "./boat";
import { Wind } from "./wind";
import { Course } from "./course";
import { ChaseCamera } from "./camera";
import { UI } from "./ui";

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

    // Create boat at starting position
    this.startPosition = new THREE.Vector3(0, 0, -30);
    this.boat = new Boat(this.scene, this.startPosition);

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
    this.isPaused = false;
    this.ui.setPaused(false);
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

    // Update camera
    this.chaseCamera.update(deltaTime);

    // Update wind indicator position to follow boat
    this.wind.setArrowPosition(this.boat.position);

    // Update water animation
    updateWater(this.water, this.gameTime);

    // Update course markers animation
    this.course.update(this.wind.direction);

    // Update UI
    this.ui.update(this.boat, this.wind);
  }
}

// Start the game when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  new SailingGame();
});
