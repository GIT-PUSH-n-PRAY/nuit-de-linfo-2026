let cached: boolean | undefined

/** Software rasterizers draw a 3D wheel at a few frames per second: keep the 2D one there. */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render/i

/**
 * True when the 3D wheel can run smoothly: WebGL on a real GPU. Cheap probe for
 * the main bundle (three.js itself stays in the lazy chunk). `?roue=3d` forces
 * it, for headless tests and demos on software GL.
 */
export function canRender3D(): boolean {
  if (cached !== undefined) return cached
  try {
    if (new URLSearchParams(location.search).get('roue') === '3d') return (cached = true)
    const c = document.createElement('canvas')
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null
    if (!gl) return (cached = false)
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '')
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    cached = !SOFTWARE.test(name)
  } catch {
    cached = false
  }
  return cached
}
