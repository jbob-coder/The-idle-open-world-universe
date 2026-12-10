#!/usr/bin/env python3
"""Exercise actual approved Status routes on the disposable UI-03 Android APK.

No injected UI, save writes outside the app, or simulated world values. This is
a structural/interaction diagnostic gate; exact art comparison remains separate.
"""
import argparse
import json
import time
import re
from datetime import datetime, timedelta
from pathlib import Path

import check_menu_render as menu

PACKAGE = "com.godseed.ui03v4review"
menu.PACKAGE = PACKAGE
DENSITY = 2.75
GROUPS = {
    "Physical": ["Strength", "Agility", "Endurance", "Movement speed", "Durability",
                 "Dexterity", "Flexibility", "Coordination", "Balance", "Recovery"],
    "Mental": ["Intelligence", "Perception", "Willpower", "Awareness", "Composure",
               "Memory", "Concentration", "Reasoning", "Creativity", "Adaptability"],
    "Social": ["Charisma", "Persuasion", "Empathy", "Leadership", "Deception",
               "Intimidation", "Negotiation", "Social awareness"],
}
HOME = ["Character", "Attributes", "Abilities", "Development", "Field Mastery",
        "Public Standing", "Finances & Employment"]


def matching(tree, label):
    return [n for n in tree.iter("node") if n.get("package") == PACKAGE and
            (n.get("text") == label or n.get("content-desc") == label)]


def button(tree, label):
    return menu.find_button(tree, label)


def capture(out, name):
    tree, screen = menu.capture(out, name)
    menu.require(screen.size == (1080, 2340), "Unexpected Android display geometry")
    menu.require(any(n.get("package") == PACKAGE for n in tree.iter("node")),
                 "Review app is not foreground")
    return tree, screen


def swipe(up=True):
    menu.adb("shell", "input", "swipe", "540", "1880" if up else "700",
             "540", "700" if up else "1880", "350")
    time.sleep(0.25)


def locate(out, name, label, kind="button", scrolling=False):
    last = None
    for attempt in range(12):
        try:
            tree, screen = capture(out, name)
            if kind == "button":
                node = button(tree, label)
            elif kind == "edit":
                nodes = [n for n in matching(tree, label) if n.get("class") == "android.widget.EditText"]
                menu.require(len(nodes) == 1, "Expected one native input: "+label)
                node = nodes[0]
            else:
                nodes = matching(tree, label)
                menu.require(bool(nodes), "Missing "+label)
                node = nodes[0]
            return menu.bounds(node)
        except AssertionError as exc:
            last = exc
            if scrolling and attempt >= 1:
                swipe()
            else:
                time.sleep(0.6)
    raise AssertionError(name+": "+str(last))


def press(out, name, label, scrolling=False):
    menu.tap(locate(out, name, label, scrolling=scrolling))


def enter(out, name, label, value):
    menu.tap(locate(out, name, label, kind="edit"))
    menu.adb("shell", "input", "text", value)
    menu.adb("shell", "input", "keyevent", "KEYCODE_BACK")
    time.sleep(0.3)


def require_button_geometry(tree, labels):
    boxes = []
    for label in labels:
        rect = menu.bounds(button(tree, label))
        menu.require(menu.contains((0, 0, 1080, 2340), rect), label+" outside screen")
        menu.require(rect[3]-rect[1] >= 48*DENSITY-3, label+" too short")
        boxes.append(rect)
    for i, a in enumerate(boxes):
        for b in boxes[i+1:]:
            menu.require(min(a[2],b[2]) <= max(a[0],b[0]) or
                         min(a[3],b[3]) <= max(a[1],b[1]), "Overlapping controls")
    return boxes


def require_modal_isolation(tree):
    # Keep the uniqueness gate: the original real XML contained both the
    # Story and Status Phone/Menu buttons, not merely non-clickable labels.
    for label in ("Status home", "Phone", "Menu"):
        button(tree, label)
    for label in ("Status", "Prepare for work", "Check your phone",
                  "Practice an ability", "Skip tutorial", "Continue"):
        active = [n for n in matching(tree, label)
                  if n.get("class") == "android.widget.Button"
                  and n.get("enabled") == "true" and n.get("clickable") == "true"]
        menu.require(not active, "Underlying story action exposed: "+label)


