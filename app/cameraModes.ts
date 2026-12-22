export const cameraHints = {
  Orbit: "Drag to orbit the aircraft.",
  Chase: "Follow the aircraft from behind as it banks.",
  Cinematic: "Watch a sweeping flyaround. Pause to hold a frame.",
  Wing: "Look in from the wingtip across the fuselage.",
  Ground: "Watch a flyover from a new ground position on each pass.",
  Sensor: "Drag to aim the sensor. Release to hold the view, or reset to resume scanning.",
  Range: "Circle the empty test pad and inspect the range.",
  "First-person": "Look ahead from the nose as the aircraft banks.",
};

export type CameraMode = keyof typeof cameraHints;
