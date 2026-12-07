from services.image_embedding_service import get_image_embedding
from services.rag_engine import get_client, ISSUE_COLLECTION
from qdrant_client.models import Filter, FieldCondition, MatchValue, IsEmptyCondition, PayloadField


def search_issue_image(image_path, company_id=None, department_id=None):
    if company_id is None:
        return None

    client = get_client()
    embedding = get_image_embedding(image_path)

    visible_company_records = [
        FieldCondition(key="visibility_scope", match=MatchValue(value="company")),
        # Existing company records have no scope field; retain their previous
        # company-wide visibility after this schema upgrade.
        IsEmptyCondition(is_empty=PayloadField(key="visibility_scope")),
    ]
    if department_id is not None:
        visible_company_records.append(
            FieldCondition(key="department_ids", match=MatchValue(value=int(department_id)))
        )

    results = client.query_points(
        collection_name=ISSUE_COLLECTION,
        query=embedding,
        query_filter=Filter(
            should=[
                Filter(
                    must=[FieldCondition(key="company_id", match=MatchValue(value=int(company_id)))],
                    should=visible_company_records,
                ),
                # Preserve legacy records without a company_id as globally visible.
                IsEmptyCondition(is_empty=PayloadField(key="company_id")),
            ]
        ),
        limit=1,
    )

    if not results.points:
        return None

    best = results.points[0]
    if best.score < 0.75:
        return None

    payload = best.payload or {}
    return {
        "score": best.score,
        "problem": payload.get("problem"),
        "solution": payload.get("solution"),
        "image_url": payload.get("image_url"),
    }
