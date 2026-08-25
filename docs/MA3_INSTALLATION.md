# grandMA3 Installation & Operation Guide

## Overview
**SSPatch Pro** is a native grandMA3 UserPlugin designed to streamline fixture patching with sorted Fixture ID concatenation and automated DMX target mapping.

---

## 1. Installation on grandMA3 Console / onPC

You have two simple options to install SSPatch Pro into grandMA3:

### Option 1: Standard Bundle (`SSPatchPro.xml` + `SSPatchPro.lua`) — Recommended
1. Download both **`SSPatchPro.xml`** and **`SSPatchPro.lua`** from the dashboard.
2. Copy both files to your USB drive or console path:
   ```text
   # USB Drive
   <USB_DRIVE>:\grandMA3\gma3_library\datapools\plugins\

   # grandMA3 onPC (Windows)
   C:\ProgramData\MALightingTechnology\gma3_library\datapools\plugins\

   # grandMA3 onPC (macOS)
   /Users/Shared/MALightingTechnology/gma3_library/datapools/plugins/
   ```
3. Insert USB into grandMA3 console.
4. In grandMA3:
   - Open the **Plugin Pool** window.
   - Tap an empty pool tile and press **Edit**.
   - Tap **Import** at the bottom left.
   - Select your drive (Internal or USB), select **SSPatch Pro**, and tap **Import**.

---

### Option 2: Standalone Embedded XML (`SSPatchPro_standalone.xml`)
If you prefer a single XML file without keeping a separate `.lua` file:
1. Download **`SSPatchPro_standalone.xml`**.
2. Copy `SSPatchPro_standalone.xml` directly into `gma3_library/datapools/plugins/`.
3. In grandMA3 Plugin Pool, edit an empty tile, tap **Import**, select **SSPatch Pro (Embedded)**, and tap **Import**.

---

## 2. First-Time Activation Workflow

1. Tap the **SSPatch Pro** tile in your Plugin Pool.
2. If the console is not yet activated, the native grandMA3 dialog appears:
   ```text
   ┌──────────────────────────────────────────────┐
   │         SSPATCH PRO — LICENSE REQUIRED       │
   │                                              │
   │ Enter your 16-character license key:         │
   │ [ SSP-7K4P-X92M-8QZT-4R7N ]                  │
   │                                              │
   │ [ ACTIVATE KEY ]     [ START 7-DAY TRIAL ]   │
   └──────────────────────────────────────────────┘
   ```
3. Enter your license key and tap **Activate Key**.
4. The plugin securely communicates with the license server via HTTPS, downloads a cryptographically signed token, and stores it in console `UserVars`.
5. You are ready to patch!

---

## 3. Patching Fixtures

1. In the grandMA3 **Fixture Sheet** or **Command Line**, select the fixtures you want to patch (e.g. `Fixture 101 Thru 110`).
2. Run **SSPatch Pro**.
3. In the dialog, enter the target:
   - **Universe** (e.g. `1`)
   - **Address** (e.g. `101`)
4. Tap **Patch Fixtures**.
5. SSPatch Pro traverses the subfixture hierarchy, eliminates duplicates, sorts the Fixture IDs numerically, builds the selection syntax (`101 Thru 110`), and executes:
   ```text
   Patch Fixture 101 Thru 110 "1.101"
   ```
6. The grandMA3 command line feedback confirms the patch.
