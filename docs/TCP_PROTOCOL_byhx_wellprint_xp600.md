# BYHX / Wellprint XP600 TCP Control Protocol Specification

## 1. Transport, Tooling & Session Architecture

* **Target:** `196.12.0.25:4000` (TCP)
* **Control Software:** ATools (`Print setup` & `Align` modules)
* **Reverse-Engineering Tooling:** **Wireshark** (GUI packet inspection & TCP stream analysis) + `tshark` (CLI payload extraction)
* **Session Pattern:** Short-lived sequential TCP connections (4 distinct TCP streams per `Save` operation).
* **Packet Framing:** Client commands are strictly **64 bytes** (`tcp.len == 64`). Server responses vary by command opcode (`765B`, `88B`, `418B`, `16B`).

### Transaction Sequence (ATools Read/Save Cycle)

| Step | Stream | Client -> Plotter (`64B`) | Plotter -> Client | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **1** | TCP #1 | `03 4b 00 00 ed b9 ...` | `765B` (`03 cc ...`) | Read main status, hardware IDs & full config state |
| **2** | TCP #2 | `07 4b 00 00 ed ab 03 ...` | `88B` (`07 00 ...`) | Read secondary system/carriage telemetry |
| **3** | TCP #3 | `cd 4b 00 00 00 00 ...` | `418B` (`cd 00 ...`) | Read calibration/alignment tables & ink/head parameters |
| **4** | TCP #4 | `07 4b 00 00 cd fe ...` | `16B` (`07 00 ...`) | **Write/Save configuration** + ACK confirmation |

## 2. Client Commands (`64 Bytes` Fixed Payload)

### 2.1 Probe / Read Commands (Streams #1–#3)

* **Stream #1 (`0x03 0x4b`):** `03 4b 00 00 ed b9 [24x 0x00] 65 [33x 0x00]`
* **Stream #2 (`0x07 0x4b`):** `07 4b 00 00 ed ab 03 [23x 0x00] 65 [33x 0x00]`
* **Stream #3 (`0xcd 0x4b`):** `cd 4b [62x 0x00]`

### 2.2 Write / Save Configuration Command (Stream #4, `0x07 0x4b`)

**Base Reference Hex (One-way, High, Speed1, Align=0):**

```text
00..15: 07 4b 00 00 cd fe 31 39 46 39 46 39 46 39 46 39
16..31: 31 39 31 39 00 00 00 00 00 00 00 00 00 00 00 00
32..47: 00 1c 40 b8 00 00 00 00 1c 1c 1c 1c 40 05 82 0a
48..63: 08 00 41 52 63 10 00 43 0a 05 00 00 10 00 00 fe
```

#### Decoded Byte Map (`64B` Save Frame)

| Offset (Dec) | Offset (Hex) | Size | Field / Parameter | Known Values & Semantics | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `0..1` | `0x00..0x01` | `2B` | Command Header | `07 4b` (Config Write / Sub-system `0x07`, Op `0x4b` `'K'`) | **Decoded** |
| `2..3` | `0x02..0x03` | `2B` | Padding / Reserved | `00 00` | Unknown |
| `4..5` | `0x04..0x05` | `2B` | Sub-opcode / Magic | `cd fe` (Distinguishes Write `07 4b` from Read `07 4b` `ed ab`) | **Decoded** |
| `6..19` | `0x06..0x13` | `14B` | ASCII/Config Block 1 | `31 39 46 39 46 39 46 39 46 39 31 39 31 39` (`"19F9F9F9F91919"`) | Unknown |
| `20..31` | `0x14..0x1f` | `12B` | Zero Block | `00` x 12 | Unknown |
| `32` | `0x20` | `1B` | `Hidi. / Bidi. Align` (Slot A) | `0x00` (`0`, linked to `Speed1`), `0x1c` (`28`, linked to `Speed2`) | **Decoded** |
| `33..35` | `0x21..0x23` | `3B` | Align / Calibration Consts | `1c 40 b8` (Static across tested speed/dir/soft changes) | Unknown |
| `36..39` | `0x24..0x27` | `4B` | `Hidi. / Bidi. Align` (Slots B–E) | `0x00` (`0`, `Speed1`) or `0x1c` (`28`, `Speed2`) across all 4 bytes | **Decoded** |
| `40..47` | `0x28..0x2f` | `8B` | Alignment / Step Params | `1c 1c 1c 1c 40 05 82 0a` (Static across tested changes) | Unknown |
| `48` | `0x30` | `1B` | **`Soft` (Smoothing)** | `0x0b`=`Close`, `0x0a`=`Open`, `0x09`=`Mid`, `0x08`=`High` | **Decoded** |
| `49` | `0x31` | `1B` | Separator / Reserved | `0x00` | Unknown |
| `50..52` | `0x32..0x34` | `3B` | Board Signature | `41 52 63` (ASCII `"ARc"`) | **Decoded** |
| `53..55` | `0x35..0x37` | `3B` | Flags / Delimiter | `10 00 43` (`0x43` = ASCII `'C'`) | Unknown |
| `56` | `0x38` | `1B` | **`Dirc` (Print Direction)** | `0x0a`=`One-way`, `0x0b`=`Bidi.` (LSB toggle: `10` vs `11`) | **Decoded** |
| `57` | `0x39` | `1B` | **`Speed`** | `0x05`=`Speed1`, `0x07`=`Speed2` | **Decoded** |
| `58..62` | `0x3a..0x3e` | `5B` | Tail Parameters | `00 00 10 00 00` | Unknown |
| `63` | `0x3f` | `1B` | Frame Terminator | `0xfe` (Static; no checksum recalculation needed for `0x20..0x39` edits) | **Decoded** |

