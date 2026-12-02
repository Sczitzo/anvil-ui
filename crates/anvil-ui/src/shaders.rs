//! Cross-platform WGSL GPU shader catalog embedded from `core/shaders/*.wgsl`.

/// 16-byte-aligned (64-byte) uniform buffer matching `struct AnvilUniforms` in `core/shaders/*.wgsl`.
#[repr(C)]
#[derive(Debug, Clone, Copy, PartialEq, Default)]
pub struct AnvilUniforms {
    pub time: f32,
    pub width: f32,
    pub height: f32,
    pub mouse_x: f32,
    pub mouse_y: f32,
    pub primary_r: f32,
    pub primary_g: f32,
    pub primary_b: f32,
    pub accent_r: f32,
    pub accent_g: f32,
    pub accent_b: f32,
    pub bg_r: f32,
    pub bg_g: f32,
    pub bg_b: f32,
    pub _pad0: f32,
    pub _pad1: f32,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct ShaderAsset {
    pub id: &'static str,
    pub name: &'static str,
    pub description: &'static str,
    pub wgsl_source: &'static str,
}

pub const ALL_SHADERS: &[ShaderAsset] = &[
    ShaderAsset {
        id: "forge-aurora",
        name: "Forge Aurora",
        description: "Architectural light sweep blending active theme primary and accent hues.",
        wgsl_source: include_str!("../../../core/shaders/forge-aurora.wgsl"),
    },
    ShaderAsset {
        id: "anvil-grid-pulse",
        name: "Anvil Grid Pulse",
        description: "Cursor-reactive precision dot matrix with soft radial ripple falloff.",
        wgsl_source: include_str!("../../../core/shaders/anvil-grid-pulse.wgsl"),
    },
    ShaderAsset {
        id: "obsidian-plasma",
        name: "Obsidian Plasma",
        description: "Smooth layered sine-contour plasma surface driven by theme tokens.",
        wgsl_source: include_str!("../../../core/shaders/obsidian-plasma.wgsl"),
    },
];

pub fn shader_by_id(id: &str) -> Option<&'static ShaderAsset> {
    ALL_SHADERS.iter().find(|s| s.id == id)
}

/// Validates that a WGSL source matches the shared 64-byte `AnvilUniforms` + entry-point contract.
pub fn validate_wgsl_contract(source: &str) -> Result<(), String> {
    if source.contains("...") {
        return Err("WGSL shader contains '...' placeholder instead of valid WGSL code".to_string());
    }
    for required in [
        "struct AnvilUniforms",
        "time: f32",
        "bg_b: f32",
        "_pad1: f32",
        "@group(0) @binding(0)",
        "var<uniform> u: AnvilUniforms",
        "@vertex",
        "fn vs_main",
        "@fragment",
        "fn fs_main",
    ] {
        if !source.contains(required) {
            return Err(format!(
                "WGSL shader missing required contract symbol '{required}'"
            ));
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn uniform_struct_is_16_byte_aligned_64_bytes() {
        assert_eq!(std::mem::size_of::<AnvilUniforms>(), 64);
    }

    #[test]
    fn all_embedded_shaders_satisfy_wgsl_contract() {
        assert_eq!(ALL_SHADERS.len(), 3);
        for shader in ALL_SHADERS {
            validate_wgsl_contract(shader.wgsl_source)
                .unwrap_or_else(|e| panic!("{} failed contract: {e}", shader.id));
            assert!(shader_by_id(shader.id).is_some());
        }
    }

    #[test]
    fn validator_rejects_broken_wgsl_missing_fragment_or_placeholder() {
        let broken = "struct AnvilUniforms { time: f32 }\n@vertex fn vs_main() {}";
        let err = validate_wgsl_contract(broken).unwrap_err();
        assert!(err.contains("bg_b: f32"));

        let pseudo = "struct AnvilUniforms { ... }";
        assert!(validate_wgsl_contract(pseudo).unwrap_err().contains("..."));
    }
}
