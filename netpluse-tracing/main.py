import asyncio
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from opentelemetry import trace
from opentelemetry.exporter.otlp.proto.grpc.trace_exporter import OTLPSpanExporter
from opentelemetry.instrumentation.fastapi import FastAPIInstrumentor
from opentelemetry.sdk.resources import Resource
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor
from prometheus_fastapi_instrumentator import Instrumentator


@asynccontextmanager
async def lifespan(app):
    yield
    provider.shutdown()


app = FastAPI(title="NetPulse API", lifespan=lifespan)

resource = Resource.create({"service.name": "netpulse-api"})
provider = TracerProvider(resource=resource)
trace.set_tracer_provider(provider)
exporter = OTLPSpanExporter(
    endpoint=os.getenv("OTEL_EXPORTER_OTLP_ENDPOINT", "http://jaeger:4317"),
    insecure=True,
)
provider.add_span_processor(BatchSpanProcessor(exporter))
tracer = trace.get_tracer(__name__)


@app.get("/")
async def home():
    return {"message": "Welcome to NetPulse"}


@app.get("/devices")
async def devices():
    return [{"id": 101, "name": "Cisco Router", "status": "UP"}]


@app.get("/device-details")
async def device_details():
    with tracer.start_as_current_span("device-service"):
        await asyncio.sleep(0.1)
        with tracer.start_as_current_span("database-query-simulation") as span:
            span.set_attribute("device.id", 101)
            await asyncio.sleep(2)
            device = {"id": 101, "name": "Cisco Router", "status": "UP"}
        return device


@app.get("/error")
async def error():
    with tracer.start_as_current_span("device-service-error"):
        raise HTTPException(status_code=500, detail="Simulated device service failure")


Instrumentator(excluded_handlers=["/metrics"]).instrument(app).expose(app)
FastAPIInstrumentor.instrument_app(app, excluded_urls="metrics")
