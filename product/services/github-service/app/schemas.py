"""Pydantic schemas for github-service."""

import uuid
from datetime import datetime
from typing import Any, Optional
from pydantic import BaseModel


class InstallationOut(BaseModel):
    id: uuid.UUID
    org_id: uuid.UUID
    github_account_login: str
    github_account_type: str
    created_at: datetime
    model_config = {"from_attributes": True}


class ConnectUrlOut(BaseModel):
    url: str
    app_slug: str


class OAuthCompleteIn(BaseModel):
    code: str
    state: str


class InstallationStatusOut(BaseModel):
    connected: bool
    installation: Optional[InstallationOut] = None


class AccessibleRepoOut(BaseModel):
    id: int
    full_name: str
    private: bool
    default_branch: str
    description: Optional[str] = None
    html_url: str
    language: Optional[str] = None
    updated_at: Optional[str] = None


class RepoOut(BaseModel):
    id: uuid.UUID
    org_id: uuid.UUID
    project_id: uuid.UUID
    full_name: str
    default_branch: str
    repo_metadata: dict[str, Any]
    created_at: datetime
    model_config = {"from_attributes": True}


class RepoCreate(BaseModel):
    project_id: uuid.UUID
    full_name: str
    default_branch: str = "main"


class ProjectSetupIn(BaseModel):
    project_id: uuid.UUID
    full_name: str
    default_branch: str = "main"
    repo_url: Optional[str] = None
    project_name: Optional[str] = None
    project_description: Optional[str] = None


class ProjectSetupOut(BaseModel):
    success: bool
    workspace_path: Optional[str] = None
    branch: str = "main"
    message: str = ""
    initialized_repo: bool = False


class BranchCreate(BaseModel):
    repo_full_name: str
    branch_name: str
    from_branch: str = "main"


class BranchOut(BaseModel):
    name: str
    sha: str
    repo: str


class CommitOut(BaseModel):
    sha: str
    message: str
    author: str
    date: str
    url: str


class PRCreate(BaseModel):
    repo_full_name: str
    title: str
    body: str = ""
    head: str
    base: str = "main"
    draft: bool = False


class PROut(BaseModel):
    number: int
    title: str
    state: str
    url: str
    head: str
    base: str
    draft: bool
    created_at: str


class FileContent(BaseModel):
    repo_full_name: str
    path: str
    content: str
    message: str
    branch: str = "main"
    sha: Optional[str] = None  # required when updating existing file


class WebhookEventOut(BaseModel):
    id: uuid.UUID
    event_type: str
    action: Optional[str]
    repository_full_name: Optional[str]
    processed: bool
    received_at: datetime
    model_config = {"from_attributes": True}
