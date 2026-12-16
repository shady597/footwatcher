"""In-memory job store with async background task support."""

import asyncio
import uuid
from datetime import datetime
from typing import Dict, Optional, Any, Callable
from pathlib import Path

from app.models.schemas import JobStatus, JobResponse


class Job:
    def __init__(self, job_id: str, job_type: str):
        self.job_id = job_id
        self.job_type = job_type
        self.status = JobStatus.pending
        self.progress: Optional[float] = 0.0
        self.result: Optional[Dict[str, Any]] = None
        self.error: Optional[str] = None
        self.created_at = datetime.utcnow()
        self.updated_at = datetime.utcnow()
        self._task: Optional[asyncio.Task] = None

    def to_response(self) -> JobResponse:
        return JobResponse(
            job_id=self.job_id,
            status=self.status,
            progress=self.progress,
            result=self.result,
            error=self.error,
            created_at=self.created_at,
            updated_at=self.updated_at,
        )


class JobStore:
    def __init__(self):
        self._jobs: Dict[str, Job] = {}

    def create(self, job_type: str) -> Job:
        job_id = str(uuid.uuid4())
        job = Job(job_id, job_type)
        self._jobs[job_id] = job
        return job

    def get(self, job_id: str) -> Optional[Job]:
        return self._jobs.get(job_id)

    def list(self) -> List[Job]:
        return list(self._jobs.values())

    def update(self, job: Job) -> None:
        job.updated_at = datetime.utcnow()
        self._jobs[job.job_id] = job

    def start(self, job: Job) -> None:
        job.status = JobStatus.running
        job.progress = 0.0
        self.update(job)

    def complete(self, job: Job, result: Dict[str, Any]) -> None:
        job.status = JobStatus.completed
        job.progress = 1.0
        job.result = result
        self.update(job)

    def fail(self, job: Job, error: str) -> None:
        job.status = JobStatus.failed
        job.error = error
        self.update(job)


job_store = JobStore()
