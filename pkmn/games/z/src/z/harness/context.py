import json
import logging
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from pydantic import BaseModel

log = logging.getLogger("harness.context")

UNKNOWN_LOG = "unknown_contexts.jsonl"
FRAME = re.compile(r"^(?P<section>\d{3}:[^:]+):(?P<line>\d+)(?::in `(?P<method>[^']*)')?$")
PASS = "pass"
OVERWORLD = "overworld"
EVENT = "event"
UNKNOWN = "unknown"


@dataclass(frozen=True)
class Rule:
    section: str
    method: str
    context: str
    screen: str | None = None
    under: tuple[str, str] | None = None


TABLE: tuple[Rule, ...] = (
    Rule("061:Transitions", "_update_eye", PASS),
    Rule("196:Lente de la Verdad", "trainer_detection_update", PASS),
    Rule("207:Barras Entrenador", "fast_forward_update", PASS),
    Rule("228:TurboNuevo", "_old_update_turbo", PASS),
    Rule("228:TurboNuevo", "_update_poke_animado", PASS),
    Rule("245:MostrarInicial", "update", PASS),
    Rule("087:PokeBattle_Scene", "pbGraphicsUpdate", PASS),
    Rule("056:Scene_Map", "main", OVERWORLD),
    Rule("038:Interpreter", "update", EVENT),
    Rule("052:Messages", "z_bridge_message_display", "message"),
    Rule("238:Zoom", "z_bridge_show_commands", "choice"),
    Rule("052:Messages", "z_bridge_choose_number", "number"),
    Rule("179:Titulo", "update", "menu", "title"),
    Rule("141:PScreen_Load", "pbChoose", "menu", "load"),
    Rule("206:Menu Mejorado", "update", "menu", "pause", ("206:Menu Mejorado", "pbPauseMenu")),
    Rule(
        "206:Menu Mejorado",
        "z_submit_update",
        "menu",
        "pause",
        ("206:Menu Mejorado", "pbPauseMenu"),
    ),
    Rule("135:PScreen_Bag", "pbChooseItem", "menu", "bag"),
    Rule("098:PField_Field", "pbScrollMap", "menu", "shop", ("149:PScreen_Mart", "pbPokemonMart")),
    Rule("149:PScreen_Mart", "pbChooseBuyItem", "menu", "shop"),
    Rule(
        "133:PScreen_Party",
        "pbChoosePokemon",
        "battle_switch",
        under=("087:PokeBattle_Scene", "z_bridge_switch"),
    ),
    Rule(
        "133:PScreen_Party",
        "z_nuzlocke_choose_pokemon",
        "battle_switch",
        under=("087:PokeBattle_Scene", "z_bridge_switch"),
    ),
    Rule("133:PScreen_Party", "pbChoosePokemon", "menu", "party"),
    Rule("133:PScreen_Party", "z_nuzlocke_choose_pokemon", "menu", "party"),
    Rule("133:PScreen_Party", "pbShowCommands", "menu", "party_commands"),
    Rule("087:PokeBattle_Scene", "z_bridge_command_menu_ex", "battle_command"),
    Rule("087:PokeBattle_Scene", "z_bridge_fight_menu", "battle_fight"),
    Rule("087:PokeBattle_Scene", "z_bridge_choose_target", "battle_target"),
    Rule("232:Objetos Batalla", "z_bridge_item_menu", "battle_bag"),
    Rule("232:Objetos Batalla", "useItem?", "battle_bag"),
    Rule("087:PokeBattle_Scene", "z_bridge_display_message", "message"),
    Rule("087:PokeBattle_Scene", "z_bridge_display_paused_message", "message"),
    Rule("087:PokeBattle_Scene", "z_bridge_battle_commands", "choice"),
    Rule("254:Main", "mainFunctionDebug", "transition"),
    Rule("061:Transitions", "transition", "transition"),
    Rule("050:SpriteWindow", "pbSetSpritesToColor", "transition"),
    Rule("050:SpriteWindow", "pbFadeOutIn", "transition"),
    Rule("190:Transiciones", "pbBattleAnimation", "transition"),
    Rule("179:Titulo", "wait", "transition"),
    Rule("098:PField_Field", "pbWait_updater", "transition"),
    Rule("098:PField_Field", "pbJumpToward", "transition"),
    Rule("098:PField_Field", "pbMoveTowardPlayer", "transition"),
    Rule("098:PField_Field", "pbSlideOnIce", "transition"),
    Rule("171:PSystem_Utilities NUEVO", "pbExclaim", "transition"),
    Rule("232:Objetos Batalla", "show", "transition"),
    Rule("232:Objetos Batalla", "hide", "transition"),
    Rule("087:PokeBattle_Scene", "pbStartBattle", "transition"),
    Rule("087:PokeBattle_Scene", "pbSendOut", "transition"),
    Rule("087:PokeBattle_Scene", "pbBeginAttackPhase", "transition"),
    Rule("087:PokeBattle_Scene", "pbAnimationCore", "transition"),
    Rule("087:PokeBattle_Scene", "pbDamageAnimation", "transition"),
    Rule("087:PokeBattle_Scene", "pbShowDamageNumber", "transition"),
    Rule("087:PokeBattle_Scene", "pbFainted", "transition"),
)


class Context(BaseModel):
    name: str
    screen: str | None
    frame: str | None
    payloads: list[dict[str, Any]]


def frame_key(frame: str) -> tuple[str, str] | None:
    match = FRAME.match(frame)
    if match is None:
        return None
    return match["section"], match["method"] or ""


def rule_for(frames: list[str], index: int) -> Rule | None:
    key = frame_key(frames[index])
    if key is None:
        return None
    outer = {frame_key(frame) for frame in frames[index + 1 :]}
    for rule in TABLE:
        if (rule.section, rule.method) == key and (rule.under is None or rule.under in outer):
            return rule
    return None


def classify(
    frames: list[str], payloads: list[dict[str, Any]], interpreter_running: bool
) -> Context:
    for index, frame in enumerate(frames):
        rule = rule_for(frames, index)
        if rule is None:
            return Context(name=UNKNOWN, screen=None, frame=frame, payloads=payloads)
        if rule.context == PASS:
            continue
        name = EVENT if rule.context == OVERWORLD and interpreter_running else rule.context
        return Context(name=name, screen=rule.screen, frame=frame, payloads=payloads)
    return Context(name=UNKNOWN, screen=None, frame=None, payloads=payloads)


def log_unknown(session_dir: Path, tick: int, frames: list[str]) -> None:
    log.warning("unknown context at tick %d; call stack:\n  %s", tick, "\n  ".join(frames))
    with (session_dir / UNKNOWN_LOG).open("a", encoding="utf-8") as file:
        file.write(json.dumps({"tick": tick, "frames": frames}, ensure_ascii=False) + "\n")
