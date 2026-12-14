import os

from openai import OpenAI

from config import settings


# Groq exposes an OpenAI-compatible API.
# Read the key from the server environment; never hard-code it
# or print it into application logs.
client = OpenAI(
    api_key=settings.GROQ_API_KEY,
    base_url="https://api.groq.com/openai/v1",
)


def _get_model():
    return os.getenv(
        "GROQ_MODEL",
        "openai/gpt-oss-20b",
    )


def ask_llm(prompt: str):
    response = client.chat.completions.create(
        model=_get_model(),
        messages=[
            {
                "role": "user",
                "content": prompt,
            }
        ],
        temperature=0.2,
    )

    return response.choices[0].message.content


def normalize_query_for_retrieval(user_message: str) -> str:
    """
    Convert Bengali, Hindi, Romanized Bengali/Hindi and mixed-script
    questions into a concise English search query. The original user
    message is retained separately and is always used for the answer.
    """
    # English/ASCII questions are already suitable for the English embedding model.
    # Avoid an unnecessary paid/remote LLM call on the common path.
    if user_message.isascii() and not _contains_romanized_indic_query(user_message):
        return user_message.strip()

    prompt = f"""Convert the user's question into a concise English search query for a company knowledge-base search engine.

Rules:
- Understand English, Bengali, Hindi, Romanized Bengali (for example: "ami jabo", "Ami ki leave nite parbo?"), Romanized Hindi (for example: "mujhe chhutti chahiye"), and mixed-language or mixed-script messages.
- Translate meaning, do not transliterate word by word.
- Preserve names, course titles, technical terms, numbers, dates, IDs and important details.
- Do not answer the question.
- Do not add information or assumptions.
- Output only the English search query, with no explanation or quotation marks.

User message:
{user_message}
"""
    try:
        normalized = client.chat.completions.create(
            model=_get_model(),
            messages=[{"role": "user", "content": prompt}],
            temperature=0,
            max_tokens=180,
        ).choices[0].message.content
        normalized = (normalized or "").strip().strip('"')
        return normalized or user_message
    except Exception:
        # Keep chat available if language normalization is temporarily down.
        return user_message


_ROMANIZED_INDIC_MARKERS = {
    "ami", "amar", "apni", "tumi", "tomar", "koto", "koyjon", "kothay",
    "kivabe", "ki", "ache", "hobe", "chai", "dekhao", "bolo", "kemon",
    "mujhe", "kitne", "kaun", "kahan", "hai", "hain", "kya", "dikhao",
    "batao", "karna", "chahiye", "mera", "meri", "aap", "kaise", "karo",
}


def _contains_romanized_indic_query(message: str) -> bool:
    words = set(__import__("re").findall(r"[a-z]+", (message or "").lower()))
    return bool(words & _ROMANIZED_INDIC_MARKERS)


def localize_fixed_response(user_message: str, response_text: str) -> str:
    """Render fixed assistant messages in the language of the user."""
    prompt = f"""Translate the assistant message into the language used by the user.
Understand English, Bengali, Hindi, Romanized Bengali and Romanized Hindi.
If the user writes Bengali or Hindi using Latin letters, respond in the corresponding native script (বাংলা or देवनागरी), unless they explicitly request Romanized text.
If the user's message is English, keep the response in English.
Preserve the exact meaning. Return only the translated message.

User message:
{user_message}

Assistant message:
{response_text}
"""
    try:
        translated = client.chat.completions.create(
            model=_get_model(),
            messages=[{"role": "user", "content": prompt}],
            temperature=0,
            max_tokens=180,
        ).choices[0].message.content
        return (translated or "").strip() or response_text
    except Exception:
        return response_text
