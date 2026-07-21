from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, require_group_member
from app.database.session import get_db
from app.schemas.domain import GroupCreate, GroupRead, InviteCreate, InviteRead
from app.services import store

router = APIRouter()


@router.post("", response_model=GroupRead)
def create_group(
    request: GroupCreate,
    current_user: str = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> GroupRead:
    return store.create_group(db, request, current_user)


@router.get("", response_model=list[GroupRead])
def list_groups(
    current_user: str = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[GroupRead]:
    """Only returns groups where the caller is an active member."""
    return store.list_groups_for_user(db, current_user)


@router.get("/{group_id}", response_model=GroupRead)
def get_group(
    group_id: str,
    current_user: str = Depends(get_current_user),
    _member: str = Depends(require_group_member),
    db: Session = Depends(get_db),
) -> GroupRead:
    return store.get_group(db, group_id)


@router.post("/{group_id}/invite", response_model=list[InviteRead])
def invite_members(
    group_id: str,
    request: InviteCreate,
    current_user: str = Depends(get_current_user),
    _member: str = Depends(require_group_member),
    db: Session = Depends(get_db),
) -> list[InviteRead]:
    """Only active members can send invites."""
    return store.create_invites(db, group_id, request.emails, current_user)
