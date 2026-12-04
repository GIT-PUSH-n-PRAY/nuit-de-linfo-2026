// Renderer settings shared by every canvas.
import type { RootState } from "@react-three/fiber";

/**
 * Production renderers skip reading each shader's compile log. three.js reads it (and so makes
 * the CPU wait for the GPU driver to finish compiling) the first time every material is drawn: in
 * the museum that was 67 % of the CPU while it loaded, and it undid the background compiles. The
 * log is only useful while developing a shader. (GreenSkill finding, see GREENSKILL_REPORT.md.)
 */
export function frugalRenderer({ gl }: Pick<RootState, "gl">) {
  gl.debug.checkShaderErrors = import.meta.env.DEV;
}
