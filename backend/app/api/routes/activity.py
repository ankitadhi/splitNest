from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, require_group_member
from app.database.session import get_db
from app.schemas.domain import ActivityRead
from app.services import store

router = APIRouter()


@router.get("", response_model=list[ActivityRead])
def list_activity(
    current_user: str = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ActivityRead]:
    """Only activities from the user's groups."""
    return store.list_activities_for_user(db, current_user)


@router.get("/group/{group_id}", response_model=list[ActivityRead])
def list_group_activity(
    group_id: str,
    current_user: str = Depends(get_current_user),
    _member: str = Depends(require_group_member),
    db: Session = Depends(get_db),
) -> list[ActivityRead]:
    return store.list_activities(db, group_id)
