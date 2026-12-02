//! Directly compiles the published copy-and-own Dioxus 0.7 adapters from `adapters/dioxus/`.

#[allow(dead_code, unused_imports)]
#[path = "../../../adapters/dioxus/mod.rs"]
mod adapters;

#[allow(unused_imports)]
pub use adapters::*;
