FROM python:3.11-slim-bookworm

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1
ENV PIP_NO_CACHE_DIR=1

WORKDIR /app

# System dependencies
RUN apt-get update && \
    apt-get install -y --no-install-recommends \
        ffmpeg \
        libgl1 \
        libglib2.0-0 \
        libsm6 \
        libxext6 \
        libxrender1 \
        ca-certificates \
        libreoffice-writer \
        libreoffice-impress \
        libreoffice-draw \
        gcc \
        g++ && \
    rm -rf /var/lib/apt/lists/*

# Python dependencies
COPY requirements.txt .

RUN pip install --upgrade pip setuptools wheel

# gTTS is used only through its Python TTS class (not its CLI). Its package metadata
# pins Click below the version required by the secure Hugging Face Hub stack.
RUN pip install --no-deps gTTS==2.5.4

# PyTorch CPU wheel + remaining requirements
RUN pip install \
        --extra-index-url https://download.pytorch.org/whl/cpu \
        -r requirements.txt

# Application source
COPY . .

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]