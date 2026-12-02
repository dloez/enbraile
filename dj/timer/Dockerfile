FROM python:3.13-slim
COPY --from=ghcr.io/astral-sh/uv:0.11.25 /uv /usr/local/bin/uv
ENV UV_PROJECT_ENVIRONMENT=/opt/venv UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy PATH=/opt/venv/bin:$PATH
WORKDIR /app
COPY dj/timer/pyproject.toml dj/timer/uv.lock ./
RUN uv sync --frozen --no-dev
RUN python -c "from faster_whisper import download_model; download_model('small', output_dir='/models/small')"
COPY dj/timer/timer.py ./
ENV WHISPER_MODEL=/models/small HOME=/tmp
USER 1000
CMD ["python", "timer.py"]