def require_status_hud(tree, detail):
    require_modal_isolation(tree)
    boxes = require_button_geometry(tree, ["Status home", "Phone", "Menu"])
    widths = [b[2]-b[0] for b in boxes]
    menu.require(max(b[1] for b in boxes)-min(b[1] for b in boxes) <= 4,
                 "HUD controls not aligned in one row")
    if detail:
        menu.require(min(widths) >= 80*DENSITY-3, "Detail HUD incorrectly uses compact controls")
        menu.require(max(widths)-min(widths) <= 4, "Detail HUD buttons not equal width")
        menu.require(boxes[-1][2]-boxes[0][0] >= 0.75*1080,
                     "Detail HUD controls do not occupy the reference row")
    else:
        menu.require(all(abs(w-48*DENSITY)<=4 for w in widths),
                     "Home HUD should use compact controls")
    return boxes


def home_density_metrics(tree):
    # Compare real native bounds at the default 1080x2340 / 440 dpi profile.
    # An offscreen/clipped node is not a complete reachable touch target.
    heading = menu.bounds(menu.find(tree, "CHARACTER STATUS"))
    character = menu.bounds(button(tree, "Character"))
    complete = []
    for label in HOME:
        nodes = [n for n in matching(tree, label)
                 if n.get("class") == "android.widget.Button"
                 and n.get("enabled") == "true" and n.get("clickable") == "true"]
        menu.require(len(nodes) <= 1, "Duplicate home target: "+label)
        if nodes:
            rect = menu.bounds(nodes[0])
            if menu.contains((0, 0, 1080, 2340), rect) and rect[3]-rect[1] >= 48*DENSITY-3:
                complete.append(label)
    return {"heading_to_first_target_dp": (character[1]-heading[3])/DENSITY,
            "complete_visible_entries": complete}


def require_home_density(tree):
    metrics = home_density_metrics(tree)
    menu.require(metrics["heading_to_first_target_dp"] <= 180,
                 "Home identity summary consumes excessive vertical space: "+str(metrics))
    menu.require(len(metrics["complete_visible_entries"]) >= 6,
                 "Fewer than six complete home targets at the default profile: "+str(metrics))
    return metrics


def visible_label(tree, label):
    nodes = matching(tree, label)
    controls = [n for n in nodes if n.get("class") == "android.widget.Button"]
    candidates = controls or nodes
    for n in candidates:
        try:
            rect = menu.bounds(n)
        except AssertionError:
            continue
        if not menu.contains((0, 0, 1080, 2340), rect):
            continue
        if controls and (n.get("enabled") != "true" or n.get("clickable") != "true"
                         or rect[3]-rect[1] < 48*DENSITY-3):
            continue
        return True
    return False


def character_anchor(tree):
    # The page heading can be outside the viewport when a scroll offset is restored.
    # Use visible Character-specific fields and the enabled Return control instead.
    require_status_hud(tree, True)
    anchors = {label: menu.bounds(menu.find(tree, label))
               for label in ("Alias", "INJURIES", "STATUS EFFECTS")}
    anchors["RETURN"] = menu.bounds(button(tree, "RETURN"))
    menu.require(anchors["RETURN"][3]-anchors["RETURN"][1] >= 48*DENSITY-3,
                 "Character Return is not fully visible")
    return anchors


def require_character_anchor(tree, expected):
    actual = character_anchor(tree)
    for label, box in expected.items():
        menu.require(max(abs(i-j) for i, j in zip(box, actual[label])) <= 3,
                     "Character reading position changed: " + label)
    return actual["RETURN"]


def visit_all(out, prefix, labels):
    found = set()
    for attempt in range(15):
        tree, screen = capture(out, prefix+"-"+str(attempt))
        visible = [label for label in labels if visible_label(tree,label)]
        found.update(visible)
        if len(found) == len(labels):
            return sorted(found)
        swipe()
    raise AssertionError(prefix+" missing: "+str(sorted(set(labels)-found)))


