import colorsys
import io
from collections import Counter
from pathlib import Path

from PIL import Image

BATTLERS = "Graphics/Battlers"
ICONS = "Graphics/Icons"
CHARACTERS = "Graphics/Characters"
OFFICIAL_CHARACTER = "official_"
ANIL_POKEMON = "Graphics/Pokemon"
ANIL_FOLLOWERS = "Graphics/Characters/Followers"
ANIL_FEMALE = "_female"
OFFICIAL_LOOKS: dict[int, str] = {
    25: "PIKACHU",
    26: "RAICHU",
    46: "PARAS",
    47: "PARASECT",
    83: "FARFETCHD",
    104: "CUBONE",
    105: "MAROWAK",
    137: "PORYGON",
    233: "PORYGON2",
    263: "ZIGZAGOON",
    264: "LINOONE",
    320: "WAILMER",
    321: "WAILORD",
    329: "VIBRAVA",
    330: "FLYGON",
    399: "BIDOOF",
    400: "BIBAREL",
    401: "KRICKETOT",
    402: "KRICKETUNE",
    474: "PORYGONZ",
    492: "SHAYMIN",
    549: "LILLIGANT",
    562: "YAMASK",
    563: "COFAGRIGUS",
    576: "GOTHITELLE",
    577: "SOLOSIS",
    578: "DUOSION",
    579: "REUNICLUS",
    586: "SAWSBUCK",
    645: "LANDORUS",
    652: "CHESNAUGHT",
    655: "DELPHOX",
    657: "FROGADIER",
    658: "GRENINJA",
    713: "AVALUGG",
}
OFFICIAL_FORM_LOOKS: dict[tuple[int, int], str] = {
    (51, 1): "DUGTRIO",
    (492, 1): "SHAYMIN",
    (645, 1): "LANDORUS",
}
FEMALE_FORM_CHARACTERS = frozenset({"DUGTRIO"})
OFFICIAL_FEMALES = frozenset({"PIKACHU", "RAICHU", "BIDOOF", "BIBAREL", "KRICKETOT", "KRICKETUNE"})
OFFICIAL_FEMALE_ICONS = frozenset({"PIKACHU", "RAICHU"})
MINIOR = 774
CORE_FORMS = range(1, 8)
BRIGHT_FRONTS = {2: 8, 3: 9, 4: 10, 5: 11, 6: 12, 7: 13}
RED_FORM = 1
RED_SOURCE = 8
RED_HUE = 0.0
DARK_BACK = 1
BODY_SHADES = 4
CHROMATIC = 0.2

type Rgb = tuple[int, int, int]


class SpriteError(Exception):
    pass


def battler(name: str) -> str:
    return f"{BATTLERS}/{name}.png"


def front_name(form: int) -> str:
    return battler(f"{MINIOR}_{form}")


def back_name(form: int) -> str:
    return battler(f"{MINIOR}b_{form}")


def shipped_front(form: int) -> str:
    return battler(f"{MINIOR}s_{form}")


def shipped_back(form: int) -> str:
    return battler(f"{MINIOR}sb_{form}")


def chromatic(colour: Rgb) -> bool:
    return colorsys.rgb_to_hsv(*(channel / 255 for channel in colour))[1] >= CHROMATIC


def luminance(colour: Rgb) -> float:
    red, green, blue = colour
    return 0.299 * red + 0.587 * green + 0.114 * blue


def rgba(image: Image.Image) -> list[tuple[int, int, int, int]]:
    data = image.tobytes()
    return [(data[i], data[i + 1], data[i + 2], data[i + 3]) for i in range(0, len(data), 4)]


def palette(image: Image.Image) -> tuple[list[Rgb], list[Rgb]]:
    counts = Counter(
        (red, green, blue)
        for red, green, blue, alpha in rgba(image)
        if alpha and chromatic((red, green, blue))
    )
    ranked = [colour for colour, _ in counts.most_common()]
    if len(ranked) <= BODY_SHADES:
        raise SpriteError(f"{len(ranked)} body colours in a Minior strip, {BODY_SHADES + 1} wanted")
    body = sorted(ranked[:BODY_SHADES], key=luminance, reverse=True)
    return body, ranked[BODY_SHADES:]


def recolour(image: Image.Image, mapping: dict[Rgb, Rgb]) -> Image.Image:
    pixels = [
        (*mapping.get((red, green, blue), (red, green, blue)), alpha)
        for red, green, blue, alpha in rgba(image)
    ]
    return Image.frombytes(
        "RGBA", image.size, bytes(channel for pixel in pixels for channel in pixel)
    )


def to_red(colour: Rgb) -> Rgb:
    _, saturation, value = colorsys.rgb_to_hsv(*(channel / 255 for channel in colour))
    red, green, blue = colorsys.hsv_to_rgb(RED_HUE, saturation, value)
    return round(red * 255), round(green * 255), round(blue * 255)


