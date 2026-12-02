// anvil-ui cross-platform WGSL shader: obsidian-plasma
// Smooth layered contour field for Rust `wgpu` and browser WebGPU (64-byte uniform block).

struct AnvilUniforms {
    time: f32,
    width: f32,
    height: f32,
    mouse_x: f32,
    mouse_y: f32,
    primary_r: f32,
    primary_g: f32,
    primary_b: f32,
    accent_r: f32,
    accent_g: f32,
    accent_b: f32,
    bg_r: f32,
    bg_g: f32,
    bg_b: f32,
    _pad0: f32,
    _pad1: f32,
};

@group(0) @binding(0)
var<uniform> u: AnvilUniforms;

@vertex
fn vs_main(@builtin(vertex_index) idx: u32) -> @builtin(position) vec4<f32> {
    let x = f32(i32(idx & 1u) * 4 - 1);
    let y = f32(i32(idx & 2u) * 2 - 1);
    return vec4<f32>(x, y, 0.0, 1.0);
}

@fragment
fn fs_main(@builtin(position) pos: vec4<f32>) -> @location(0) vec4<f32> {
    let uv = vec2<f32>(pos.x / max(u.width, 1.0), pos.y / max(u.height, 1.0));
    let bg = vec3<f32>(u.bg_r, u.bg_g, u.bg_b);
    let primary = vec3<f32>(u.primary_r, u.primary_g, u.primary_b);
    let accent = vec3<f32>(u.accent_r, u.accent_g, u.accent_b);

    let p = uv * 3.2;
    let v1 = sin(p.x * 1.4 + u.time * 0.6);
    let v2 = sin(p.y * 1.7 - u.time * 0.5);
    let v3 = sin((p.x + p.y) * 1.1 + u.time * 0.4);
    let field = (v1 + v2 + v3) / 3.0;

    let contour = 1.0 - smoothstep(0.0, 0.16, abs(fract(field * 3.0) - 0.5));
    let blend = mix(primary, accent, clamp(0.5 + 0.5 * field, 0.0, 1.0));
    let color = mix(bg, blend, clamp(0.14 + 0.24 * contour, 0.0, 0.42));
    return vec4<f32>(color, 1.0);
}
