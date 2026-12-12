import colorsys
import io
from collections import Counter
from pathlib import Path

from PIL import Image

BATTLERS = "Graphics/Battlers"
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
