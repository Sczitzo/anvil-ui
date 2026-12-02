// anvil-ui cross-platform WGSL shader: anvil-grid-pulse
// Cursor-reactive precision dot field for Rust `wgpu` and browser WebGPU (64-byte uniform block).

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
    let bg = vec3<f32>(u.bg_r, u.bg_g, u.bg_b);
    let primary = vec3<f32>(u.primary_r, u.primary_g, u.primary_b);
    let accent = vec3<f32>(u.accent_r, u.accent_g, u.accent_b);

    let cell = 24.0;
    let grid_uv = fract(pos.xy / cell) - vec2<f32>(0.5, 0.5);
    let dist_dot = length(grid_uv);

    let pointer = vec2<f32>(u.mouse_x * max(u.width, 1.0), u.mouse_y * max(u.height, 1.0));
    let dist_mouse = length(pos.xy - pointer);
    let ripple = 0.5 + 0.5 * sin(dist_mouse * 0.035 - u.time * 2.4);
    let focus = exp(-dist_mouse / 190.0);

    let radius = 0.09 + 0.14 * focus + 0.05 * ripple * focus;
    let dot_mask = 1.0 - smoothstep(radius - 0.03, radius + 0.03, dist_dot);
    let dot_color = mix(primary, accent, focus);
    let strength = clamp(0.18 + 0.42 * focus, 0.0, 0.65);

    let color = mix(bg, dot_color, dot_mask * strength);
    return vec4<f32>(color, 1.0);
}
