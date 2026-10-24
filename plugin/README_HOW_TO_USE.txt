================================================================================
SSPatch Pro — Advanced Fixture Patching Plugin for grandMA3
Version: 1.0.1 (Production Release)
Author: SSPatch Pro Licensing Systems
Website: https://sspatch-pro-fxx1.onrender.com
================================================================================

TABLE OF CONTENTS
-----------------
1. Product Overview & Key Features
2. System Requirements & Compatibility
3. grandMA3 Installation Guide (USB & onPC)
4. License Activation & Offline Operation
5. How to Use SSPatch Pro (Step-by-Step Patching)
6. Troubleshooting & Error Code Dictionary (Including Line 52 Fix)
7. Customer Support & Contact

================================================================================
1. PRODUCT OVERVIEW & KEY FEATURES
================================================================================
SSPatch Pro is an enterprise-grade fixture patching tool designed specifically
for grandMA3 lighting consoles and grandMA3 onPC (Windows & macOS).

Key Features:
- Rapid Multi-Fixture Patching: Patch dozens of fixtures with custom gaps in seconds.
- Intelligent Universe Overflow: Automatically shifts to the next universe when
  channels exceed 512, avoiding patch collisions.
- Multi-Instance Support: Seamless handling of complex multi-cell fixtures
  (e.g., JDC1, ColorForce II, Titan Tubes, Strobe arrays).
- Cryptographically Secure Licensing: Hardware-bound HMAC-SHA256 tokens with
  7-day offline grace period for air-gapped venue networks.
- Two Deployment Modes: Choose between standalone all-in-one XML or modular XML+Lua.

================================================================================
2. SYSTEM REQUIREMENTS & COMPATIBILITY
================================================================================
- grandMA3 Console Software: v1.9.x, v2.0.x, v2.1.x, v2.2.x, v2.3.x, v2.4.x+
- Supported Hardware:
  * grandMA3 Full-size, Light, Compact, Compact XT
  * grandMA3 Processing Unit (PU M, PU L, PU XL)
  * grandMA3 onPC (Windows 10/11 64-bit, macOS 12+)
  * grandMA3 onPC Command Wing & fader wings
- USB Drive: Formatted as FAT32 or exFAT.

================================================================================
3. GRANDMA3 INSTALLATION GUIDE
================================================================================
Option A: Standalone XML (Recommended - Single File)
---------------------------------------------------
1. Download 'SSPatchPro_standalone.xml'.
2. Copy it to your USB drive into:
   USB:\grandMA3\gma3_library\datapools\plugins\
   
Option B: Modular XML + Lua Bundle
----------------------------------
1. Download both 'SSPatchPro.xml' and 'SSPatchPro.lua'.
2. Copy BOTH files to your USB drive into:
   USB:\grandMA3\gma3_library\datapools\plugins\

Importing into grandMA3 Console or onPC:
----------------------------------------
1. Insert your USB stick into the grandMA3 console (or onPC computer).
2. Open a blank pool window: tap an empty area -> "Add Window" -> "Pools" -> "Plugins".
3. Right-click or Edit an empty plugin tile (e.g., Plugin 1).
4. Tap the 'Import' button located in the bottom action bar.
5. In the drive selector (top right), select your USB drive (Drive 2 or 3).
6. Select 'SSPatch Pro' from the list and tap 'Import'.
7. Close the editor. The plugin icon is now ready in your Plugin Pool!

Command Line Alternative:
-------------------------
Run in command line:
  SelectDrive 2
  Import Plugin "SSPatchPro_standalone.xml" At Plugin 1

================================================================================
4. LICENSE ACTIVATION & OFFLINE OPERATION
================================================================================
Activating Your License:
1. Tap the SSPatch Pro plugin pool tile.
2. The SSPatch Pro dialog will appear.
3. If unactivated, enter your commercial key:
   Example: SSP-7K4P-X92M-8QZT-4R7N
4. Tap 'Activate Console'.
5. Once verified, a cryptographically signed token is stored on the console.

Offline Operation:
- Once activated, your grandMA3 console retains a 7-day offline grace period.
- No continuous internet connection is required during showtime or touring.
- When connected back to a production network with internet, the token refreshes
  automatically in the background.

================================================================================
5. HOW TO USE SSPATCH PRO
================================================================================
1. In grandMA3, select your fixtures:
   Example: Fixture 101 Thru 124 Please
2. Tap the SSPatch Pro tile (or type: Plugin "SSPatch Pro").
3. Set your Patch Parameters:
   - Start Universe (e.g. 1)
   - Start Address (e.g. 1)
   - Offset / Gap (e.g. 0 for back-to-back, or 10 for spacing)
4. Review the Patch Preview table.
5. Tap 'Apply Patch'. The fixtures are instantly patched in grandMA3 live patch!

================================================================================
6. TROUBLESHOOTING & ERROR CODES
================================================================================
Q: Error "Line 52: attempt to perform arithmetic on a nil value"?
A: This issue was caused by URL-safe Base64 padding normalization in older
   versions. In SSPatch Pro v1.0.1+, this has been completely resolved with
   a custom RFC-4648 URL-safe decoder. Simply download the updated
   'SSPatchPro_standalone.xml' from the Customer Portal.

Q: Plugin does not show in the grandMA3 Import window?
A: Ensure your USB stick is formatted as FAT32, and the files are located in:
   <USB>:\grandMA3\gma3_library\datapools\plugins\
   Do not place them in subfolders.

Q: "Maximum activations reached (409)"?
A: Log into the SSPatch Pro Customer Portal using your license key or email.
   Go to 'Connected Consoles' and click 'Deactivate Console' to free up the seat.

================================================================================
7. CUSTOMER SUPPORT
================================================================================
Portal URL: https://sspatch-pro-fxx1.onrender.com/
Support Email: support@sspatchpro.com
Emergency Touring Hotline: +1 (800) 555-MA3-PRO
Community Forum: https://forum.malighting.com
================================================================================
