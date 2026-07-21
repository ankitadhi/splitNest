from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, require_group_member
from app.database.session import get_db
from app.schemas.domain import SettlementCreate, SettlementRead
from app.services import store

router = APIRouter()


@router.post("", response_model=SettlementRead)
def create_settlement(
    request: SettlementCreate,
    current_user: str = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SettlementRead:
    """Create settlement — membership is checked."""
    if not store.is_active_member(db, request.group_id, current_user):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not found")
    return store.create_settlement(db, request, current_user)


@router.get("", response_model=list[SettlementRead])
def list_settlements(
    current_user: str = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[SettlementRead]:
    """Only settlements from user's groups."""
    return store.list_settlements_for_user(db, current_user)


@router.get("/group/{group_id}", response_model=list[SettlementRead])
def list_group_settlements(
    group_id: str,
    current_user: str = Depends(get_current_user),
    _member: str = Depends(require_group_member),
    db: Session = Depends(get_db),
) -> list[SettlementRead]:
    return store.list_settlements(db, group_id)
