//! Copy-and-own Dioxus 0.7 adapters for `anvil-ui` matching `core/styles/anvil.css`.

pub mod components;
pub use components::*;

pub mod primitives {
    pub use super::components::{
        badge::{Badge, BadgeVariant},
        button::{Button, ButtonSize, ButtonVariant},
        card::Card,
        dialog::Dialog,
        input::InputField,
        select::{Select, SelectOptionData},
        tabs::{TabItemData, Tabs},
        toast::{Toast, ToastVariant},
    };
}

pub mod charts {
    pub use super::components::chart_suite::{BarChart, ChartDatumData, DonutChart, LineChart};
}

pub mod blocks {
    pub use super::components::{
        ai_chat_workbench::AiChatWorkbench,
        auth_flow::AuthFlow,
        bento_grid::{BentoGrid, BentoTileData},
        collapsible_sidebar::{default_sidebar_items, CollapsibleSidebar, SidebarItemData},
        command_palette::{CommandItemData, CommandPalette},
        data_table::{DataTable, DataTableColumnData, DataTableRowData, TableSortDirection},
        date_picker::DatePicker,
        file_dropzone::{DropzoneFile, FileDropzone, QueuedFileData},
        marketing_hero::MarketingHero,
        multi_step_form::{default_form_steps, FormStepData, MultiStepForm},
        pricing_grid::{PricingGrid, PricingTierData},
        saas_dashboard_shell::{PipelineRowData, SaasDashboardShell},
        snow_village::{
            SnowVillage, SnowVillageProps, VillageAction, VillageMilestone, VillageSeason,
            VillageState, VillageSurface,
        },
    };
}
