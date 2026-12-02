//! Real WGSL GPU shader compilation & validation using `naga` (wgpu's shader compiler).

use anvil_ui::shaders::ALL_SHADERS;
use naga::front::wgsl;
use naga::valid::{Capabilities, ValidationFlags, Validator};
use naga::{ResourceBinding, ShaderStage};

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ShaderValidationReport {
    pub id: &'static str,
    pub name: &'static str,
    pub ok: bool,
    pub entry_points: Vec<String>,
    pub uniform_bytes: u32,
    pub message: String,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct NagaCheckOutcome {
    pub entry_points: Vec<String>,
    pub uniform_bytes: u32,
}

/// Parses and validates a WGSL shader string using `naga` with WebGPU baseline capabilities,
/// verifying `@vertex fn vs_main`, `@fragment fn fs_main`, and `@group(0) @binding(0)` UBO layout.
pub fn validate_with_naga(source: &str) -> Result<NagaCheckOutcome, String> {
    let module = wgsl::parse_str(source)
        .map_err(|e| format!("WGSL parse error: {}", e.emit_to_string(source)))?;

    let mut validator = Validator::new(ValidationFlags::all(), Capabilities::empty());
    validator
        .validate(&module)
        .map_err(|e| format!("WGSL validation error: {e:?}"))?;

    let has_vs = module
        .entry_points
        .iter()
        .any(|ep| ep.stage == ShaderStage::Vertex && ep.name == "vs_main");
    let has_fs = module
        .entry_points
        .iter()
        .any(|ep| ep.stage == ShaderStage::Fragment && ep.name == "fs_main");
    if !has_vs || !has_fs {
        return Err(
            "Shader must define both `@vertex fn vs_main` and `@fragment fn fs_main`".to_string(),
        );
    }

    let ubo_var = module
        .global_variables
        .iter()
        .find_map(|(_, gv)| {
            if gv.binding
                == Some(ResourceBinding {
                    group: 0,
                    binding: 0,
                })
            {
                Some(gv)
            } else {
                None
            }
        })
        .ok_or_else(|| "Missing `@group(0) @binding(0)` uniform binding".to_string())?;

    let uniform_bytes = module.types[ubo_var.ty].inner.size(module.to_ctx());
    if uniform_bytes != 64 {
        return Err(format!(
            "Expected 64-byte AnvilUniforms UBO at @group(0) @binding(0), got {uniform_bytes} bytes"
        ));
    }

    let entry_points = module
        .entry_points
        .iter()
        .map(|ep| ep.name.clone())
        .collect();

    Ok(NagaCheckOutcome {
        entry_points,
        uniform_bytes,
    })
}

/// Validates all embedded `anvil-ui` WGSL shaders at runtime using `naga`.
pub fn validate_all_shaders() -> Vec<ShaderValidationReport> {
    ALL_SHADERS
        .iter()
        .map(|shader| match validate_with_naga(shader.wgsl_source) {
            Ok(outcome) => ShaderValidationReport {
                id: shader.id,
                name: shader.name,
                ok: true,
                entry_points: outcome.entry_points,
                uniform_bytes: outcome.uniform_bytes,
                message: "Compiled & validated by naga (WebGPU baseline)".to_string(),
            },
            Err(err) => ShaderValidationReport {
                id: shader.id,
                name: shader.name,
                ok: false,
                entry_points: Vec::new(),
                uniform_bytes: 0,
                message: err,
            },
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn all_three_wgsl_shaders_pass_real_naga_compiler() {
        let reports = validate_all_shaders();
        assert_eq!(reports.len(), 3);
        for r in reports {
            assert!(r.ok, "{} failed naga validation: {}", r.id, r.message);
            assert_eq!(r.uniform_bytes, 64);
            assert!(r.entry_points.contains(&"vs_main".to_string()));
            assert!(r.entry_points.contains(&"fs_main".to_string()));
        }
    }

    #[test]
    fn naga_rejects_broken_wgsl_and_wrong_uniform_contract() {
        let type_error = r#"
            @fragment
            fn fs_main() -> @location(0) vec4<f32> {
                let bad: f32 = vec2<f32>(1.0, 2.0);
                return vec4<f32>(bad, 0.0, 0.0, 1.0);
            }
        "#;
        assert!(validate_with_naga(type_error).is_err());

        let missing_binding = r#"
            @vertex
            fn vs_main(@builtin(vertex_index) idx: u32) -> @builtin(position) vec4<f32> {
                return vec4<f32>(0.0, 0.0, 0.0, 1.0);
            }
            @fragment
            fn fs_main() -> @location(0) vec4<f32> {
                return vec4<f32>(1.0, 0.0, 0.0, 1.0);
            }
        "#;
        let err = validate_with_naga(missing_binding).unwrap_err();
        assert!(err.contains("@group(0) @binding(0)"));
    }
}
