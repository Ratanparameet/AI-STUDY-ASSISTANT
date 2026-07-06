def clean_text(text: str) -> str:
    """Cleans and standardizes input text by removing redundant whitespaces."""
    if not text:
        return ""
    return " ".join(text.strip().split())
