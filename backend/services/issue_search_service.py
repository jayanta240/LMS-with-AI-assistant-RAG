from services.image_embedding_service import (
    get_image_embedding
)

from services.rag_engine import (
    get_client,
    ISSUE_COLLECTION
)
from qdrant_client.models import Filter, FieldCondition, MatchValue, IsEmptyCondition, PayloadField


def search_issue_image(image_path, company_id=None):

    client = get_client()

    embedding = get_image_embedding(
        image_path
    )

    results = client.query_points(
        collection_name=ISSUE_COLLECTION,
        query=embedding,
        query_filter=Filter(
            should=[
                FieldCondition(key="company_id", match=MatchValue(value=int(company_id))),
                IsEmptyCondition(is_empty=PayloadField(key="company_id")),
            ]
        ),
        limit=1
    )

    if not results.points:
        return None

    best = results.points[0]

    print(f"🔥 Similarity: {best.score}")

    if best.score < 0.75:
        return None

    payload = best.payload or {}

    return {
        "score": best.score,
        "problem": payload.get("problem"),
        "solution": payload.get("solution"),
        "image_url": payload.get("image_url")
    }