def story_signature(tree):
    # Native visible text/button labels and bounds, including fictional clock,
    # location, and actual reading viewport. No screenshot similarity guess.
    # Use a sorted multiset rather than a label dictionary (child labels may repeat).
    rows = []
    for n in tree.iter("node"):
        if n.get("package") != PACKAGE or n.get("class") not in (
                "android.widget.TextView", "android.widget.Button"):
            continue
        label = n.get("content-desc") or n.get("text")
        if not label:
            continue
        rect = menu.bounds(n)
        rows.append((n.get("class"), label, n.get("enabled"), rect))
    return sorted(rows)


def require_story_unchanged(before, after):
    a, b = story_signature(before), story_signature(after)
    menu.require(bool(a) and len(a) == len(b), "Story visible node count changed")
    for x, y in zip(a, b):
        menu.require(x[:3] == y[:3], "Story content or action state changed")
        menu.require(max(abs(i-j) for i, j in zip(x[3], y[3])) <= 3,
                     "Story reading anchor moved: " + x[1][:100])


def story_clock(tree):
    labels = {n.get("text") for n in tree.iter("node") if n.get("package")==PACKAGE
              and re.fullmatch(r"\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}", n.get("text",""))}
    menu.require(len(labels)==1,"Expected one fictional date/time in Story")
    button(tree,"Status")
    return datetime.fromisoformat(next(iter(labels)))


def require_story_clock(tree, expected):
    menu.require(story_clock(tree)==expected,"Unexpected fictional clock after selection/commit/reopen")
    return tree


def require_practice_row(tree, label, expected):
    left=menu.bounds(menu.find(tree,label))
    candidates=[]
    for node in matching(tree,expected):
        try: rect=menu.bounds(node)
        except AssertionError: continue
        if rect[0]>=left[2]-3 and min(rect[3],left[3])>max(rect[1],left[1]):
            candidates.append(rect)
    menu.require(len(candidates)==1,"Missing or ambiguous committed practice row: "+label)
    return candidates[0]


def verify_v4_reopen(out, story):
    before=story_clock(story)
    press(out,"49-select-balance","Practise balance for one minute",True)
    menu.wait_for(out,"50-selection-clock",lambda tree,image:require_story_clock(tree,before))
    press(out,"51-commit-balance","Continue",True)
    expected=before+timedelta(minutes=1)
    menu.wait_for(out,"52-committed-clock",lambda tree,image:require_story_clock(tree,expected))
    press(out,"53-clean-menu","Menu")
    locate(out,"54-continue-enabled","CONTINUE")
    # Normal exit only. The controller has already closed the database/lease.
    press(out,"55-normal-exit","EXIT")
    menu.adb("shell","am","start","-W","-n",PACKAGE+"/.MainActivity")
    press(out,"56-reopen-continue","CONTINUE")
    reopened=menu.wait_for(out,"57-reopened-clock",lambda tree,image:require_story_clock(tree,expected))
    menu.require(bool(matching(reopened,"Review Character")) and bool(matching(reopened,"Apartment B2")),
                 "Reopen lost player identity/location")
    press(out,"58-reopened-status","Status")
    press(out,"59-reopened-attributes","Attributes",True)
    # New session memory resets to Physical; no gameplay state is reset.
    press(out,"60-expand-balance","Balance, attribute unavailable",True)
    locate(out,"61-recorded-practice","Completed sessions",kind="text",scrolling=True)
    menu.wait_for(out,"62-one-committed-session",lambda tree,image:require_practice_row(tree,"Completed sessions","1"))
    locate(out,"63-total-practice","Total practice",kind="text",scrolling=True)
    menu.wait_for(out,"64-one-minute",lambda tree,image:require_practice_row(tree,"Total practice","1 min"))
    # Release the actual owner before test teardown; no force-stop.
    press(out,"65-status-menu","Menu")
    locate(out,"66-final-continue","CONTINUE")
    press(out,"67-final-exit","EXIT")