def red_front(orange: Image.Image) -> Image.Image:
    body, sparkles = palette(orange)
    return recolour(orange, {colour: to_red(colour) for colour in [*body, *sparkles]})


def back_from(dark: Image.Image, front: Image.Image) -> Image.Image:
    dark_body, dark_sparkles = palette(dark)
    body, sparkles = palette(front)
    mapping = dict(zip(dark_body, body, strict=True))
    mapping.update({colour: sparkles[0] for colour in dark_sparkles})
    return recolour(dark, mapping)


def png(image: Image.Image) -> bytes:
    buffer = io.BytesIO()
    image.save(buffer, format="PNG")
    return buffer.getvalue()


def load(base: Path, name: str) -> Image.Image:
    path = base / name
    if not path.is_file():
        raise SpriteError(f"{path} is missing")
    return Image.open(path).convert("RGBA")


def minior_core_sprites(base: Path) -> dict[str, bytes]:
    fronts = {form: load(base, shipped_front(source)) for form, source in BRIGHT_FRONTS.items()}
    fronts[RED_FORM] = red_front(load(base, shipped_front(RED_SOURCE)))
    dark = load(base, shipped_back(DARK_BACK))
    sprites = {
        front_name(form): (base / shipped_front(source)).read_bytes()
        for form, source in BRIGHT_FRONTS.items()
    }
    sprites[front_name(RED_FORM)] = png(fronts[RED_FORM])
    for form in CORE_FORMS:
        sprites[back_name(form)] = png(back_from(dark, fronts[form]))
    return dict(sorted(sprites.items()))


def official_character(species: int, shiny: bool) -> str:
    return f"{CHARACTERS}/{OFFICIAL_CHARACTER}{species:03d}{'s' if shiny else ''}.png"


def anil_sprite(folder: str, name: str, *, shiny: bool = False, female: bool = False) -> str:
    return f"{folder}{' shiny' if shiny else ''}/{name}{ANIL_FEMALE if female else ''}.png"


def official_look_sources(species: int, name: str) -> dict[str, str]:
    sources: dict[str, str] = {}
    genders = [False, True] if name in OFFICIAL_FEMALES else [False]
    for female in genders:
        gender = "f" if female else ""
        for shiny in (False, True):
            tone = "s" if shiny else ""
            for side, folder in (("", "Front"), ("b", "Back")):
                sources[battler(f"{name}{gender}{tone}{side}")] = anil_sprite(
                    f"{ANIL_POKEMON}/{folder}", name, shiny=shiny, female=female
                )
            if not female or name in OFFICIAL_FEMALE_ICONS:
                sources[f"{ICONS}/icon{name}{gender}{tone}.png"] = anil_sprite(
                    f"{ANIL_POKEMON}/Icons", name, shiny=shiny, female=female
                )
    for shiny in (False, True):
        sources[official_character(species, shiny)] = anil_sprite(ANIL_FOLLOWERS, name, shiny=shiny)
    return sources


def official_form_sources(name: str, form: int) -> dict[str, str]:
    sources: dict[str, str] = {}
    source = f"{name}_{form}"
    for shiny in (False, True):
        tone = "s" if shiny else ""
        for side, folder in (("", "Front"), ("b", "Back")):
            sources[battler(f"{name}{tone}{side}_{form}")] = anil_sprite(
                f"{ANIL_POKEMON}/{folder}", source, shiny=shiny
            )
        sources[f"{ICONS}/icon{name}{tone}_{form}.png"] = anil_sprite(
            f"{ANIL_POKEMON}/Icons", source, shiny=shiny
        )
        for gender in ("", "f") if name in FEMALE_FORM_CHARACTERS else ("",):
            sources[f"{CHARACTERS}/{name}{gender}{tone}_{form}.png"] = anil_sprite(
                ANIL_FOLLOWERS, source, shiny=shiny
            )
    return sources


def official_looks_sources() -> dict[str, str]:
    sources: dict[str, str] = {}
    for species, name in OFFICIAL_LOOKS.items():
        sources.update(official_look_sources(species, name))
    for (_, form), name in OFFICIAL_FORM_LOOKS.items():
        sources.update(official_form_sources(name, form))
    return dict(sorted(sources.items()))


def anil_members() -> list[str]:
    return sorted(set(official_looks_sources().values()))


def official_looks_sprites(anil: Path) -> dict[str, bytes]:
    sprites: dict[str, bytes] = {}
    for target, source in official_looks_sources().items():
        path = anil / source
        if not path.is_file():
            raise SpriteError(f"{path} is missing")
        sprites[target] = path.read_bytes()
    return sprites
