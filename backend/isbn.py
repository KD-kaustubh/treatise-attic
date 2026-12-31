import re


def normalise_isbn(text: str) -> str:
    """Return the ISBN-13 for an ISBN-10 or ISBN-13, or raise ValueError."""
    code = re.sub(r"[\s-]", "", text).upper()
    if re.fullmatch(r"[0-9]{9}[0-9X]", code):
        digits = [10 if c == "X" else int(c) for c in code]
        if sum((10 - i) * d for i, d in enumerate(digits)) % 11 == 0:
            stem = "978" + code[:9]
            return stem + str(-_weighted_sum(stem) % 10)
    elif re.fullmatch(r"97[89][0-9]{10}", code) and _weighted_sum(code) % 10 == 0:
        return code
    raise ValueError("Not a valid ISBN. Check the number on the back cover.")


def _weighted_sum(digits: str) -> int:
    return sum(int(c) * (3 if i % 2 else 1) for i, c in enumerate(digits))
