import pytest

from isbn import normalise_isbn


@pytest.mark.parametrize(
    "text", ["978-0-306-40615-7", "0-306-40615-2", " 9780306406157 ", "0306406152"]
)
def test_valid_isbns_become_isbn13(text):
    assert normalise_isbn(text) == "9780306406157"


def test_isbn10_with_x_check_digit():
    assert normalise_isbn("0-8044-2957-x") == "9780804429573"


@pytest.mark.parametrize(
    "text", ["9780306406158", "0306406153", "", "abc", "X306406152", "4006381333931", "٠٣٠٦٤٠٦١٥٢"]
)
def test_invalid_isbns_raise(text):
    with pytest.raises(ValueError):
        normalise_isbn(text)