## 3. Server Responses (Plotter -> Client)

### 3.1 Stream #4 ACK (`16 Bytes`)

* **Payload:** `07 00 00 00 00 00 00 00 ed 01 12 fe ef ab f7 b3`
* **Structure:**
  * `0x00`: `0x07` (Echoes command family `0x07`).
  * `0x01..0x07`: `00` x 7 (Status OK / No error).
  * `0x08..0x0b`: `ed 01 12 fe` (Ack/version token).
  * `0x0c..0x0f`: `ef ab f7 b3` (Universal 4-byte footer present across all server responses).

### 3.2 Stream #1 Full State Dump (`765 Bytes`)

* **Header:** `03 cc 00 aa 04 43 33 ...` | **Footer:** `... ef ab f7 b3` (`0x2f9..0x2fc`)
* **Observed Dynamic / State Offsets (Differ across captures):**
  * `0x07` (`7`): Reflects `Dirc` state (`0x0a` = `One-way`, `0x0b` = `Bidi.`).
  * `0x48` (`72`): Reflects `Soft` state (`0x08`..`0x0b`).
  * `0x55` (`85`), `0x5d` (`93`), `0x79` (`121`), `0x80..0x81` (`128..129`), `0xa8` (`168`): Dynamic telemetry/counters or echoed config mirrors.
  * `0x64..0x66` (`100..102`): Contains `"ARc"` (`41 52 63`) marker block matching offsets `44..55` of the `64B` Save Frame.
  * `0x23c..0x26b` (`572..619`): 48-byte volatile block (likely session nonce, timestamp, or encrypted/rolling status).
  * `0x2f5..0x2f8` (`757..760`): 4-byte trailing variable field (likely CRC32 or session counter before `ef ab f7 b3`).

### 3.3 Stream #2 Telemetry (`88 Bytes`)

* **Header:** `07 00 00 00 ed ab ...` | **Footer:** `... ef ab f7 b3`
* **Features:** Contains `"ARc"` marker (`0x41 0x52 0x63` at `0x12..0x14`) and static hardware/timer limits (`e8 03 48 f4` = `1000` / `-2999` LE int16s). Static across `Dirc`/`Soft`/`Speed` changes.

### 3.4 Stream #3 Calibration / Lookup Table (`418 Bytes`)

* **Header:** `cd 00 00 00 00 00 ...` | **Footer:** `... ef ab f7 b3`
* **Features:** Structured array of 12-byte/16-byte records (`0x81..0x88`, `0x41..0x54`, `0xe1..0xf5`). Static across `Print setup` changes; likely stores nozzle/channel voltages, waveform IDs, or step calibration tables.

## 4. Undecoded Targets & Next Reverse-Engineering Steps

### Priority Unknowns in `64B` Write Frame (`07 4b ... cd fe`)

1. **Offsets `0x06..0x13` (`"19F9F9F9F91919"`):** Identify which UI fields in `Print setup` or `Align` modify this ASCII-encoded hex/table string (candidates: `Pass` count, `Feather` / `Eclosion` mode, `Color` bar, or `Margin`).
2. **Offsets `0x20` vs `0x24..0x27`:** Isolate individual `Align` inputs (e.g., change `Bidi. Align` without changing `Speed`, or change `Left/Right` head offsets) to map each of the 5 bytes (`0x20`, `0x24`, `0x25`, `0x26`, `0x27`) to its exact UI control.
3. **Offsets `0x28..0x2f` (`1c 1c 1c 1c 40 05 82 0a`):** Test `Step` / `Feed` calibration and `X/Y` origin/speed parameters to see if they mutate this block.
4. **Offsets `0x3a..0x3e` (`00 00 10 00 00`):** Test `Auto Clean`, `Flash`, `Media Width`, or `Dry Time` toggles.

### Priority Unknowns in Server Responses

1. **Stream #1 (`765B`) Mirroring:** Confirm whether `765B` serves as the authoritative source to construct a fresh `64B` Save Frame dynamically (avoiding hardcoded templates).
2. **Stream #1 Trailing 4 Bytes (`0x2f5..0x2f8`):** Verify checksum algorithm (CRC32/Sum32) preceding `ef ab f7 b3`.

### Recommended Wireshark Capture Workflow for New Parameters

1. **Wireshark Display Filter:** `tcp.port == 4000 && tcp.len > 0`
2. **CLI Export (`tshark` from Wireshark suite):**

```bash
tshark -r capture.pcapng -Y "tcp.port == 4000 && tcp.len > 0" -T fields -e frame.number -e ip.src -e ip.dst -e tcp.len -e tcp.payload
```

3. **Protocol:** Change **1 UI parameter per Wireshark capture**, click `Save` in ATools, export the `.pcapng` payloads, and diff Frame `#34` (`64B`) against the baseline hex.