def main(out):
    out.mkdir(parents=True, exist_ok=True)
    menu.adb("shell", "am", "start", "-W", "-n", PACKAGE+"/.MainActivity")
    # Actual primary New Game through age-free creation and the fresh-only V4 host.
    # Separate application package, disposable emulator; no owner save import.
    press(out,"01-new-game","NEW GAME")
    enter(out,"02-name","Name","Review%sCharacter")
    press(out,"03-name-next","CONTINUE →",True)
    alias_tree,_ = capture(out,"04-age-free-alias")
    menu.require(not matching(alias_tree,"Age"),"Age input exposed in fresh V4 creation")
    press(out,"06-no-alias","No alias")
    press(out,"07-background","Raised around machinery")
    press(out,"08-choose-background","Choose this background",True)
    press(out,"09-background-next","CONTINUE →",True)
    press(out,"10-mastery","Science and research · 0")
    for i in range(6):
        press(out,"11-mastery-add-"+str(i),"Add Scientific knowledge",True)
    press(out,"12-mastery-next","CONTINUE →",True)
    press(out,"13-alignment","Hero",True)
    press(out,"14-alignment-next","CONTINUE →",True)
    review_tree,_=capture(out,"14b-age-free-review")
    menu.require(not matching(review_tree,"Age"),"Age row exposed in V4 review")
    press(out,"15-start-preview","Start preview",True)

    # The intro has authored pages; never select a story action in place of an intro.
    for i in range(20):
        tree, _ = capture(out,"16-intro-"+str(i))
        if matching(tree,"Status"):
            button(tree,"Status")
            break
        if matching(tree,"Introduction"):
            press(out,"16-intro-continue-"+str(i),"Continue",True)
        else:
            time.sleep(1)
    else:
        raise AssertionError("Actual story did not open")
    story, _ = capture(out,"17-story-before")
    menu.require(bool(matching(story,"Apartment B2")), "Actual world location missing")
    # Exercise a real nonzero reading offset, not only the top of an empty list.
    initial_story = story
    swipe()
    story, _ = capture(out,"17b-story-scrolled")
    menu.require(story_signature(initial_story) != story_signature(story),
                 "Story fixture did not actually scroll")
    press(out,"18-open-status","Status")
    tree,_ = capture(out,"19-status-home")
    menu.require(bool(matching(tree,"CHARACTER STATUS")), "Wrong Status page")
    menu.require(bool(matching(tree,"Review Character")), "Saved identity not shown")
    require_button_geometry(tree,["Status home","Phone","Menu","Character","Attributes"])
    require_status_hud(tree, False)
    # Collect layout metrics now, but do not short-circuit the navigation suite.
    # The combined verifier still enforces the unchanged density requirement.
    home_metrics = home_density_metrics(tree)
    # Review all seven visible/reachable home entries, then return to top.
    seen_home=visit_all(out,"20-status-home-scroll",HOME)
    for _ in range(8): swipe(False)
    press(out,"21-character","Character")
    tree,_=capture(out,"22-character-top")
    menu.require(bool(matching(tree,"CHARACTER")) and bool(matching(tree,"Review Character")),
                 "Wrong Character detail or identity")
    require_status_hud(tree, True)
    visit_all(out,"23-character-scroll",["Alias","Species","Background","Occupation","Affiliation","Title","Declared path","Alignment","INJURIES","STATUS EFFECTS","RETURN"])
    expected_character_anchor = menu.wait_for(out, "23b-character-anchor", lambda tree, image: character_anchor(tree))
    menu.adb("shell","input","keyevent","KEYCODE_BACK")
    locate(out,"24-character-back","CHARACTER STATUS",kind="text")
    for _ in range(8): swipe(False)
    press(out,"25-attributes","Attributes")
    tree,_=capture(out,"26-attributes-top")
    menu.require(bool(matching(tree,"ATTRIBUTES")), "Wrong Attributes detail")
    require_status_hud(tree, True)
    allocate=matching(tree,"Allocate")
    menu.require(bool(allocate) and any(n.get("enabled")=="false" for n in allocate),
                 "Unconnected allocation must not be enabled")
    seen={}
    for group,names in GROUPS.items():
        if group!="Physical":
            for _ in range(8): swipe(False)
            press(out,"27-tab-"+group,group+" ("+str(len(names))+")")
        for _ in range(8): swipe(False)
        seen[group]=visit_all(out,"28-"+group,[x+", attribute unavailable" for x in names])
    for _ in range(8): swipe(False)
    press(out,"29-physical","Physical (10)")
    press(out,"30-expand","Strength, attribute unavailable",True)
    locate(out,"31-strength-description","Physical force; lifting, carrying, pushing and pulling.",kind="text",scrolling=True)
    # Select Mental, close Status entirely, then reopen through Story.
    # This deliberately remounts the modal; selected category must survive.
    for _ in range(8): swipe(False)
    press(out,"31b-mental","Mental (10)")
    locate(out,"31c-mental-initial","Intelligence, attribute unavailable",scrolling=True)
    menu.adb("shell","input","keyevent","KEYCODE_BACK")
    locate(out,"32-attributes-back","CHARACTER STATUS",kind="text")
    menu.adb("shell","input","keyevent","KEYCODE_BACK")
    story_after,_=capture(out,"33-story-return")
    button(story_after,"Status")
    require_story_unchanged(story, story_after)
    press(out,"34-status-reopen","Status")
    press(out,"35-attributes-reopen","Attributes",True)
    locate(out,"36-category-retained","Intelligence, attribute unavailable",scrolling=True)
    tree,_=capture(out,"37-mental-retained")
    menu.require(not matching(tree,"Strength, attribute unavailable"),"Physical category replaced remembered Mental")
    menu.adb("shell","input","keyevent","KEYCODE_BACK")
    menu.adb("shell","input","keyevent","KEYCODE_BACK")
    story_after,_=capture(out,"38-story-restored")
    menu.require(bool(matching(story_after,"Apartment B2")) and bool(matching(story_after,"Status")),
                 "Story caller not restored")
    button(story_after, "Status")
    button(story_after, "Phone")
    menu.require(not matching(story_after, "CHARACTER STATUS"), "Modal remains exposed after Back")
    require_story_unchanged(story, story_after)
    # Second caller path: Phone -> Status -> Character -> explicit Return twice.
    press(out,"39-phone-open","Phone")
    press(out,"40-phone-status","Status, Character status, Available",True)
    for _ in range(4): swipe(False)
    press(out,"41-phone-character","Character",True)
    restored_return = menu.wait_for(out, "42-phone-character-anchor",
        lambda tree, image: require_character_anchor(tree, expected_character_anchor))
    menu.tap(restored_return)
    locate(out,"44-status-from-character","CHARACTER STATUS",kind="text")
    press(out,"45-status-return-button","RETURN",True)
    locate(out,"46-phone-home-restored","Status, Character status, Available")
    press(out,"47-phone-back-to-story","Back to story")
    final_story,_=capture(out,"48-story-final")
    button(final_story,"Status")
    require_story_unchanged(story, final_story)
    verify_v4_reopen(out, final_story)
    # Store actual screenshots and accessibility trees. UI03 exact pixel fidelity
    # is NOT asserted from these interaction checks.
    (out/"result.json").write_text(json.dumps({
        "result":"structural-interactions-passed",
        "home_entries":seen_home, "home_density":home_metrics, "attributes":seen,
        "allocation":"disabled: authoritative state unavailable",
        "category_retention":"passed",
        "story_anchor_and_state":"passed", "phone_caller_return":"passed",
        "age_free_creation":"passed", "v4_clean_reopen":"passed", "v4_committed_practice":"passed",
        "reference_visual_acceptance":"pending independent comparison",
        "device":"Android emulator 1080x2340 @440dpi",
        "release":"not approved"
    },indent=2))
    print("Actual UI-03 structural interactions passed; density and final visual acceptance evaluated separately.")


if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--output",required=True,type=Path)
    main(p.parse_args().output)
