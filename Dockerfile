FROM python:3.9.13-slim-bullseye

ENV PYTHONUNBUFFERED=1
ENV PYTHONUTF8=1
ENV PIP_NO_CACHE_DIR=1

RUN apt-get update && \
    apt-get install -y --no-install-recommends libgomp1 && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt .

RUN python -m pip install --upgrade pip==24.3.1 && \
    python -m pip install -r requirements.txt

COPY new_Rasa/ /app/new_Rasa/

WORKDIR /app/new_Rasa

# Train the Rasa model during the image build
RUN rasa train --fixed-model-name chatbot

EXPOSE 10000
EXPOSE 5055

CMD ["rasa", "run", "--enable-api", "--port", "10000", "--model", "models/chatbot.tar.gz"]
