#!/usr/bin/env python3
"""Exercise the consolidated P02 app on a disposable Android emulator.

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

PACKAGE = "com.godseed.p02review"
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


def story_clock(tree):
    labels = {n.get("text") for n in tree.iter("node") if n.get("package")==PACKAGE
              and re.fullmatch(r"\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}", n.get("text",""))}
    menu.require(len(labels)==1,"Expected one fictional date/time in Story")
    button(tree,"Status")
    return datetime.fromisoformat(next(iter(labels)))


def require_story_clock(tree, expected):
    menu.require(story_clock(tree)==expected,"Unexpected fictional clock after selection/commit/reopen")
    return tree



def pid():
    try: return menu.adb("shell","pidof",PACKAGE).strip()
    except Exception: return ""

def require_exit():
    for _ in range(12):
        raw=menu.adb("shell","dumpsys","activity","activities")
        lines=[l for l in raw.splitlines() if "mResumedActivity" in l or "topResumedActivity" in l]
        if lines and all(PACKAGE not in l for l in lines): return
        time.sleep(1)
    raise AssertionError("Normal Exit did not leave P02")

def main(out):
    out.mkdir(parents=True,exist_ok=True)
    menu.adb("shell","am","start","-W","-n",PACKAGE+"/.MainActivity")
    press(out,"00-settings","SETTINGS")
    press(out,"00-size-24","24")
    press(out,"00-alignment","Text alignment: Justified")
    locate(out,"00-left","Text alignment: Left")
    press(out,"00-motion","Menu animation: On")
    locate(out,"00-motion-off","Menu animation: Off")
    press(out,"00-back","Back")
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

    story,_=capture(out,"25-story")
    menu.require(bool(matching(story,"Apartment B2")),"World location missing")
    before=story_clock(story)
    press(out,"26-select-wait","Wait here",True)
    menu.wait_for(out,"27-selection-no-time",lambda t,i:require_story_clock(t,before))
    press(out,"28-commit-wait","Continue",True)
    expected=before+timedelta(seconds=5)
    menu.wait_for(out,"29-committed-clock",lambda t,i:require_story_clock(t,expected))
    press(out,"30-status","Status")
    locate(out,"31-status-home","CHARACTER STATUS",kind="text")
    locate(out,"32-identity","Review Character",kind="text")
    menu.adb("shell","input","keyevent","KEYCODE_BACK")
    menu.wait_for(out,"33-story-restored",lambda t,i:require_story_clock(t,expected))
    press(out,"34-phone","Phone")
    tree,_=capture(out,"35-phone")
    names=[n.get("content-desc","") for n in tree.iter("node") if n.get("package")==PACKAGE and n.get("class")=="android.widget.Button"]
    candidates=[x for x in names if x.startswith("StreetHop,")]
    menu.require(len(candidates)==1,"Expected one StreetHop target: "+str(names))
    press(out,"36-streethop",candidates[0],True)
    tree,_=capture(out,"37-text-navigation")
    active=[n for n in matching(tree,"Continue") if n.get("enabled")=="true" and n.get("clickable")=="true"]
    menu.require(not active,"Second movement submit exposed")
    menu.adb("shell","input","keyevent","KEYCODE_BACK")
    menu.adb("shell","input","keyevent","KEYCODE_BACK")
    menu.wait_for(out,"38-return-story",lambda t,i:require_story_clock(t,expected))
    press(out,"39-menu","Menu")
    locate(out,"40-continue","CONTINUE")
    first=pid()
    press(out,"41-normal-exit","EXIT");require_exit()
    menu.adb("shell","am","start","-W","-n",PACKAGE+"/.MainActivity")
    second=pid()
    press(out,"42-reopen-continue","CONTINUE")
    reopened=menu.wait_for(out,"43-reopened-clock",lambda t,i:require_story_clock(t,expected))
    menu.require(bool(matching(reopened,"Review Character")) and bool(matching(reopened,"Apartment B2")),"Identity/location lost")
    press(out,"44-menu","Menu")
    press(out,"45-settings","SETTINGS")
    locate(out,"46-retained-alignment","Text alignment: Left")
    locate(out,"47-retained-motion","Menu animation: Off")
    tree,_=capture(out,"48-retained-size")
    selected=[n for n in matching(tree,"24") if n.get("class")=="android.widget.Button" and n.get("selected")=="true"]
    menu.require(bool(selected),"Selected text size not retained")
    press(out,"49-back","Back")
    press(out,"50-final-exit","EXIT");require_exit()
    result={"result":"passed","package":PACKAGE,"age_free_creation":True,"settings_retained":True,"selection_time_unchanged":True,"committed_seconds":5,"reopen_time":expected.isoformat(),"status_and_text_navigation":True,"normal_exit":True,"pid_before_exit":first,"pid_after_relaunch":second,"process_restart_observed":bool(first and second and first!=second),"release":"not approved"}
    (out/"result.json").write_text(json.dumps(result,indent=2)+"\n")
    print(json.dumps(result))

if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--output",required=True,type=Path);main(p.parse_args().output)
