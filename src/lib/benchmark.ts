// Figures from docs/benchmark.json in github.com/SiddhantSwan12/Traffic_Analysis_Agent:
// five synthetic scenes, four seeds each.

type Scenes = Record<"crossing" | "occlusion" | "queue" | "moving" | "clutter", number>;
export type Variant = { key: string; label: string; switches: number; scenes: Scenes; finding: string };

export const benchmark: { source: string; full: { switches: number; scenes: Scenes }; variants: Variant[] } = {
  source: "https://github.com/SiddhantSwan12/Traffic_Analysis_Agent#tracking-accuracy",
  full: { switches: 1.85, scenes: { crossing: 0.812, occlusion: 0.852, queue: 0.851, moving: 0.821, clutter: 0.653 } },
  variants: [
    {
      key: "all",
      label: "All four parts below",
      switches: 13.1,
      scenes: { crossing: 0.811, occlusion: 0.84, queue: 0.851, moving: 0.6, clutter: 0.597 },
      finding: "Overlap and a Kalman filter alone cope with a calm scene, then fall apart when the camera moves.",
    },
    {
      key: "camera",
      label: "Camera compensation",
      switches: 1.9,
      scenes: { crossing: 0.812, occlusion: 0.852, queue: 0.851, moving: 0.768, clutter: 0.653 },
      finding: "A drone never hovers perfectly still. This only matters when the camera moves, and then it matters a lot.",
    },
    {
      key: "weak",
      label: "Weak detections",
      switches: 1.1,
      scenes: { crossing: 0.811, occlusion: 0.848, queue: 0.851, moving: 0.82, clutter: 0.595 },
      finding: "Low-confidence boxes rescue the cluttered scene. They cost a few extra switches, which is why this number drops.",
    },
    {
      key: "appearance",
      label: "Appearance matching",
      switches: 3.4,
      scenes: { crossing: 0.807, occlusion: 0.849, queue: 0.851, moving: 0.805, clutter: 0.654 },
      finding: "Matching by looks nearly halves identity switches, but it barely moves accuracy. Motion does most of the work.",
    },
    {
      key: "reid",
      label: "Re-identification",
      switches: 1.9,
      scenes: { crossing: 0.812, occlusion: 0.844, queue: 0.851, moving: 0.821, clutter: 0.653 },
      finding: "It helps a little after a long occlusion and nowhere else.",
    },
  ],
};
