use crate::api::WindowMaterial;
use dispatch2::run_on_main;
use objc2::rc::Retained;
use objc2::runtime::{AnyClass, AnyObject, NSObjectProtocol, Sel};
use objc2::{MainThreadMarker, Message, msg_send};
use objc2_app_kit::{
    NSAppearance, NSAppearanceCustomization, NSAppearanceNameAqua, NSAppearanceNameDarkAqua,
    NSApplication, NSAutoresizingMaskOptions, NSColor, NSImage, NSSplitViewController,
    NSSplitViewItem, NSView, NSViewController, NSVisualEffectBlendingMode, NSVisualEffectMaterial,
    NSVisualEffectState, NSVisualEffectView, NSWindow,
};
use objc2_foundation::{NSPoint, NSRect, NSSize, NSString};
use std::cell::RefCell;
use std::collections::HashMap;

const GLASS_KEYS: [&str; 2] = ["_variant", "_adaptiveAppearance"];

thread_local! {
    static HOSTS: RefCell<HashMap<u64, EffectHost>> = RefCell::new(HashMap::new());
}

fn glass_class() -> Option<&'static AnyClass> {
    AnyClass::get(c"NSGlassEffectView")
}

fn selector(value: &str) -> std::ffi::CString {
    std::ffi::CString::new(value).expect("selector names contain no NUL")
}

fn first_view_of(view: &NSView, class: &AnyClass) -> Option<Retained<NSView>> {
    if view.isKindOfClass(class) {
        return Some(view.retain());
    }
    view.subviews()
        .iter()
        .find_map(|subview| first_view_of(&subview, class))
}

fn glass_attributes(
    mtm: MainThreadMarker,
) -> Option<Vec<(Retained<NSString>, Retained<AnyObject>)>> {
    let class = glass_class()?;
    let split = NSSplitViewController::new(mtm);
    let item = |controller: &NSViewController| {
        controller.setView(&NSView::new(mtm));
        controller.retain()
    };
    let sidebar = item(&NSViewController::new(mtm));
    let content = item(&NSViewController::new(mtm));
    split.addSplitViewItem(&NSSplitViewItem::sidebarWithViewController(&sidebar));
    split.addSplitViewItem(&NSSplitViewItem::splitViewItemWithViewController(&content));
    let root = split.view();
    root.setFrame(NSRect::new(
        NSPoint::new(0.0, 0.0),
        NSSize::new(600.0, 400.0),
    ));
    root.layoutSubtreeIfNeeded();
    let glass = first_view_of(&root, class)?;
    Some(
        GLASS_KEYS
            .iter()
            .filter(|key| glass.respondsToSelector(Sel::register(&selector(key))))
            .filter_map(|key| {
                let key = NSString::from_str(key);
                let value: Option<Retained<AnyObject>> =
                    unsafe { msg_send![&*glass, valueForKey: &*key] };
                value.map(|value| (key, value))
            })
            .collect(),
    )
}

fn window_for_id(window_id: u64, mtm: MainThreadMarker) -> Option<Retained<NSWindow>> {
    NSApplication::sharedApplication(mtm)
        .windows()
        .iter()
        .find(|window| window.windowNumber() as u64 == window_id)
        .map(|window| window.retain())
}

pub(crate) fn supported_materials(window_id: u64) -> Vec<WindowMaterial> {
    run_on_main(|mtm| {
        let Some(_window) = window_for_id(window_id, mtm) else {
            return vec![WindowMaterial::None];
        };
        let mut supported = vec![WindowMaterial::None, WindowMaterial::Blur];
        if glass_attributes(mtm).is_some() {
            supported.push(WindowMaterial::Glass);
        }
        supported
    })
}

pub(crate) fn apply_material(
    window_id: u64,
    material: WindowMaterial,
    tint_argb: u32,
    dark: bool,
) -> Result<(), String> {
    run_on_main(|mtm| {
        let window = window_for_id(window_id, mtm)
            .ok_or_else(|| "The host window is not available".to_owned())?;
        if !supported_materials(window_id).contains(&material) {
            return Err(format!("{material:?} is not supported"));
        }
        HOSTS.with(|hosts| {
            let mut hosts = hosts.borrow_mut();
            if !hosts.contains_key(&window_id) {
                let host = EffectHost::install(&window, mtm)
                    .ok_or_else(|| "The host window has no Flutter view controller".to_owned())?;
                hosts.insert(window_id, host);
            }
            let tint = color_from_argb(tint_argb);
            let appearance = appearance_for(dark);
            hosts
                .get(&window_id)
                .unwrap()
                .apply(&window, material, &tint, appearance.as_deref(), mtm);
            Ok(())
        })
    })
}

fn color_from_argb(argb: u32) -> Retained<NSColor> {
    NSColor::colorWithSRGBRed_green_blue_alpha(
        ((argb >> 16) & 0xFF) as f64 / 255.0,
        ((argb >> 8) & 0xFF) as f64 / 255.0,
        (argb & 0xFF) as f64 / 255.0,
        ((argb >> 24) & 0xFF) as f64 / 255.0,
    )
}

fn appearance_for(dark: bool) -> Option<Retained<NSAppearance>> {
    NSAppearance::appearanceNamed(unsafe {
        if dark {
            NSAppearanceNameDarkAqua
        } else {
            NSAppearanceNameAqua
        }
    })
}

