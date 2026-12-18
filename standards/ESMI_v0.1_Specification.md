# Endorys Standardized Metrology Interface (ESMI v0.1)
**Open Data Schema for Hardware-Gated Curved-Surface Ultrasonic Metrology**
*Published by Endorys (UDYAM-KR-03-0786660) | Aligned with Published Indian Patent Application IN 202641134091 A1*

## 1. Purpose & Scope
ESMI v0.1 defines a vendor-neutral telemetry and trace encapsulation schema required **prior to acoustic image reconstruction or quantitative material inference**. While proprietary compensation kernels and sensor fusion weights remain closed-source, any acquisition front-end claiming ESMI v0.1 compliance must emit verifiable pre-reconstruction geometry and contact qualification records per pulse-repetition interval (PRI).

## 2. Mandatory Pre-Reconstruction Record Fields (`esmi_trace_header`)
1. `trace_uuid` (string, UUIDv4): Unique trace identifier.
2. `tx_rx_pair_id` (array[int, int]): Active transmit and receive element indices.
3. `timestamp_ns` (uint64): Hardware clock timestamp at excitation trigger.
4. `geometry_pose_3d` (object): Real-time 3D element coordinates `(x, y, z)` and local surface radius estimate `R_mm` derived from kinematic displacement links.
5. `seating_gate_flags` (object): Boolean hardware verification flags (`capacitive_contact_ok`, `inertial_motion_gate_ok`, `acoustic_impedance_gate_ok`).
6. `gate_verdict` (enum: `ACCEPT` | `REJECT_MOTION` | `REJECT_AIRGAP` | `REJECT_GEOMETRY`): Mandatory pre-reconstruction hardware gate decision.

## 3. Compliance Rule
Downstream beamformers and diagnostic/NDT classifiers **must discard or quarantine** any trace where `gate_verdict != "ACCEPT"`.
