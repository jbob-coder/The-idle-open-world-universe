#!/usr/bin/env python3
"""Bind menu and Status diagnostics to the exact tested review APK, not a release."""
import argparse
import hashlib
import json
import math
import re
from pathlib import Path

DEVICE = "Android emulator 1080x2340 @440dpi"
HOME = {"Character", "Attributes", "Abilities", "Development", "Field Mastery",
        "Public Standing", "Finances & Employment"}
GROUPS = {
    "Physical": "Strength|Agility|Endurance|Movement speed|Durability|Dexterity|Flexibility|Coordination|Balance|Recovery",
    "Mental": "Intelligence|Perception|Willpower|Awareness|Composure|Memory|Concentration|Reasoning|Creativity|Adaptability",
    "Social": "Charisma|Persuasion|Empathy|Leadership|Deception|Intimidation|Negotiation|Social awareness",
}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def exact_labels(values, expected):
    return (isinstance(values, list) and all(isinstance(v, str) for v in values)
            and len(values) == len(expected) and set(values) == expected)


def combine(menu, status, commit, apk_hash):
    require(re.fullmatch(r"[0-9a-f]{40}", commit), "Invalid source commit")
    require(re.fullmatch(r"[0-9a-f]{64}", apk_hash), "Invalid APK digest")
    require(menu.get("result") == "pass" and menu.get("device") == DEVICE,
            "Menu diagnostic missing or failed")
    require(status.get("result") == "structural-interactions-passed"
            and status.get("device") == DEVICE, "Status diagnostic missing or failed")
    require(exact_labels(status.get("home_entries"), HOME), "Incomplete home routes")
    groups = status.get("attributes")
    require(isinstance(groups, dict) and set(groups) == set(GROUPS), "Wrong attribute groups")
    for group, labels in GROUPS.items():
        expected = {label + ", attribute unavailable" for label in labels.split("|")}
        require(exact_labels(groups[group], expected), "Incomplete attributes: " + group)
    density = status.get("home_density", {})
    gap = density.get("heading_to_first_target_dp")
    require(type(gap) in (int, float) and math.isfinite(gap) and 0 <= gap <= 180,
            "Home density gap out of range")
    visible = density.get("complete_visible_entries")
    require(isinstance(visible, list) and all(isinstance(v, str) for v in visible)
            and 6 <= len(visible) <= 7 and len(set(visible)) == len(visible)
            and set(visible) <= HOME, "Insufficient distinct complete visible entries")
    require(status.get("allocation") == "disabled: authoritative state unavailable",
            "Unexpected allocation authority")
    require(status.get("category_retention") == "passed", "Category remount check missing")
    require(status.get("story_anchor_and_state") == "passed", "Story anchor/state check missing")
    require(status.get("phone_caller_return") == "passed", "Phone caller Return check missing")
    for field in ("age_free_creation", "v4_clean_reopen", "v4_committed_practice"):
        require(status.get(field) == "passed", "Missing V4 Android check: " + field)
    require(status.get("reference_visual_acceptance") == "pending independent comparison"
            and status.get("release") == "not approved", "Unsupported acceptance claim")
    return {"result": "review-diagnostics-passed", "source_commit": commit,
            "tested_apk_sha256": apk_hash, "device": DEVICE,
            "menu": menu, "status": status, "reference_visual_acceptance": "pending",
            "physical_device_acceptance": "pending", "release": "not approved"}


def verify(root, apk, expected_commit):
    commit = (root / "source-commit.txt").read_text().strip()
    require(commit == expected_commit, "Diagnostic source commit mismatch")
    recorded = (root / "tested-apk.sha256").read_text().split()[0]
    with apk.open("rb") as f:
        actual = hashlib.file_digest(f, "sha256").hexdigest()
    require(recorded == actual, "Diagnostic APK digest mismatch")
    menu = json.loads((root / "result.json").read_text())
    status = json.loads((root / "status" / "result.json").read_text())
    return combine(menu, status, commit, actual)


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--root", required=True, type=Path)
    p.add_argument("--apk", required=True, type=Path)
    p.add_argument("--commit", required=True)
    p.add_argument("--output", required=True, type=Path)
    args = p.parse_args()
    result = verify(args.root, args.apk, args.commit)
    args.output.write_text(json.dumps(result, indent=2) + "\n")
