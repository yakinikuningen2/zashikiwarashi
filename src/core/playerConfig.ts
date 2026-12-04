/** World units are metres. Keep the model, body and camera on the same scale. */
export const PLAYER = {
  height: .10,
  crouchHeight: .056,
  radius: .019,
  walkSpeed: .38,
  runSpeed: .68,
  crouchSpeed: .18,
  jumpSpeed: .90,
  gravity: 3.9,
  stepHeight: .015,
  climbReach: .15,
  maxClimbHeight: .30,
  cameraDistance: .80,
} as const;
