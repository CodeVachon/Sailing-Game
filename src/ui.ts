import { Boat } from "./boat";
import { Wind } from "./wind";

export class UI {
  private speedElement: HTMLElement;
  private tillerMarker: HTMLElement;
  private sailTrimFill: HTMLElement;
  private windArrow: HTMLElement;

  constructor() {
    this.speedElement = document.getElementById("speed-value")!;
    this.tillerMarker = document.getElementById("tiller-marker")!;
    this.sailTrimFill = document.getElementById("sail-trim-fill")!;
    this.windArrow = document.getElementById("wind-arrow")!;
  }

  public update(boat: Boat, wind: Wind): void {
    // Update speed display
    const speedKnots = boat.getSpeedKnots();
    this.speedElement.textContent = speedKnots.toFixed(1);

    // Update tiller position (center = 50%, range 0-100%)
    const tillerPercent = 50 + boat.tillerAngle * 45;
    this.tillerMarker.style.left = `${tillerPercent}%`;

    // Update sail trim fill (0-100%)
    const sailTrimPercent = boat.sailTrim * 100;
    this.sailTrimFill.style.width = `${sailTrimPercent}%`;

    // Update wind arrow rotation
    // Wind direction is where wind comes FROM, arrow should point where it's going TO
    // Add 180 degrees since the arrow visual points in the direction it's going
    const windRotation = wind.direction + 180;
    this.windArrow.style.transform = `rotate(${windRotation}deg)`;
  }
}
