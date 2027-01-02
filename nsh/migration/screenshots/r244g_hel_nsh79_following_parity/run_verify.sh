#!/usr/bin/env bash
set -u
export PATH="/opt/homebrew/opt/rustup/bin:/Users/glow/.cargo/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
export CARGO_TARGET_DIR="/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target"
LOG="/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/r244g_hel_nsh79_following_parity/verify.log"
: > "$LOG"

{
  echo "=== [1] RUST CRUX UNIT TESTS: venire_state_core::domain::following_bar ==="
  cd /Users/glow/Base/Code/Freya/Venire
  cargo test --offline -p venire_state_core following_bar -- --nocapture
  echo "CARGO_EXIT=$?"

  echo "=== [2] ISOLATED SCREENSHOT HARNESS: ProbeAll.test.tsx (nsh 0.12.0) ==="
  cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/r244g_hel_nsh79_following_parity
  /Users/glow/.nsh/bin/nsh test --target macos --offline ProbeAll.test.tsx
  echo "PROBE_EXIT=$?"

  echo "=== [3] COMPARE_PARITY.PY (4-panel composites) ==="
  cd /Users/glow/Base/Code/Freya/Venire
  FLUTTER_D="/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-following.png"
  FLUTTER_M="/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-following.png"
  OUT="/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/r244g_hel_nsh79_following_parity"

  /opt/homebrew/bin/uv run --no-project --with pillow python - "$FLUTTER_D" "$FLUTTER_M" "$OUT" << 'PY'
from PIL import Image
import sys
fd, fm, out = sys.argv[1], sys.argv[2], sys.argv[3]
Image.open(fd).crop((136, 0, 1310, 200)).save(f"{out}/compare/flutter_desktop_topbar_crop.png")
Image.open(fm).crop((0, 0, 585, 220)).save(f"{out}/compare/flutter_mobile_topbar_crop.png")
print("CROPS_SAVED")
PY

  /opt/homebrew/bin/uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
    "$OUT/compare/flutter_desktop_topbar_crop.png" \
    "$OUT/nsh/topbar_desktop_dark.png" \
    "$OUT/compare/topbar_desktop_dark_4panel.png" \
    "NSH-79 Desktop Dark Topbar+Toolbar (r244g)"
  echo "CMP_DD_EXIT=$?"

  /opt/homebrew/bin/uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
    "$OUT/compare/flutter_mobile_topbar_crop.png" \
    "$OUT/nsh/topbar_mobile_dark.png" \
    "$OUT/compare/topbar_mobile_dark_4panel.png" \
    "NSH-79 Mobile Dark Topbar+Toolbar (r244g)"
  echo "CMP_MD_EXIT=$?"

  echo "=== [4] NSH-79 TARGETED TEST CHECK (workbench) ==="
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh79FollowingBar.test.ts
  echo "WB_011_EXIT=$?"
  echo "=== DONE ==="
} 2>&1 | tee "$LOG"