struct EffectHost {
    flutter: Retained<NSViewController>,
    effect_view: Retained<NSVisualEffectView>,
    glass: RefCell<Option<Retained<NSView>>>,
    glass_config: Option<Vec<(Retained<NSString>, Retained<AnyObject>)>>,
}

impl EffectHost {
    fn install(window: &NSWindow, mtm: MainThreadMarker) -> Option<Self> {
        let flutter = window.contentViewController()?;
        let frame = window.frame();
        let effect_view = NSVisualEffectView::new(mtm);
        effect_view.setFrame(flutter.view().frame());
        effect_view.setAutoresizingMask(
            NSAutoresizingMaskOptions::ViewWidthSizable
                | NSAutoresizingMaskOptions::ViewHeightSizable,
        );
        effect_view.setBlendingMode(NSVisualEffectBlendingMode::BehindWindow);
        let host_controller = NSViewController::new(mtm);
        host_controller.setView(&effect_view);
        let host = Self {
            flutter,
            effect_view,
            glass: RefCell::new(None),
            glass_config: glass_attributes(mtm),
        };
        host.attach_flutter_view();
        window.setContentViewController(Some(&host_controller));
        host.attach_flutter_view();
        window.setFrame_display(frame, true);
        Some(host)
    }

    fn attach_flutter_view(&self) {
        let flutter_view = self.flutter.view();
        let effect_view: &NSView = &self.effect_view;
        if unsafe { flutter_view.superview() }.is_some_and(|view| &*view == effect_view) {
            return;
        }
        flutter_view.setTranslatesAutoresizingMaskIntoConstraints(true);
        flutter_view.setFrame(effect_view.bounds());
        flutter_view.setAutoresizingMask(
            NSAutoresizingMaskOptions::ViewWidthSizable
                | NSAutoresizingMaskOptions::ViewHeightSizable,
        );
        effect_view.addSubview(&flutter_view);
    }

    fn set_flutter_background(&self, color: &NSColor) {
        let _: () = unsafe { msg_send![&*self.flutter, setBackgroundColor: color] };
    }

    fn apply(
        &self,
        window: &NSWindow,
        material: WindowMaterial,
        tint: &NSColor,
        appearance: Option<&NSAppearance>,
        mtm: MainThreadMarker,
    ) {
        if material != WindowMaterial::None {
            window.setOpaque(false);
            window.setBackgroundColor(Some(&NSColor::clearColor()));
        }
        match material {
            WindowMaterial::None | WindowMaterial::Mica | WindowMaterial::Glass => {
                self.effect_view.setMaskImage(Some(&NSImage::new()));
                self.effect_view.setState(NSVisualEffectState::Inactive);
                let background = if material == WindowMaterial::None {
                    NSColor::windowBackgroundColor()
                } else {
                    NSColor::clearColor()
                };
                self.set_flutter_background(&background);
                if material == WindowMaterial::Glass {
                    self.show_glass(tint, appearance, mtm);
                } else {
                    self.remove_glass();
                }
            }
            WindowMaterial::Blur => {
                self.remove_glass();
                self.effect_view.setMaskImage(None);
                self.effect_view
                    .setMaterial(NSVisualEffectMaterial::Sidebar);
                self.effect_view
                    .setState(NSVisualEffectState::FollowsWindowActiveState);
                self.effect_view.setAppearance(appearance);
                self.effect_view.setWantsLayer(true);
                if let Some(layer) = self.effect_view.layer() {
                    let color = Some(tint.CGColor());
                    let _: () = unsafe { msg_send![&*layer, setBackgroundColor: color.as_deref()] };
                }
                self.set_flutter_background(&NSColor::clearColor());
            }
        }
    }

    fn show_glass(
        &self,
        tint: &NSColor,
        appearance: Option<&NSAppearance>,
        mtm: MainThreadMarker,
    ) {
        let Some(class) = glass_class() else { return };
        let existing_glass = { self.glass.borrow().clone() };
        let glass = existing_glass.unwrap_or_else(|| {
            let glass: Retained<NSView> = unsafe { msg_send![class, new] };
            for (key, value) in self.glass_config.iter().flatten() {
                let setter = format!("set{}:", key);
                if glass.respondsToSelector(Sel::register(&selector(&setter))) {
                    let _: () = unsafe { msg_send![&*glass, setValue: &**value, forKey: &**key] };
                }
            }
            glass.setFrame(self.effect_view.bounds());
            glass.setAutoresizingMask(
                NSAutoresizingMaskOptions::ViewWidthSizable
                    | NSAutoresizingMaskOptions::ViewHeightSizable,
            );
            self.effect_view.addSubview(&glass);
            let _: () = unsafe { msg_send![&*glass, setContentView: &*self.flutter.view()] };
            *self.glass.borrow_mut() = Some(glass.clone());
            glass
        });
        glass.setAppearance(appearance);
        let _: () = unsafe { msg_send![&*glass, setTintColor: tint] };
        let _ = mtm;
    }

    fn remove_glass(&self) {
        let Some(glass) = self.glass.borrow_mut().take() else {
            return;
        };
        self.attach_flutter_view();
        glass.removeFromSuperview();
    }
}
