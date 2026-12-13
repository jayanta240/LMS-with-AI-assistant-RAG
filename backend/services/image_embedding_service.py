from PIL import Image
import threading


_MODEL_NAME = "openai/clip-vit-base-patch32"
_model = None
_processor = None
_model_lock = threading.Lock()


def _get_clip_components():
    global _model, _processor

    if _model is None or _processor is None:
        with _model_lock:
            if _model is None or _processor is None:
                # Keep PyTorch and Transformers out of normal LMS startup.
                import torch
                from transformers import CLIPModel, CLIPProcessor

                model = CLIPModel.from_pretrained(_MODEL_NAME)
                model.eval()
                processor = CLIPProcessor.from_pretrained(_MODEL_NAME)

                _model = model
                _processor = processor

    return _model, _processor


def get_image_embedding(image_path):
    import torch

    model, processor = _get_clip_components()

    with Image.open(image_path) as source_image:
        image = source_image.convert("RGB")

    inputs = processor(
        images=image,
        return_tensors="pt"
    )

    with torch.inference_mode():
        features = model.get_image_features(
            **inputs
        )

    return (
        features[0]
        .cpu()
        .numpy()
        .tolist()
    )