/**
 * @file affirmations.js
 * @description Amplenote Plugin: Affirmations (anp-31-affirmations)
 * Generates an AI affirmations note powered by Gemini.
 */

import { runAiAffirmations } from "./lib/features/aiAffirmations.js";

const plugin = {
  appOption: {
    "AI Affirmations Note": runAiAffirmations
  }
};

export default plugin;
