---
name: threejs-games
description: Use Three.js by default for new browser games. Apply when creating a playable web game, implementing a game scene or tuning a game camera. Respect a different requested engine or an existing project stack.
---

# Three.js games

1. Use Three.js for a new browser game unless the user chooses a different engine. Keep an existing game's stack unless asked to migrate. Ordinary pages, illustrations and reports are outside this skill.
2. Identify the intended controls, win or loss condition and the first playable action. Use an existing project setup where available. Keep physics and input independent of frame rate.
3. Work from confirmed style preferences. When the user corrects a scene, distinguish this scene's fix from a future default. Never infer genre, camera shake or art style solely from the engine choice.
4. Run the game if possible. Test start, input, win or loss, restart and resize. For a follow camera, approach a wall, back into a corner and turn in a tight passage. Check for clipping, loss of the player and abrupt jumps.
5. Report what was actually exercised and what remains untested. A passing build alone is insufficient evidence that a camera behaves correctly.
