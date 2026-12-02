// anvil-ui cross-platform WGSL shader: forge-aurora
// Compatible with native Rust `wgpu` and browser WebGPU (64-byte 16-byte-aligned uniform block).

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

    let wave_a = sin(uv.x * 4.2 + u.time * 0.55 + cos(uv.y * 2.5 - u.time * 0.35));
    let wave_b = cos(uv.x * 2.8 - u.time * 0.4 + sin(uv.y * 3.1 + u.time * 0.25));
    let band = smoothstep(-0.35, 0.85, 0.5 * wave_a + 0.5 * wave_b) * (1.0 - abs(uv.y - 0.5) * 1.15);

    let tint = mix(primary, accent, clamp(0.5 + 0.5 * sin(uv.x * 3.0 + u.time * 0.3), 0.0, 1.0));
    let color = mix(bg, tint, clamp(band * 0.32, 0.0, 0.38));
    return vec4<f32>(color, 1.0);
}
