import { z } from "zod";

export const ROOM_IDS = ["climat", "sante", "espace", "societe", "inventions"] as const;
export const RoomIdSchema = z.enum(ROOM_IDS);
export type RoomId = z.infer<typeof RoomIdSchema>;

const kebab = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const mediaPath = z.string().startsWith("/");

/**
 * Loose object: required museum fields are validated strictly, and any extra keys
 * added by défi modules are preserved (zod 4 replacement for `.passthrough()`).
 */
export const ExhibitSchema = z
  .looseObject({
    id: z.string().regex(kebab, "id must be kebab-case"),
    title: z.string().min(1),
    year: z.number().int().min(2006).max(2046),
    room: RoomIdSchema,
    inventor: z.string().min(1),
    summary: z.string().min(1),
    story: z.string().min(1),
    image: mediaPath,
    imageAlt: z.string().min(1, "alt text is required"),
    video: mediaPath.optional(),
    captions: mediaPath.optional(),
    audio: mediaPath.optional(),
    tags: z.array(z.string()),
    real: z.boolean(),
    hallSlot: z.string().optional(),
    /** Number of frames extracted from a Dreamina orbit video, in /media/frames/<id>/frame_001.webp… */
    orbitFrames: z.number().int().min(2).optional(),
    /** Optional hero 3D model (.glb, optimized with npm run optimize-model) */
    model3d: mediaPath.optional(),
    /**
     * Points of interest on the 3D model. x, y, z are relative to the model's bounding box,
     * from -0.5 to 0.5 on each axis (0, 0, 0 is its centre).
     */
    hotspots: z
      .array(
        z.object({
          x: z.number().min(-0.6).max(0.6),
          y: z.number().min(-0.6).max(0.6),
          z: z.number().min(-0.6).max(0.6),
          label: z.string().min(1),
          text: z.string().min(1),
        }),
      )
      .optional(),
  })
  .refine((e) => !e.video || !!e.captions, {
    message: "an exhibit with a video needs a captions (.vtt) file",
    path: ["captions"],
  })
  .refine((e) => !e.hotspots || !!e.model3d, { message: "hotspots need a model3d", path: ["hotspots"] });
export type Exhibit = z.infer<typeof ExhibitSchema>;

export const RoomSchema = z.object({
  id: RoomIdSchema,
  name: z.string(),
  emoji: z.string(),
  description: z.string(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  /** Two nebula colours for the room's sky in 3D */
  nebula: z.tuple([z.string().regex(/^#[0-9a-fA-F]{6}$/), z.string().regex(/^#[0-9a-fA-F]{6}$/)]),
});
export type Room = z.infer<typeof RoomSchema>;

export const TourSchema = z.object({
  id: z.string().regex(kebab),
  name: z.string(),
  description: z.string(),
  accessible: z.boolean().optional(),
  exhibits: z.array(z.string()).min(1),
});
export type Tour = z.infer<typeof TourSchema>;
